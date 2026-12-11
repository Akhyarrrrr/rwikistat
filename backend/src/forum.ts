import { and, count, desc, eq, gt, ilike, inArray, or, sql, type SQL } from 'drizzle-orm';
import { Router } from 'express';
import type { Comment, Page, PostDetail, PostSummary, Role } from './api-types.ts';
import { isAdmin, requireUser, type SessionUser } from './auth.ts';
import { findChapter } from './chapters.ts';
import { db } from './db.ts';
import { HttpError, idParam, optionalText, pageParam, text } from './http.ts';
import { removeImage, saveImage, upload } from './images.ts';
import { comments, postBookmarks, postLikes, posts, users } from './schema.ts';

const PAGE_SIZE = 10;
const POSTS_PER_HOUR = 10;

const author = { id: users.id, name: users.name, image: users.image, role: users.role };
const likeCount = sql<number>`(select count(*) from ${postLikes} where ${postLikes.postId} = ${posts.id})::int`;
const commentCount = sql<number>`(select count(*) from ${comments} where ${comments.postId} = ${posts.id})::int`;

function postColumns(viewerId: string) {
  return {
    id: posts.id, title: posts.title, body: posts.body, chapter: posts.chapter, images: posts.images,
    createdAt: posts.createdAt, author, likeCount, commentCount,
    liked: sql<boolean>`exists(select 1 from ${postLikes} where ${postLikes.postId} = ${posts.id} and ${postLikes.userId} = ${viewerId})`,
    bookmarked: sql<boolean>`exists(select 1 from ${postBookmarks} where ${postBookmarks.postId} = ${posts.id} and ${postBookmarks.userId} = ${viewerId})`,
  };
}

type PostRow = Awaited<ReturnType<typeof selectPosts>>[number];

function selectPosts(viewerId: string) {
  return db.select(postColumns(viewerId)).from(posts).innerJoin(users, eq(users.id, posts.authorId)).$dynamic();
}

function toDetail({ createdAt, author: by, ...row }: PostRow): PostDetail {
  return { ...row, author: { ...by, role: by.role as Role }, createdAt: createdAt.toISOString() };
}

function toSummary(row: PostRow): PostSummary {
  const { body, ...summary } = toDetail(row);
  return { ...summary, excerpt: body.length > 200 ? `${body.slice(0, 200)}…` : body };
}

async function listPosts(viewer: SessionUser, page: number, where?: SQL, popular = false): Promise<Page<PostSummary>> {
  const [{ total }] = await db.select({ total: count() }).from(posts).where(where);
  const rows = await selectPosts(viewer.id)
    .where(where)
    .orderBy(...(popular ? [desc(likeCount)] : []), desc(posts.createdAt), desc(posts.id))
    .limit(PAGE_SIZE)
    .offset((page - 1) * PAGE_SIZE);
  return { items: rows.map(toSummary), page, totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}

async function findPost(id: number, viewer: SessionUser): Promise<PostDetail> {
  const [row] = await selectPosts(viewer.id).where(eq(posts.id, id));
  if (!row) throw new HttpError(404, 'Postingan tidak ditemukan.');
  return toDetail(row);
}

function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, '\\$&');
}

export const forumRouter = Router();
forumRouter.use(['/posts', '/comments', '/me/bookmarks'], requireUser);

forumRouter.get('/posts', async (req, res) => {
  const { q, chapter, author: authorId, sort } = req.query;
  const filters: (SQL | undefined)[] = [];
  if (typeof q === 'string' && q.trim()) {
    const pattern = `%${escapeLike(q.trim())}%`;
    filters.push(or(ilike(posts.title, pattern), ilike(posts.body, pattern)));
  }
  if (typeof chapter === 'string' && chapter) filters.push(eq(posts.chapter, chapter));
  if (typeof authorId === 'string' && authorId) filters.push(eq(posts.authorId, authorId));
  res.json(await listPosts(req.user, pageParam(req.query.page), and(...filters), sort === 'popular'));
});

forumRouter.get('/me/bookmarks', async (req, res) => {
  const bookmarked = db.select({ id: postBookmarks.postId }).from(postBookmarks).where(eq(postBookmarks.userId, req.user.id));
  res.json(await listPosts(req.user, pageParam(req.query.page), inArray(posts.id, bookmarked)));
});

forumRouter.post('/posts', upload.array('images', 3), async (req, res) => {
  const title = text(req.body?.title, 'Judul', 150, 3);
  const body = text(req.body?.body, 'Isi postingan', 5000);
  const chapter = optionalText(req.body?.chapter, 'Bab', 20);
  if (chapter && !findChapter(chapter)) throw new HttpError(400, 'Bab tidak ditemukan.');

  const userId = req.user.id;
  const images: string[] = [];
  try {
    for (const file of (req.files ?? []) as Express.Multer.File[]) images.push(await saveImage(file.buffer, 'posts', userId));
    // The lock makes check-then-insert atomic per user, so parallel requests cannot exceed the limit.
    const id = await db.transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`posts:${userId}`}))`);
      const [{ recent }] = await tx
        .select({ recent: count() })
        .from(posts)
        .where(and(eq(posts.authorId, userId), gt(posts.createdAt, sql`now() - interval '1 hour'`)));
      if (recent >= POSTS_PER_HOUR) throw new HttpError(429, `Batas ${POSTS_PER_HOUR} postingan per jam tercapai. Coba lagi nanti.`);
      const [row] = await tx.insert(posts).values({ authorId: userId, title, body, chapter, images }).returning({ id: posts.id });
      return row.id;
    });
    res.status(201).json(await findPost(id, req.user));
  } catch (error) {
    await Promise.all(images.map(removeImage));
    throw error;
  }
});

forumRouter.get('/posts/:id', async (req, res) => {
  res.json(await findPost(idParam(String(req.params.id)), req.user));
});

forumRouter.delete('/posts/:id', async (req, res) => {
  const post = await findPost(idParam(String(req.params.id)), req.user);
  if (post.author.id !== req.user.id && !isAdmin(req.user)) throw new HttpError(403, 'Kamu hanya bisa menghapus postinganmu sendiri.');
  await db.delete(posts).where(eq(posts.id, post.id));
  await Promise.all(post.images.map(removeImage));
  res.status(204).end();
});

// Like and bookmark are idempotent: PUT adds, DELETE removes, both return the updated post.
for (const [path, table] of [['like', postLikes], ['bookmark', postBookmarks]] as const) {
  forumRouter.put(`/posts/:id/${path}`, async (req, res) => {
    const post = await findPost(idParam(String(req.params.id)), req.user);
    await db.insert(table).values({ postId: post.id, userId: req.user.id }).onConflictDoNothing();
    res.json(await findPost(post.id, req.user));
  });
  forumRouter.delete(`/posts/:id/${path}`, async (req, res) => {
    const id = idParam(String(req.params.id));
    await db.delete(table).where(and(eq(table.postId, id), eq(table.userId, req.user.id)));
    res.json(await findPost(id, req.user));
  });
}

function selectComments() {
  return db
    .select({ id: comments.id, body: comments.body, createdAt: comments.createdAt, author })
    .from(comments)
    .innerJoin(users, eq(users.id, comments.authorId))
    .$dynamic();
}

function toComment({ createdAt, author: by, ...row }: Awaited<ReturnType<typeof selectComments>>[number]): Comment {
  return { ...row, author: { ...by, role: by.role as Role }, createdAt: createdAt.toISOString() };
}

forumRouter.get('/posts/:id/comments', async (req, res) => {
  const post = await findPost(idParam(String(req.params.id)), req.user);
  const rows = await selectComments().where(eq(comments.postId, post.id)).orderBy(comments.id);
  res.json(rows.map(toComment));
});

forumRouter.post('/posts/:id/comments', async (req, res) => {
  const post = await findPost(idParam(String(req.params.id)), req.user);
  const body = text(req.body?.body, 'Komentar', 2000);
  const [{ id }] = await db.insert(comments).values({ postId: post.id, authorId: req.user.id, body }).returning({ id: comments.id });
  const [row] = await selectComments().where(eq(comments.id, id));
  res.status(201).json(toComment(row));
});

forumRouter.delete('/comments/:id', async (req, res) => {
  const id = idParam(String(req.params.id));
  const [comment] = await db.select({ authorId: comments.authorId }).from(comments).where(eq(comments.id, id));
  if (!comment) throw new HttpError(404, 'Komentar tidak ditemukan.');
  if (comment.authorId !== req.user.id && !isAdmin(req.user)) throw new HttpError(403, 'Kamu hanya bisa menghapus komentarmu sendiri.');
  await db.delete(comments).where(eq(comments.id, id));
  res.status(204).end();
});
