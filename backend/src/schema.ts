import { sql } from 'drizzle-orm';
import { boolean, index, integer, pgTable, primaryKey, text, timestamp } from 'drizzle-orm/pg-core';

const timestamptz = (name: string) => timestamp(name, { withTimezone: true });
const createdAt = () => timestamptz('created_at').defaultNow().notNull();
const updatedAt = () => timestamptz('updated_at').defaultNow().$onUpdate(() => new Date()).notNull();
const userRef = () => text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' });

// Accounts. Columns up to `banExpires` follow Better Auth and its admin plugin.

export const users = pgTable('users', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: boolean('email_verified').default(false).notNull(),
  image: text('image'),
  role: text('role').default('user').notNull(),
  banned: boolean('banned').default(false).notNull(),
  banReason: text('ban_reason'),
  banExpires: timestamptz('ban_expires'),
  nim: text('nim'),
  institution: text('institution'),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const sessions = pgTable('sessions', {
  id: text('id').primaryKey(),
  userId: userRef(),
  token: text('token').notNull().unique(),
  expiresAt: timestamptz('expires_at').notNull(),
  ipAddress: text('ip_address'),
  userAgent: text('user_agent'),
  impersonatedBy: text('impersonated_by'),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [index('sessions_user_id_idx').on(t.userId)]);

export const accounts = pgTable('accounts', {
  id: text('id').primaryKey(),
  userId: userRef(),
  accountId: text('account_id').notNull(),
  providerId: text('provider_id').notNull(),
  accessToken: text('access_token'),
  refreshToken: text('refresh_token'),
  idToken: text('id_token'),
  accessTokenExpiresAt: timestamptz('access_token_expires_at'),
  refreshTokenExpiresAt: timestamptz('refresh_token_expires_at'),
  scope: text('scope'),
  password: text('password'),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [index('accounts_user_id_idx').on(t.userId)]);

export const verifications = pgTable('verifications', {
  id: text('id').primaryKey(),
  identifier: text('identifier').notNull(),
  value: text('value').notNull(),
  expiresAt: timestamptz('expires_at').notNull(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [index('verifications_identifier_idx').on(t.identifier)]);

// Learning

export const chapterProgress = pgTable('chapter_progress', {
  userId: userRef(),
  chapter: text('chapter').notNull(),
  lastSection: text('last_section').notNull(),
  completedAt: timestamptz('completed_at'),
  quizBest: integer('quiz_best'),
  updatedAt: updatedAt(),
}, (t) => [primaryKey({ columns: [t.userId, t.chapter] })]);

// Forum

export const posts = pgTable('posts', {
  id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
  authorId: text('author_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  body: text('body').notNull(),
  chapter: text('chapter'),
  images: text('images').array().default(sql`'{}'::text[]`).notNull(),
  createdAt: createdAt(),
}, (t) => [
  index('posts_author_id_idx').on(t.authorId),
  index('posts_created_at_idx').on(t.createdAt),
]);

export const comments = pgTable('comments', {
  id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
  postId: integer('post_id').notNull().references(() => posts.id, { onDelete: 'cascade' }),
  authorId: text('author_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  body: text('body').notNull(),
  createdAt: createdAt(),
}, (t) => [index('comments_post_id_idx').on(t.postId)]);

export const postLikes = pgTable('post_likes', {
  postId: integer('post_id').notNull().references(() => posts.id, { onDelete: 'cascade' }),
  userId: userRef(),
}, (t) => [primaryKey({ columns: [t.postId, t.userId] })]);

export const postBookmarks = pgTable('post_bookmarks', {
  postId: integer('post_id').notNull().references(() => posts.id, { onDelete: 'cascade' }),
  userId: userRef(),
  createdAt: createdAt(),
}, (t) => [
  primaryKey({ columns: [t.postId, t.userId] }),
  index('post_bookmarks_user_id_idx').on(t.userId),
]);

// AI tutor

export const chatMessages = pgTable('chat_messages', {
  id: integer('id').primaryKey().generatedAlwaysAsIdentity(),
  userId: userRef(),
  role: text('role').$type<'user' | 'model'>().notNull(),
  content: text('content').notNull(),
  chapter: text('chapter'),
  // Clearing the history only hides messages, so they still count toward today's quota.
  hidden: boolean('hidden').default(false).notNull(),
  createdAt: createdAt(),
}, (t) => [index('chat_messages_user_id_created_at_idx').on(t.userId, t.createdAt)]);
