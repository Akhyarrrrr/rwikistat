// Response shapes of the RWikiStat API. Web and mobile use them with `import type`,
// so this file must not import anything.

export type ApiError = { error: string };

export type Role = 'user' | 'admin';

export type Me = {
  id: string;
  name: string;
  email: string;
  image: string | null;
  nim: string | null;
  institution: string | null;
  role: Role;
};

export type Author = { id: string; name: string; image: string | null; role: Role };

export type PublicUser = Author & { postCount: number };

export type Page<T> = { items: T[]; page: number; totalPages: number };

export type Section = { id: string; title: string; markdown: string };

export type ChapterSummary = { slug: string; number: number; title: string; sectionCount: number; hasLab: boolean };

/** Image and PDF URLs are paths on the API, such as `/content/bab-01/img/gambar-01.png`. */
export type Chapter = {
  slug: string;
  number: number;
  title: string;
  pdfUrl: string;
  /** Shiny app source for the interactive lab, or null. */
  lab: string | null;
  sections: Section[];
};

export type Progress = { chapter: string; lastSection: string; completedAt: string | null };

export type PostDetail = {
  id: number;
  title: string;
  body: string;
  /** Chapter slug the post is about, or null. */
  chapter: string | null;
  /** Upload paths such as `/uploads/posts/<uuid>.jpg`. */
  images: string[];
  author: Author;
  likeCount: number;
  commentCount: number;
  liked: boolean;
  bookmarked: boolean;
  createdAt: string;
};

export type PostSummary = Omit<PostDetail, 'body'> & { excerpt: string };

export type Comment = { id: number; body: string; author: Author; createdAt: string };

export type ChatMessage = { id: number; role: 'user' | 'model'; content: string; chapter: string | null; createdAt: string };

export type ChatQuota = { limit: number; used: number; remaining: number };

export type ChatReply = { question: ChatMessage; reply: ChatMessage; quota: ChatQuota };
