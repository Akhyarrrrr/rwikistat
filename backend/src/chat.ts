import { and, count, desc, eq, gte, lt, sql } from 'drizzle-orm';
import { Router } from 'express';
import type { ChatMessage, ChatQuota, ChatReply } from './api-types.ts';
import { requireUser } from './auth.ts';
import { findChapter } from './chapters.ts';
import { db } from './db.ts';
import { env } from './env.ts';
import { HttpError, optionalText, text } from './http.ts';
import { chatMessages } from './schema.ts';

const SYSTEM_INSTRUCTION = 'Anda adalah tutor RWikiStat. Bantu belajar statistika dan bahasa R dalam bahasa Indonesia, '
  + 'dengan penjelasan yang akurat dan kode yang dapat dicoba. '
  // The web and mobile apps render Markdown but not LaTeX.
  + 'Tulis rumus sebagai teks biasa atau di dalam blok kode, jangan memakai LaTeX.';
const HISTORY_SIZE = 20;

type Content = { role: 'user' | 'model'; parts: { text: string }[] };

export async function generateReply(contents: Content[]): Promise<string> {
  if (!env.geminiKey) throw new HttpError(503, 'Tutor AI belum dikonfigurasi.');
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(env.geminiModel)}:generateContent`;
  const timedOut = (error: Error) => error.name === 'TimeoutError' || error.name === 'AbortError';
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': env.geminiKey },
    signal: AbortSignal.timeout(env.geminiTimeoutMs),
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM_INSTRUCTION }] },
      contents,
      generationConfig: { maxOutputTokens: 2048 },
    }),
  }).catch((error) => {
    throw new HttpError(timedOut(error) ? 504 : 502, timedOut(error) ? 'Tutor AI terlalu lama menjawab. Coba lagi.' : 'Tutor AI tidak dapat dihubungi.');
  });
  if (response.status === 429) throw new HttpError(503, 'Tutor AI sedang sibuk. Coba lagi beberapa saat lagi.');
  if (!response.ok) {
    console.error(`Gemini responded ${response.status}: ${await response.text().catch(() => '')}`);
    throw new HttpError(502, 'Tutor AI sedang bermasalah. Coba lagi nanti.');
  }
  const data = await response.json().catch(() => null);
  const reply = data?.candidates?.[0]?.content?.parts?.map((part: { text?: string }) => part.text ?? '').join('').trim();
  if (!reply) throw new HttpError(502, 'Tutor AI tidak memberi jawaban. Coba pertanyaan lain.');
  return reply;
}

/** Midnight in Asia/Jakarta (UTC+7, no daylight saving), when the daily quota resets. */
function startOfTodayInJakarta(): Date {
  const offset = 7 * 3_600_000;
  const day = new Date(Date.now() + offset);
  day.setUTCHours(0, 0, 0, 0);
  return new Date(day.getTime() - offset);
}

type Db = Pick<typeof db, 'select'>;

async function quotaOf(userId: string, tx: Db = db): Promise<ChatQuota> {
  const [{ used }] = await tx
    .select({ used: count() })
    .from(chatMessages)
    .where(and(eq(chatMessages.userId, userId), eq(chatMessages.role, 'user'), gte(chatMessages.createdAt, startOfTodayInJakarta())));
  return { limit: env.chatDailyLimit, used, remaining: Math.max(0, env.chatDailyLimit - used) };
}

function toMessage(row: typeof chatMessages.$inferSelect): ChatMessage {
  return { id: row.id, role: row.role, content: row.content, chapter: row.chapter, createdAt: row.createdAt.toISOString() };
}

export const chatRouter = Router();
chatRouter.use('/chat', requireUser);

chatRouter.get('/chat', async (req, res) => {
  const rows = await db
    .select()
    .from(chatMessages)
    .where(and(eq(chatMessages.userId, req.user.id), eq(chatMessages.hidden, false)))
    .orderBy(desc(chatMessages.id))
    .limit(100);
  res.json(rows.reverse().map(toMessage));
});

chatRouter.get('/chat/quota', async (req, res) => {
  res.json(await quotaOf(req.user.id));
});

chatRouter.post('/chat', async (req, res) => {
  const message = text(req.body?.message, 'Pertanyaan', 4000);
  const slug = optionalText(req.body?.chapter, 'Bab', 20);
  const chapter = slug ? findChapter(slug) : undefined;
  if (slug && !chapter) throw new HttpError(400, 'Bab tidak ditemukan.');
  const section = chapter?.sections.find((item) => item.id === req.body?.section);
  if (!env.geminiKey) throw new HttpError(503, 'Tutor AI belum dikonfigurasi.');

  const userId = req.user.id;
  // The lock makes check-then-insert atomic per user, so parallel requests cannot exceed the quota.
  const question = await db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`chat:${userId}`}))`);
    if ((await quotaOf(userId, tx)).remaining === 0) {
      throw new HttpError(429, `Kuota tutor hari ini habis (${env.chatDailyLimit} pertanyaan). Coba lagi besok.`);
    }
    const [row] = await tx.insert(chatMessages).values({ userId, role: 'user', content: message, chapter: slug }).returning();
    return row;
  });

  try {
    const history = await db
      .select()
      .from(chatMessages)
      .where(and(eq(chatMessages.userId, userId), eq(chatMessages.hidden, false), lt(chatMessages.id, question.id)))
      .orderBy(desc(chatMessages.id))
      .limit(HISTORY_SIZE);
    const context = chapter
      ? `[Mahasiswa sedang membaca Bab ${chapter.number} "${chapter.title}"${section ? `, bagian "${section.title}"` : ''}.]\n\n`
      : '';
    const contents: Content[] = [
      ...history.reverse().map((row) => ({ role: row.role, parts: [{ text: row.content }] })),
      { role: 'user', parts: [{ text: context + message }] },
    ];
    const [reply] = await db
      .insert(chatMessages)
      .values({ userId, role: 'model', content: await generateReply(contents), chapter: slug })
      .returning();
    const result: ChatReply = { question: toMessage(question), reply: toMessage(reply), quota: await quotaOf(userId) };
    res.json(result);
  } catch (error) {
    // A failed answer does not use up the student's quota.
    await db.delete(chatMessages).where(eq(chatMessages.id, question.id));
    throw error;
  }
});

chatRouter.delete('/chat', async (req, res) => {
  await db.update(chatMessages).set({ hidden: true }).where(eq(chatMessages.userId, req.user.id));
  res.status(204).end();
});
