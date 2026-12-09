export function parseValues(text) {
  const tokens = text.trim().split(/[\s,;]+/).filter(Boolean);
  if (tokens.length < 2 || tokens.length > 5000) throw new Error('Masukkan 2 sampai 5.000 angka.');
  return tokens.map(token => {
    if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(token) || !Number.isFinite(Number(token))) {
      throw new Error(`“${token}” bukan angka yang valid. Gunakan titik untuk desimal.`);
    }
    return Number(token);
  });
}

export function safeLearningReturn(value) {
  if (typeof value !== 'string' || /[\\\u0000-\u0020]/.test(value)) return '/compiler';
  return ['/compiler', '/forum', '/chatbot', '/profile', '/riwayat', '/verified', '/verified/addUser', '/modul', '/modul/addNew'].includes(value) || /^\/(?:forum|userId|modul)\/[a-zA-Z0-9_-]+$/.test(value) ? value : '/compiler';
}

export function canCompleteLesson(lesson, progress) {
  return Boolean(lesson && progress && lesson.revision === progress.revision && lesson.exercises.every(exercise =>
    progress.exerciseResults.some(result => result.exerciseId === exercise.id && result.passed)
  ));
}

export function practiceInputText(inputs) {
  return Object.fromEntries(Object.entries(inputs || {}).map(([name, value]) => [name, Array.isArray(value) ? value.join(', ') : String(value)]));
}

export function parsePracticeInputs(fields, values) {
  return Object.fromEntries(fields.map(field => {
    const raw = String(values[field.name] ?? '').trim();
    if (field.type === 'numbers') return [field.name, parseValues(raw)];
    if (field.type === 'select') {
      if (!field.options?.some(option => option.value === raw)) throw new Error(`Pilih ${field.label.toLowerCase()} yang tersedia.`);
      return [field.name, raw];
    }
    if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(raw) || !Number.isFinite(Number(raw))) throw new Error(`${field.label} harus berupa angka yang valid.`);
    const value = Number(raw);
    if (field.min != null && value < field.min || field.max != null && value > field.max) throw new Error(`${field.label} di luar batas yang tersedia.`);
    if (field.step === 1 && !Number.isInteger(value)) throw new Error(`${field.label} harus berupa bilangan bulat.`);
    return [field.name, value];
  }));
}

export function learningDraftKey(uid, lessonId, revision, area, editVersion) {
  return `rwikistat:learning:${encodeURIComponent(uid || 'guest')}:${encodeURIComponent(lessonId)}:${revision}:${area}${editVersion == null ? '' : `:edit-${editVersion}`}`;
}

export function learningRevisionInput(lesson, input) { return { ...input, revision: lesson.revision }; }
export function isLearningConflict(error) { return error?.status === 409; }

export function readLearningDraft(storage, key) {
  try {
    const source = storage.getItem(key);
    if (!source || source.length > 300000) return null;
    const value = JSON.parse(source);
    return value?.version === 1 && value.data && typeof value.data === 'object' && !Array.isArray(value.data) ? value.data : null;
  } catch { return null; }
}

export function writeLearningDraft(storage, key, data) {
  try { storage.setItem(key, JSON.stringify({ version: 1, data })); return true; }
  catch { return false; }
}

export function canDeleteLearning(record, lessons = []) {
  return Boolean(record?.id && record.status === 'draft' && !lessons.some(lesson => lesson.chapterId === record.id));
}

export function lessonPublishProblems(lesson) {
  const problems = [];
  if (!lesson.title?.trim()) problems.push('Isi judul pelajaran.');
  if (!lesson.content?.trim()) problems.push('Isi materi pelajaran.');
  if (!lesson.objectives?.length) problems.push('Tambahkan setidaknya satu tujuan belajar.');
  if (!lesson.exercises?.length) problems.push('Tambahkan setidaknya satu latihan.');
  for (const [index, exercise] of (lesson.exercises || []).entries()) {
    const prefix = `Latihan ${index + 1}: `;
    if (!exercise.prompt?.trim()) problems.push(prefix + 'isi pertanyaan.');
    if (!exercise.explanation?.trim()) problems.push(prefix + 'isi pembahasan.');
    if (exercise.type === 'choice' && (exercise.options?.length < 2 || !exercise.options?.some(option => option.id === exercise.answer))) problems.push(prefix + 'butuh dua pilihan dan kunci yang cocok.');
    if (exercise.type === 'r' && !exercise.checker?.trim()) problems.push(prefix + 'isi assertion pemeriksa R.');
  }
  return problems;
}
