/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';
import LZString from 'lz-string';
import { authMessage } from '../lib/auth-errors.ts';
import { timeAgo } from '../lib/format.ts';
import { chapterHref, resumeTarget } from '../lib/progress.ts';
import { shinyliveUrl } from '../lib/shinylive.ts';
import { packagesIn } from '../lib/webr.ts';

test('packagesIn finds loaded packages but skips the ones bundled with R', () => {
  const code = 'library(confintr)\nrequire("dplyr")\nlibrary(stats)\nlibrary(dplyr, quietly = TRUE)\n# libraryx(nope)';
  assert.deepEqual(packagesIn(code), ['confintr', 'dplyr']);
});

test('shinyliveUrl carries the app code in the hash', () => {
  const url = shinyliveUrl('library(shiny)');
  assert.ok(url.startsWith('https://shinylive.io/r/app/#h=0&code='));
  const files = JSON.parse(LZString.decompressFromEncodedURIComponent(url.split('code=')[1]));
  assert.deepEqual(files, [{ name: 'app.R', content: 'library(shiny)' }]);
});

test('timeAgo says what Intl says in Indonesian, without needing Intl', () => {
  const now = Date.parse('2026-12-10T12:00:00Z');
  const intl = new Intl.RelativeTimeFormat('id', { numeric: 'auto' });
  const cases: [number, string][] = [
    [180, intl.format(-3, 'minute')], [3_600, intl.format(-1, 'hour')], [86_400, intl.format(-1, 'day')],
    [2 * 86_400, intl.format(-2, 'day')], [5 * 86_400, intl.format(-5, 'day')], [604_800, intl.format(-1, 'week')],
    [2_592_000, intl.format(-1, 'month')], [3 * 31_536_000, intl.format(-3, 'year')],
  ];
  for (const [secondsAgo, expected] of cases) assert.equal(timeAgo(new Date(now - secondsAgo * 1000).toISOString(), now), expected);
  assert.equal(timeAgo('2026-12-10T11:59:50Z', now), 'baru saja');
});

test('authMessage translates Better Auth errors', () => {
  assert.equal(authMessage({ code: 'INVALID_EMAIL_OR_PASSWORD' }), 'Email atau password salah.');
  assert.equal(authMessage({ status: 429 }), 'Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.');
});

test('resumeTarget picks the latest unfinished chapter, else the first unfinished one', () => {
  const chapters = [1, 2, 3].map((number) => ({ slug: `bab-0${number}`, number, title: `Bab ${number}`, sectionCount: 3, hasLab: true }));
  const row = (chapter: string, completed: boolean, updatedAt: string) =>
    ({ chapter, lastSection: 'a', completedAt: completed ? updatedAt : null, quizBest: null, updatedAt });

  assert.equal(resumeTarget(chapters, [])?.chapter.slug, 'bab-01');
  assert.equal(resumeTarget(chapters, [row('bab-01', true, '2026-01-01'), row('bab-03', false, '2026-01-02')])?.chapter.slug, 'bab-03');
  assert.equal(resumeTarget(chapters, [row('bab-01', true, '2026-01-03'), row('bab-03', false, '2026-01-02')])?.chapter.slug, 'bab-02');
  assert.equal(resumeTarget(chapters, chapters.map((c) => row(c.slug, true, '2026-01-01'))), null);
  assert.deepEqual(chapterHref('bab-02', '2-1'), { pathname: '/materi/[slug]', params: { slug: 'bab-02', bagian: '2-1' } });
});
