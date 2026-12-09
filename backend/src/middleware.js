const { auth } = require('./firebase');
const asyncRoute = handler => (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
const requireAuth = asyncRoute(async (req, res, next) => {
  const match = /^Bearer ([^\s]+)$/i.exec(req.headers.authorization || '');
  if (!match) return res.status(401).json({ error: 'Silakan masuk terlebih dahulu.' });
  try {
    req.user = await auth.verifyIdToken(match[1], true);
    const account = await auth.getUser(req.user.uid);
    if (account.disabled) throw new Error('disabled');
  } catch { return res.status(401).json({ error: 'Sesi tidak valid. Silakan masuk kembali.' }); }
  next();
});
const requireAdmin = (req, res, next) => {
  if (req.user?.admin !== true) return res.status(403).json({ error: 'Hanya admin yang dapat melakukan tindakan ini.' });
  next();
};
module.exports = { requireAuth, requireAdmin, asyncRoute };
