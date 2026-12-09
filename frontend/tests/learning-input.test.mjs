import test from 'node:test';
import assert from 'node:assert/strict';
import { parseValues, safeLearningReturn, canCompleteLesson, practiceInputText, parsePracticeInputs, learningDraftKey, readLearningDraft, writeLearningDraft, canDeleteLearning, lessonPublishProblems, learningRevisionInput, isLearningConflict } from '../lib/learning-input.mjs';

test('guided data accepts separators, negative decimals and scientific notation without silently truncating', () => {
  assert.deepEqual(parseValues('12, 14; -2.5\n1e2 .5'), [12, 14, -2.5, 100, .5]);
  for (const value of ['', '2', '1,12oops', '1,Infinity', '1,1e999', '1,0xff', Array(5001).fill('1').join(',')]) assert.throws(() => parseValues(value));
});

test('login can return only to an active local route', () => {
  assert.equal(safeLearningReturn('/modul/chapter-04'), '/modul/chapter-04');
  for (const value of ['/compiler', '/forum', '/chatbot', '/profile', '/riwayat', '/forum/topic-123', '/forum/search', '/userId/uid-123', '/verified', '/verified/addUser', '/modul', '/modul/addNew', '/modul/mod-1']) assert.equal(safeLearningReturn(value), value);
  for (const value of ['//evil.test', 'https://evil.test', '/belajar/../signin', '/belajar/\\evil', '/signin', '/belajar', '/admin', null]) assert.equal(safeLearningReturn(value), '/compiler');
});

test('metadata inputs keep numeric arrays, finite numbers and allowed choices in their API forms', () => {
  const fields = [{ name: 'values', label: 'Data', type: 'numbers' }, { name: 'size', label: 'Jumlah sampel', type: 'number', min: 2, max: 100, step: 1 }, { name: 'probability', label: 'Peluang', type: 'number', min: 0, max: 1 }, { name: 'alternative', label: 'Hipotesis', type: 'select', options: [{ value: 'two.sided', label: 'Dua sisi' }] }];
  const inputs = { values: [2, 4, -1.5], size: 20, probability: 0.25, alternative: 'two.sided' };
  assert.deepEqual(parsePracticeInputs(fields, practiceInputText(inputs)), inputs);
  for (const changes of [{ size: '' }, { size: '2oops' }, { size: '0xff' }, { size: 'Infinity' }, { size: '1e999' }, { size: '101' }, { size: '2.5' }, { probability: '-0.1' }, { probability: '1.1' }, { alternative: 'system("id")' }]) assert.throws(() => parsePracticeInputs(fields, { ...practiceInputText(inputs), ...changes }));
});

test('drafts are isolated by account, lesson, revision and work area; unavailable storage is recoverable', () => {
  const keys = [learningDraftKey('alice', 'lesson', 1, 'practice'), learningDraftKey('bob', 'lesson', 1, 'practice'), learningDraftKey('alice', 'lesson', 2, 'practice'), learningDraftKey('alice', 'other', 1, 'practice'), learningDraftKey('alice', 'lesson', 1, 'exercise-a')];
  assert.equal(new Set(keys).size, keys.length);
  const data = new Map(), storage = { getItem: key => data.get(key), setItem: (key, value) => data.set(key, value) };
  const draft = { inputs: { values: '1,2' }, code: 'mean(c(1,2))', customCode: true };
  assert.equal(writeLearningDraft(storage, keys[0], draft), true);
  assert.deepEqual(readLearningDraft(storage, keys[0]), draft);
  assert.equal(readLearningDraft(storage, keys[1]), null);
  data.set(keys[0], '{broken'); assert.equal(readLearningDraft(storage, keys[0]), null);
  data.set(keys[0], JSON.stringify({ version: 2, data: draft })); assert.equal(readLearningDraft(storage, keys[0]), null);
  const broken = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('full'); } };
  assert.equal(readLearningDraft(broken, keys[0]), null);
  assert.equal(writeLearningDraft(broken, keys[0], draft), false);
});

test('admin deletion only allows saved drafts and empty draft chapters', () => {
  assert.equal(canDeleteLearning({ id: 'lesson', status: 'draft' }), true);
  assert.equal(canDeleteLearning({ id: 'lesson', status: 'published' }), false);
  assert.equal(canDeleteLearning({ id: '', status: 'draft' }), false);
  assert.equal(canDeleteLearning({ id: 'chapter', status: 'draft' }, [{ chapterId: 'chapter' }]), false);
  assert.equal(canDeleteLearning({ id: 'chapter', status: 'draft' }, [{ chapterId: 'another' }]), true);
});

test('learning actions always submit the displayed lesson revision for choice, R and completion', () => {
  const lesson = { revision: 7 };
  assert.deepEqual(learningRevisionInput(lesson, { answer: 'a' }), { answer: 'a', revision: 7 });
  assert.deepEqual(learningRevisionInput(lesson, { code: 'hasil <- 5' }), { code: 'hasil <- 5', revision: 7 });
  assert.deepEqual(learningRevisionInput(lesson, { completed: true, revision: 1 }), { completed: true, revision: 7 });
  assert.equal(isLearningConflict(Object.assign(new Error('changed'), { status: 409 })), true);
  assert.equal(isLearningConflict({ status: 400 }), false);
  assert.equal(isLearningConflict(null), false);
});

test('admin draft keys change for every editVersion even when lesson revision stays unchanged', () => {
  const first = learningDraftKey('admin', 'lesson', 3, 'admin', 1);
  const next = learningDraftKey('admin', 'lesson', 3, 'admin', 2);
  const oldUnversioned = learningDraftKey('admin', 'lesson', 3, 'admin');
  assert.equal(new Set([first, next, oldUnversioned]).size, 3);
  const data = new Map(), storage = { getItem: key => data.get(key), setItem: (key, value) => data.set(key, value) };
  writeLearningDraft(storage, first, { record: { editVersion: 1, title: 'Old form' } });
  assert.equal(readLearningDraft(storage, next), null);
  assert.equal(readLearningDraft(storage, first).record.editVersion, 1);
});

test('publish feedback requires content, objectives, answer keys, explanations and authored R checkers', () => {
  const lesson = { title: 'Mean', content: 'Rata-rata', objectives: ['Menghitung mean'], exercises: [{ type: 'choice', prompt: 'Mean 2 dan 4?', explanation: 'Jumlah dibagi dua.', options: [{ id: 'a', text: '3' }, { id: 'b', text: '6' }], answer: 'a' }, { type: 'r', prompt: 'Hitung mean.', explanation: 'Gunakan mean().', checker: 'stopifnot(hasil == 3)' }] };
  assert.deepEqual(lessonPublishProblems(lesson), []);
  assert.ok(lessonPublishProblems({ ...lesson, content: '', objectives: [] }).length >= 2);
  assert.ok(lessonPublishProblems({ ...lesson, exercises: [] }).length);
  assert.ok(lessonPublishProblems({ ...lesson, exercises: [{ ...lesson.exercises[0], answer: 'missing' }, { ...lesson.exercises[1], checker: '', explanation: '' }] }).length >= 3);
});

test('completion requires every authored exercise to pass at the current revision', () => {
  const lesson = { revision: 2, exercises: [{ id: 'a' }, { id: 'b' }] };
  const progress = { revision: 2, exerciseResults: [{ exerciseId: 'a', passed: true }, { exerciseId: 'b', passed: true }] };
  assert.equal(canCompleteLesson(lesson, progress), true);
  assert.equal(canCompleteLesson(lesson, { ...progress, revision: 1 }), false);
  assert.equal(canCompleteLesson(lesson, { ...progress, exerciseResults: progress.exerciseResults.slice(1) }), false);
  assert.equal(canCompleteLesson(lesson, { ...progress, exerciseResults: [{ exerciseId: 'a', passed: true }, { exerciseId: 'b', passed: false }] }), false);
  assert.equal(canCompleteLesson(lesson, undefined), false);
});
