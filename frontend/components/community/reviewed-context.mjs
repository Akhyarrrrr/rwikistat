export const contextLabels = { lessonId: 'ID pelajaran', lessonTitle: 'Judul pelajaran', question: 'Soal / pertanyaan', code: 'Kode R', error: 'Pesan kesalahan' };
export const contextLimits = { lessonId: 100, lessonTitle: 200, question: 5000, code: 20000, error: 4000 };
export function reviewedContext(values, included) {
  const selected = {};
  for (const key of Object.keys(contextLimits)) {
    if (!included[key] || typeof values[key] !== 'string' || !values[key].trim()) continue;
    const value = values[key].trim();
    if (value.length > contextLimits[key]) throw new Error(`${contextLabels[key]} melebihi ${contextLimits[key]} karakter. Ringkas isinya atau lepas bagian ini sebelum mengirim.`);
    selected[key] = value;
  }
  return Object.keys(selected).length ? { context: selected, contextReviewed: true } : {};
}
