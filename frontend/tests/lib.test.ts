import assert from 'node:assert/strict';
import { test } from 'node:test';
import LZString from 'lz-string';
import { timeAgo } from '../lib/format.ts';
import { packagesIn } from '../lib/r.ts';
import { sameOriginPath } from '../lib/redirect.ts';
import { shinyliveUrl } from '../lib/shinylive.ts';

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

test('timeAgo speaks Indonesian', () => {
  const now = Date.parse('2026-12-10T12:00:00Z');
  assert.equal(timeAgo('2026-12-10T11:57:00Z', now), '3 menit yang lalu');
  assert.equal(timeAgo('2026-12-10T11:59:50Z', now), 'baru saja');
});

test('resumeTarget picks the latest unfinished chapter, else the first unfinished one', async () => {
  const { resumeTarget } = await import('../lib/progress.ts');
  const chapters = [1, 2, 3].map((number) => ({ slug: `bab-0${number}`, number, title: `Bab ${number}`, sectionCount: 3, hasLab: true }));
  const row = (chapter: string, completed: boolean, updatedAt: string) =>
    ({ chapter, lastSection: 'a', completedAt: completed ? updatedAt : null, quizBest: null, updatedAt });

  assert.equal(resumeTarget(chapters, [])?.chapter.slug, 'bab-01');
  assert.equal(resumeTarget(chapters, [row('bab-01', true, '2026-01-01'), row('bab-03', false, '2026-01-02')])?.chapter.slug, 'bab-03');
  assert.equal(resumeTarget(chapters, [row('bab-01', true, '2026-01-03'), row('bab-03', false, '2026-01-02')])?.chapter.slug, 'bab-02');
  assert.equal(resumeTarget(chapters, chapters.map((c) => row(c.slug, true, '2026-01-01'))), null);
});

test('sameOriginPath keeps local paths and rejects anything that leaves the site', () => {
  const origin = 'http://localhost:3000';
  assert.equal(sameOriginPath('/forum?q=r#atas', origin), '/forum?q=r#atas');
  for (const value of ['//evil.com', '/\\evil.com', 'https://evil.com/x', '/.//evil.com', '/a/..//evil.com', null]) {
    assert.equal(sameOriginPath(value, origin), null, String(value));
  }
});
