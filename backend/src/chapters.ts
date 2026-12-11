import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { eq, sql } from 'drizzle-orm';
import { Router } from 'express';
import type { Chapter, ChapterSummary, Progress, Quiz, Section } from './api-types.ts';
import { requireUser } from './auth.ts';
import { db } from './db.ts';
import { env } from './env.ts';
import { HttpError, text } from './http.ts';
import { chapterProgress } from './schema.ts';

function slugify(value: string): string {
  return value.toLowerCase().normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/[\s_-]+/g, '-');
}

/** Splits a chapter on `## ` headings outside code fences. The `# ` line is the title. */
export function parseChapter(markdown: string): { title: string; sections: Section[] } {
  let title = '';
  let inFence = false;
  const sections: Section[] = [];
  const intro: string[] = [];
  for (const line of markdown.split('\n')) {
    if (line.startsWith('```')) inFence = !inFence;
    if (!inFence && !title && line.startsWith('# ')) {
      title = line.slice(2).trim();
    } else if (!inFence && line.startsWith('## ')) {
      const heading = line.slice(3).trim();
      let id = slugify(heading) || 'bagian';
      while (sections.some((section) => section.id === id)) id += '-2';
      sections.push({ id, title: heading, markdown: '' });
    } else if (sections.length) {
      sections[sections.length - 1].markdown += `${line}\n`;
    } else {
      intro.push(line);
    }
  }
  if (intro.join('').trim()) sections.unshift({ id: 'pendahuluan', title: 'Pendahuluan', markdown: intro.join('\n') });
  for (const section of sections) section.markdown = section.markdown.trim();
  return { title, sections };
}

function loadChapters(dir: string): Chapter[] {
  return readdirSync(dir)
    .filter((slug) => /^bab-\d{2}$/.test(slug))
    .sort()
    .map((slug) => {
      const folder = path.join(dir, slug);
      // Image paths in the files are relative to the chapter folder.
      const markdown = readFileSync(path.join(folder, 'index.md'), 'utf8').replaceAll('](img/', `](/content/${slug}/img/`);
      const labFile = path.join(folder, 'lab.R');
      const quizFile = path.join(folder, 'quiz.json');
      return {
        slug,
        number: Number(slug.slice(4)),
        ...parseChapter(markdown),
        pdfUrl: `/content/${slug}/book.pdf`,
        lab: existsSync(labFile) ? readFileSync(labFile, 'utf8') : null,
        quiz: existsSync(quizFile) ? (JSON.parse(readFileSync(quizFile, 'utf8')) as Quiz) : null,
      };
    });
}

const chapters = loadChapters(env.contentDir);

export function findChapter(slug: string): Chapter | undefined {
  return chapters.find((chapter) => chapter.slug === slug);
}

function chapterOr404(slug: string): Chapter {
  const chapter = findChapter(slug);
  if (!chapter) throw new HttpError(404, 'Bab tidak ditemukan.');
  return chapter;
}

export const chaptersRouter = Router();

chaptersRouter.get('/chapters', (_req, res) => {
  const summaries: ChapterSummary[] = chapters.map(({ slug, number, title, sections, lab }) => ({
    slug, number, title, sectionCount: sections.length, hasLab: lab !== null,
  }));
  res.json(summaries);
});

chaptersRouter.get('/chapters/:slug', (req, res) => {
  res.json(chapterOr404(String(req.params.slug)));
});

const progressColumns = {
  chapter: chapterProgress.chapter,
  lastSection: chapterProgress.lastSection,
  completedAt: chapterProgress.completedAt,
  quizBest: chapterProgress.quizBest,
  updatedAt: chapterProgress.updatedAt,
};

function toProgress(row: Omit<Progress, 'completedAt' | 'updatedAt'> & { completedAt: Date | null; updatedAt: Date }): Progress {
  return { ...row, completedAt: row.completedAt?.toISOString() ?? null, updatedAt: row.updatedAt.toISOString() };
}

chaptersRouter.get('/progress', requireUser, async (req, res) => {
  const rows = await db
    .select(progressColumns)
    .from(chapterProgress)
    .where(eq(chapterProgress.userId, req.user.id))
    .orderBy(chapterProgress.chapter);
  res.json(rows.map(toProgress));
});

chaptersRouter.put('/progress/:slug', requireUser, async (req, res) => {
  const chapter = chapterOr404(String(req.params.slug));
  const lastSection = text(req.body?.lastSection, 'Bagian', 200);
  if (!chapter.sections.some((section) => section.id === lastSection)) throw new HttpError(400, 'Bagian tidak ditemukan.');
  const completed = req.body?.completed === true;
  const [row] = await db
    .insert(chapterProgress)
    .values({ userId: req.user.id, chapter: chapter.slug, lastSection, completedAt: completed ? new Date() : null })
    .onConflictDoUpdate({
      target: [chapterProgress.userId, chapterProgress.chapter],
      // Finishing a chapter is permanent; revisiting it later does not undo it.
      set: { lastSection, updatedAt: new Date(), completedAt: sql`coalesce(${chapterProgress.completedAt}, ${completed ? sql`now()` : sql`null`})` },
    })
    .returning(progressColumns);
  res.json(toProgress(row));
});

chaptersRouter.put('/progress/:slug/quiz', requireUser, async (req, res) => {
  const chapter = chapterOr404(String(req.params.slug));
  const score = req.body?.score;
  if (!chapter.quiz || !Number.isInteger(score) || score < 0 || score > chapter.quiz.questions.length) {
    throw new HttpError(400, 'Skor kuis tidak valid.');
  }
  const [row] = await db
    .insert(chapterProgress)
    .values({ userId: req.user.id, chapter: chapter.slug, lastSection: chapter.sections[0].id, quizBest: score })
    .onConflictDoUpdate({
      target: [chapterProgress.userId, chapterProgress.chapter],
      set: { quizBest: sql`greatest(${chapterProgress.quizBest}, ${score})`, updatedAt: new Date() },
    })
    .returning(progressColumns);
  res.json(toProgress(row));
});
