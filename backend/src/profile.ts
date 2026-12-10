import { count, eq } from 'drizzle-orm';
import { Router } from 'express';
import type { Me, PublicUser, Role } from './api-types.ts';
import { requireUser } from './auth.ts';
import { db } from './db.ts';
import { HttpError, optionalText, text } from './http.ts';
import { removeImage, saveImage, upload } from './images.ts';
import { posts, users } from './schema.ts';

export const profileRouter = Router();

async function findMe(id: string): Promise<Me> {
  const [me] = await db
    .select({
      id: users.id, name: users.name, email: users.email, image: users.image,
      nim: users.nim, institution: users.institution, role: users.role,
    })
    .from(users)
    .where(eq(users.id, id));
  return { ...me, role: me.role as Role };
}

profileRouter.get('/me', requireUser, async (req, res) => {
  res.json(await findMe(req.user.id));
});

profileRouter.patch('/me', requireUser, async (req, res) => {
  const body = req.body ?? {};
  const changes: Partial<typeof users.$inferInsert> = {};
  if (body.name !== undefined) changes.name = text(body.name, 'Nama', 100, 2);
  if (body.nim !== undefined) {
    changes.nim = optionalText(body.nim, 'NIM', 20);
    if (changes.nim && !/^\d+$/.test(changes.nim)) throw new HttpError(400, 'NIM hanya boleh berisi angka.');
  }
  if (body.institution !== undefined) changes.institution = optionalText(body.institution, 'Institusi', 120);
  if (Object.keys(changes).length) await db.update(users).set(changes).where(eq(users.id, req.user.id));
  res.json(await findMe(req.user.id));
});

profileRouter.post('/me/avatar', requireUser, upload.single('avatar'), async (req, res) => {
  if (!req.file) throw new HttpError(400, 'Pilih foto terlebih dahulu.');
  const image = await saveImage(req.file.buffer, 'avatars', req.user.id);
  const [previous] = await db.select({ image: users.image }).from(users).where(eq(users.id, req.user.id));
  await db.update(users).set({ image }).where(eq(users.id, req.user.id));
  // Sign-up accepts any `image` value, so delete only a file this user uploaded.
  if (previous?.image?.startsWith(`/uploads/avatars/${req.user.id}-`)) await removeImage(previous.image);
  res.json(await findMe(req.user.id));
});

profileRouter.get('/users/:id', requireUser, async (req, res) => {
  const [user] = await db
    .select({ id: users.id, name: users.name, image: users.image, role: users.role })
    .from(users)
    .where(eq(users.id, String(req.params.id)));
  if (!user) throw new HttpError(404, 'Pengguna tidak ditemukan.');
  const [{ postCount }] = await db.select({ postCount: count() }).from(posts).where(eq(posts.authorId, user.id));
  const result: PublicUser = { ...user, role: user.role as Role, postCount };
  res.json(result);
});
