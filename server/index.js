import 'dotenv/config';
import express from 'express';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import rateLimit from 'express-rate-limit';
import crypto from 'node:crypto';
import path from 'node:path';

const { MONGODB_URI, ADMIN_USER, ADMIN_PASSWORD, JWT_SECRET, PORT = 5000 } = process.env;
if (!MONGODB_URI || !ADMIN_USER || !ADMIN_PASSWORD || !JWT_SECRET) {
  console.error('Missing settings. Copy .env.example to .env and fill it in.');
  process.exit(1);
}

const Secret = mongoose.model('Secret', new mongoose.Schema({
  publicId: { type: String, unique: true, required: true },
  keyHash: { type: String, required: true },
  yourName: String,
  crushName: String
}, { timestamps: true }));

const random = n => crypto.randomBytes(n).toString('base64url');
const hash = v => crypto.createHash('sha256').update(String(v)).digest();
const same = (a, b) => crypto.timingSafeEqual(hash(a), hash(b));
const clean = v => typeof v === 'string' ? v.trim() : '';
const limit = max => rateLimit({ windowMs: 15 * 60 * 1000, limit: max, message: { error: 'Too many tries. Please wait a while.' } });

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '5kb' }));
app.use((req, res, next) => {
  res.set({ 'Referrer-Policy': 'no-referrer', 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY' });
  if (req.path.startsWith('/api')) res.set('Cache-Control', 'no-store');
  next();
});

app.post('/api/secrets', limit(30), async (req, res) => {
  const yourName = clean(req.body?.yourName), crushName = clean(req.body?.crushName);
  if (![yourName, crushName].every(n => n.length >= 1 && n.length <= 50))
    return res.status(400).json({ error: 'Enter both names, up to 50 letters each.' });
  const publicId = random(16), key = random(32);
  await Secret.create({ publicId, keyHash: hash(key).toString('hex'), yourName, crushName });
  res.status(201).json({ publicId, key });
});

// Names are returned only with the matching private key
app.post('/api/secrets/:id/unlock', limit(100), async (req, res) => {
  const s = await Secret.findOne({ publicId: req.params.id });
  const ok = s && crypto.timingSafeEqual(hash(clean(req.body?.key)), Buffer.from(s.keyHash, 'hex'));
  if (!ok) return res.status(403).json({ error: 'This private key does not open this secret.' });
  res.json({ yourName: s.yourName, crushName: s.crushName, createdAt: s.createdAt });
});

app.post('/api/admin/login', limit(10), (req, res) => {
  const user = same(req.body?.user, ADMIN_USER), pass = same(req.body?.password, ADMIN_PASSWORD);
  if (!user || !pass) return res.status(401).json({ error: 'Wrong username or password.' });
  res.json({ token: jwt.sign({ admin: true }, JWT_SECRET, { expiresIn: '2h' }) });
});

const admin = (req, res, next) => {
  try {
    jwt.verify((req.headers.authorization || '').replace('Bearer ', ''), JWT_SECRET, { algorithms: ['HS256'] });
    next();
  } catch { res.status(401).json({ error: 'Please log in again.' }); }
};

app.get('/api/admin/secrets', admin, async (req, res) => {
  const q = clean(req.query.q).slice(0, 50).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const filter = q ? { $or: ['yourName', 'crushName'].map(f => ({ [f]: { $regex: q, $options: 'i' } })) } : {};
  const since = days => Secret.countDocuments({ createdAt: { $gte: new Date(Date.now() - days * 864e5) } });
  const [items, matches, total, day, week] = await Promise.all([
    Secret.find(filter, 'yourName crushName createdAt').sort({ createdAt: -1 }).skip((page - 1) * 20).limit(20),
    Secret.countDocuments(filter), Secret.countDocuments(), since(1), since(7)
  ]);
  res.json({ items, pages: Math.max(1, Math.ceil(matches / 20)), stats: { total, day, week } });
});

app.delete('/api/admin/secrets/:id', admin, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'Invalid ID.' });
  await Secret.findByIdAndDelete(req.params.id);
  res.json({ ok: true });
});

app.use('/api', (req, res) => res.status(404).json({ error: 'Not found.' }));
const dist = path.resolve('dist');
app.use(express.static(dist));
app.use((req, res) => res.sendFile(path.join(dist, 'index.html')));
app.use((err, req, res, next) => {
  console.error(err.message);
  res.status(err.status || 500).json({ error: 'Something went wrong. Please try again.' });
});

await mongoose.connect(MONGODB_URI);
app.listen(PORT, () => console.log(`Secret Crush running on http://localhost:${PORT}`));
