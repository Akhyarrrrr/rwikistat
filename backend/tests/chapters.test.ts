import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { parseChapter } from '../src/chapters.ts';
import { client, signUp, startApp } from './helpers.ts';

let app: Awaited<ReturnType<typeof startApp>>;
before(async () => { app = await startApp(); });
after(() => app.close());

test('parseChapter ignores headings inside code blocks', () => {
  const { title, sections } = parseChapter('# Judul\n\n## A\nteks\n```r\n## bukan judul\n```\n## A\nlagi');
  assert.equal(title, 'Judul');
  assert.deepEqual(sections.map((s) => s.id), ['a', 'a-2']);
  assert.match(sections[0].markdown, /## bukan judul/);
});

test('lists all ten chapters, publicly', async () => {
  const { status, body } = await client(app.url).call('GET', '/api/chapters');
  assert.equal(status, 200);
  assert.equal(body.length, 10);
  assert.deepEqual(body[0], { slug: 'bab-01', number: 1, title: 'Pengenalan R dan RStudio', sectionCount: body[0].sectionCount, hasLab: true });
  assert.ok(body.every((chapter: { sectionCount: number }) => chapter.sectionCount > 1));
});

test('a chapter has sections, absolute image paths, a lab, and its files are served', async () => {
  const c = client(app.url);
  const { status, body } = await c.call('GET', '/api/chapters/bab-01');
  assert.equal(status, 200);
  const markdown = body.sections.map((s: { markdown: string }) => s.markdown).join('\n');
  assert.match(markdown, /\]\(\/content\/bab-01\/img\/gambar-01\.png\)/);
  assert.doesNotMatch(markdown, /github\.com\/user-attachments/);
  assert.match(body.lab, /shinyApp/);

  const image = await c.request('GET', '/content/bab-01/img/gambar-01.png');
  assert.equal(image.status, 200);
  const pdf = await c.request('GET', body.pdfUrl);
  assert.equal(pdf.headers.get('content-type'), 'application/pdf');
});

test('unknown chapter is a 404', async () => {
  const { status, body } = await client(app.url).call('GET', '/api/chapters/bab-99');
  assert.equal(status, 404);
  assert.equal(body.error, 'Bab tidak ditemukan.');
});

test('progress is saved, and completing a chapter is permanent', async () => {
  const c = await signUp(app.url, 'progres@example.com');
  const chapter = (await c.call('GET', '/api/chapters/bab-02')).body;
  const [first, second] = chapter.sections;

  const done = await c.call('PUT', '/api/progress/bab-02', { json: { lastSection: second.id, completed: true } });
  assert.equal(done.status, 200);
  assert.ok(done.body.completedAt);

  const back = await c.call('PUT', '/api/progress/bab-02', { json: { lastSection: first.id } });
  assert.equal(back.body.lastSection, first.id);
  assert.equal(back.body.completedAt, done.body.completedAt);

  const list = await c.call('GET', '/api/progress');
  assert.deepEqual(list.body, [back.body]);
});

test('progress rejects a section that does not exist', async () => {
  const c = await signUp(app.url, 'salah-bagian@example.com');
  const { status, body } = await c.call('PUT', '/api/progress/bab-01', { json: { lastSection: 'tidak-ada' } });
  assert.equal(status, 400);
  assert.equal(body.error, 'Bagian tidak ditemukan.');
});

test('every chapter has a five-question draft quiz with valid answers', async () => {
  const c = client(app.url);
  for (let n = 1; n <= 10; n++) {
    const { body } = await c.call('GET', `/api/chapters/bab-${String(n).padStart(2, '0')}`);
    assert.equal(body.quiz.questions.length, 5, body.slug);
    for (const q of body.quiz.questions) assert.ok(q.answer >= 0 && q.answer < q.options.length, q.question);
  }
});

test('the quiz keeps the best score and rejects impossible ones', async () => {
  const c = await signUp(app.url, 'kuis@example.com');
  assert.equal((await c.call('PUT', '/api/progress/bab-03/quiz', { json: { score: 3 } })).body.quizBest, 3);
  assert.equal((await c.call('PUT', '/api/progress/bab-03/quiz', { json: { score: 1 } })).body.quizBest, 3);
  const worse = await c.call('PUT', '/api/progress/bab-03/quiz', { json: { score: 6 } });
  assert.equal(worse.status, 400);
  assert.equal(worse.body.error, 'Skor kuis tidak valid.');
  assert.equal((await c.call('PUT', '/api/progress/bab-03/quiz', { json: { score: '5' } })).status, 400);
});
