export function byId(posts) { return Object.fromEntries(posts.map(post => [post.id, post])); }
export function reactionUpdate(post, uid, kind, enabled) {
  const field = kind === 'like' ? 'likedBy' : 'bookmarks';
  const values = new Set(post.data[field] || []);
  const previous = values.has(uid);
  if (enabled) values.add(uid); else values.delete(uid);
  return { ...post, data: { ...post.data, [field]: [...values], ...(kind === 'like' ? { likes: Math.max(0, (post.data.likes || 0) + Number(enabled) - Number(previous)) } : {}) } };
}
export function validateImages(files) {
  if (files.length > 3) return 'Maksimal 3 gambar per diskusi.';
  if (files.some(file => !['image/jpeg', 'image/png'].includes(file.type))) return 'Gunakan gambar PNG atau JPEG.';
  if (files.some(file => file.size > 5 * 1024 * 1024)) return 'Ukuran setiap gambar maksimal 5 MB.';
  return '';
}
