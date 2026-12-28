import { toNodeHandler } from 'better-auth/node';
import express, { type ErrorRequestHandler } from 'express';
import multer from 'multer';
import { auth } from './auth.ts';
import { chaptersRouter } from './chapters.ts';
import { chatRouter } from './chat.ts';
import { env } from './env.ts';
import { forumRouter } from './forum.ts';
import { HttpError } from './http.ts';
import { profileRouter } from './profile.ts';

const handleError: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof HttpError) {
    res.status(error.status).json({ error: error.message });
  } else if (error instanceof multer.MulterError) {
    res.status(400).json({ error: error.code === 'LIMIT_FILE_SIZE' ? 'Ukuran gambar maksimal 5 MB.' : 'Maksimal 3 gambar.' });
  } else if (error.expose && error.status < 500) {
    // Malformed or oversized JSON from express.json()
    res.status(error.status).json({ error: 'Permintaan tidak valid.' });
  } else {
    console.error(error);
    res.status(500).json({ error: 'Terjadi kesalahan pada server.' });
  }
};

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.set('X-Content-Type-Options', 'nosniff');
    next();
  });

  // Better Auth reads the raw body, so it goes before express.json().
  app.all('/api/auth/*splat', toNodeHandler(auth));
  app.use(express.json({ limit: '100kb' }));

  app.use('/content', express.static(env.contentDir));
  app.use('/uploads', express.static(env.uploadDir));
  app.get('/health', (_req, res) => {
    res.json({ ok: true });
  });
  app.use('/api', chaptersRouter, profileRouter, forumRouter, chatRouter);

  app.use((_req, res) => {
    res.status(404).json({ error: 'Alamat tidak ditemukan.' });
  });
  app.use(handleError);
  return app;
}
