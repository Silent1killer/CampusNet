import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { data, save, insert } from './db.js';

const SECRET = process.env.JWT_SECRET || 'dev-secret-change-me';
const app = express();
app.use(cors(), express.json());

// ---------- helpers ----------
const sign = u => jwt.sign({ id: u.id, role: u.role }, SECRET, { expiresIn: '7d' });
const pub = ({ password_hash, ...u }) => u;
const byId = (table, id) => data[table].find(r => r.id === +id);
const nameOf = id => byId('users', id)?.name;
const has = (text = '', part = '') => text.toLowerCase().includes(part.toLowerCase());
const auth = (...roles) => (req, res, next) => {
  try { req.user = jwt.verify((req.headers.authorization || '').replace('Bearer ', ''), SECRET); }
  catch { return res.status(401).json({ error: 'Please sign in to continue' }); }
  if (roles.length && !roles.includes(req.user.role)) return res.status(403).json({ error: `Only ${roles.join(' / ')} accounts can do this` });
  next();
};

// ---------- auth & profile ----------
app.post('/api/auth/register', async (req, res) => {
  const { name, email, password, role = 'student', college, phone } = req.body;
  if (!name || !email || !password || password.length < 6) return res.status(400).json({ error: 'Enter your name, email and a password of at least 6 characters' });
  if (!['student', 'landlord'].includes(role)) return res.status(400).json({ error: 'Choose student or landlord' });
  if (data.users.some(u => u.email === email.toLowerCase())) return res.status(409).json({ error: 'This email is already registered. Try signing in.' });
  const u = insert('users', { name, email: email.toLowerCase(), password_hash: await bcrypt.hash(password, 10), role, college: college || null, phone: phone || null, looking: false, budget: null, preferred_locality: null, preferences: null });
  res.json({ token: sign(u), user: pub(u) });
});

app.post('/api/auth/login', async (req, res) => {
  const u = data.users.find(x => x.email === (req.body.email || '').toLowerCase());
  if (!u || !(await bcrypt.compare(req.body.password || '', u.password_hash))) return res.status(401).json({ error: 'Email or password is incorrect' });
  res.json({ token: sign(u), user: pub(u) });
});

app.get('/api/me', auth(), (req, res) => res.json(pub(byId('users', req.user.id))));

app.put('/api/profile', auth(), (req, res) => {
  const u = byId('users', req.user.id);
  const { name, college, budget, preferred_locality, preferences, phone, looking } = req.body;
  Object.assign(u, { name: name || u.name, college: college || null, budget: budget ? +budget : null, preferred_locality: preferred_locality || null, preferences: preferences || null, phone: phone || null, looking: !!looking });
  save();
  res.json(pub(u));
});

// ---------- housing ----------
const withOwner = l => ({ ...l, owner_name: nameOf(l.owner_id) });
const withHost = l => ({ ...withOwner(l), owner_phone: byId('users', l.owner_id)?.phone || null });

app.get('/api/listings', (req, res) => {
  const { locality, min, max, type, amenity } = req.query;
  res.json(data.listings
    .filter(l => l.available
      && (!locality || has(l.locality, locality))
      && (!min || l.rent >= +min) && (!max || l.rent <= +max)
      && (!type || l.type === type) && (!amenity || l.amenities.includes(amenity)))
    .sort((a, b) => b.id - a.id).map(withHost));
});

app.post('/api/listings', auth('landlord', 'admin'), (req, res) => {
  const { title, locality, rent, type, amenities = [], description, near } = req.body;
  if (!title || !locality || !rent || !type) return res.status(400).json({ error: 'Title, locality, rent and type are required' });
  res.json(insert('listings', { owner_id: req.user.id, title, locality, rent: +rent, type, amenities, description: description || null, near: near || null, available: true }));
});

// Rule-based recommender: budget fit (50) + locality match (30) + amenity overlap (20)
app.get('/api/listings/recommended', auth('student'), (req, res) => {
  const me = byId('users', req.user.id);
  if (!me.budget && !me.preferred_locality) return res.status(400).json({ error: 'Add your budget and preferred locality in Profile to get recommendations' });
  const wanted = me.preferences?.amenities || [];
  const scored = data.listings.filter(l => l.available).map(l => {
    const budgetFit = !me.budget ? 25 : l.rent <= me.budget ? 50 - 10 * (me.budget - l.rent) / me.budget : Math.max(0, 50 - 100 * (l.rent - me.budget) / me.budget);
    const loc = me.preferred_locality && has(l.locality, me.preferred_locality) ? 30 : 0;
    const am = wanted.length ? 20 * wanted.filter(a => l.amenities.includes(a)).length / wanted.length : 10;
    return { ...withHost(l), match: Math.round(budgetFit + loc + am) };
  });
  res.json(scored.sort((a, b) => b.match - a.match).slice(0, 12));
});

// ---------- roommate matching ----------
const sim = (a, b, range) => (a == null || b == null) ? 0.5 : 1 - Math.abs(a - b) / range;
function compatibility(a, b) {
  const pa = a.preferences || {}, pb = b.preferences || {};
  const budget = a.budget && b.budget ? 1 - Math.min(1, Math.abs(a.budget - b.budget) / Math.max(a.budget, b.budget)) : 0.5;
  const smoke = pa.smoking == null || pb.smoking == null ? 0.5 : +(pa.smoking === pb.smoking);
  return Math.round(30 * sim(pa.cleanliness, pb.cleanliness, 4) + 25 * sim(pa.sleep, pb.sleep, 2) + 15 * sim(pa.guests, pb.guests, 4) + 20 * smoke + 10 * budget);
}

app.get('/api/roommates', auth('student'), (req, res) => {
  const me = byId('users', req.user.id);
  if (!me.preferences) return res.status(400).json({ error: 'Fill in your lifestyle preferences in Profile to see matches' });
  res.json(data.users.filter(u => u.role === 'student' && u.id !== me.id && u.preferences)
    .map(({ id, name, college, budget, preferred_locality, preferences }) => ({ id, name, college, budget, preferred_locality, preferences, compatibility: compatibility(me, { budget, preferences }) }))
    .sort((a, b) => b.compatibility - a.compatibility));
});

// ---------- resource sharing ----------
app.get('/api/resources', (req, res) => {
  const { category, mode, locality } = req.query;
  res.json(data.resources
    .filter(r => r.status === 'available' && (!category || r.category === category) && (!mode || r.mode === mode) && (!locality || has(r.locality, locality)))
    .sort((a, b) => b.id - a.id).map(withOwner));
});

app.post('/api/resources', auth('student'), (req, res) => {
  const { title, category, mode, price = 0, locality } = req.body;
  if (!title || !category || !mode) return res.status(400).json({ error: 'Title, category and mode are required' });
  res.json(insert('resources', { owner_id: req.user.id, title, category, mode, price: mode === 'lend' ? 0 : +price, locality: locality || null, status: 'available' }));
});

app.post('/api/resources/:id/request', auth('student'), (req, res) => {
  const r = byId('resources', req.params.id);
  if (!r || r.status !== 'available') return res.status(404).json({ error: 'This item is no longer available' });
  if (r.owner_id === req.user.id) return res.status(400).json({ error: 'You cannot request your own item' });
  if (data.requests.some(x => x.resource_id === r.id && x.requester_id === req.user.id)) return res.status(409).json({ error: 'You already requested this item' });
  insert('requests', { resource_id: r.id, requester_id: req.user.id, status: 'pending' });
  res.json({ ok: true });
});

app.get('/api/requests/incoming', auth('student'), (req, res) => {
  res.json(data.requests
    .filter(x => byId('resources', x.resource_id)?.owner_id === req.user.id)
    .sort((a, b) => b.id - a.id)
    .map(x => ({ id: x.id, status: x.status, title: byId('resources', x.resource_id).title, requester: nameOf(x.requester_id) })));
});

app.patch('/api/requests/:id', auth('student'), (req, res) => {
  const { status } = req.body;
  if (!['approved', 'declined'].includes(status)) return res.status(400).json({ error: 'Status must be approved or declined' });
  const rq = byId('requests', req.params.id);
  const r = rq && byId('resources', rq.resource_id);
  if (!rq || r.owner_id !== req.user.id) return res.status(404).json({ error: 'Request not found' });
  rq.status = status;
  if (status === 'approved') r.status = 'reserved';
  save();
  res.json(rq);
});

// ---------- enquiries: student -> room owner ----------
app.post('/api/listings/:id/inquiry', auth('student'), (req, res) => {
  const l = byId('listings', req.params.id);
  if (!l) return res.status(404).json({ error: 'This room is no longer listed' });
  const { message, phone, move_in } = req.body;
  if (!message || !phone) return res.status(400).json({ error: 'Add your phone number and a short message' });
  if (data.inquiries.some(x => x.listing_id === l.id && x.student_id === req.user.id && x.status !== 'closed'))
    return res.status(409).json({ error: 'You already sent an enquiry for this room' });
  insert('inquiries', { listing_id: l.id, student_id: req.user.id, phone, message, move_in: move_in || null, status: 'new' });
  res.json({ ok: true });
});

app.get('/api/inquiries/mine', auth('student'), (req, res) => {
  res.json(data.inquiries.filter(x => x.student_id === req.user.id).sort((a, b) => b.id - a.id).map(x => {
    const l = byId('listings', x.listing_id);
    return { ...x, title: l?.title, locality: l?.locality, rent: l?.rent, owner_name: nameOf(l?.owner_id), owner_phone: byId('users', l?.owner_id)?.phone || null };
  }));
});

// ---------- landlord dashboard ----------
const mine = req => data.listings.filter(l => l.owner_id === req.user.id);

app.get('/api/host/listings', auth('landlord'), (req, res) => {
  res.json(mine(req).sort((a, b) => b.id - a.id).map(l => ({ ...l, enquiries: data.inquiries.filter(x => x.listing_id === l.id).length })));
});

app.patch('/api/host/listings/:id', auth('landlord'), (req, res) => {
  const l = mine(req).find(x => x.id === +req.params.id);
  if (!l) return res.status(404).json({ error: 'Room not found' });
  l.available = !!req.body.available;
  save();
  res.json(l);
});

app.delete('/api/host/listings/:id', auth('landlord'), (req, res) => {
  const i = data.listings.findIndex(x => x.id === +req.params.id && x.owner_id === req.user.id);
  if (i < 0) return res.status(404).json({ error: 'Room not found' });
  const [gone] = data.listings.splice(i, 1);
  data.inquiries = data.inquiries.filter(x => x.listing_id !== gone.id);
  save();
  res.json({ ok: true });
});

app.get('/api/host/inquiries', auth('landlord'), (req, res) => {
  const ids = new Set(mine(req).map(l => l.id));
  res.json(data.inquiries.filter(x => ids.has(x.listing_id)).sort((a, b) => b.id - a.id).map(x => {
    const s = byId('users', x.student_id);
    return { ...x, student_name: s?.name, college: s?.college, listing_title: byId('listings', x.listing_id)?.title };
  }));
});

app.patch('/api/host/inquiries/:id', auth('landlord'), (req, res) => {
  const ids = new Set(mine(req).map(l => l.id));
  const x = byId('inquiries', req.params.id);
  if (!x || !ids.has(x.listing_id)) return res.status(404).json({ error: 'Enquiry not found' });
  if (!['contacted', 'closed'].includes(req.body.status)) return res.status(400).json({ error: 'Status must be contacted or closed' });
  x.status = req.body.status;
  save();
  res.json(x);
});

// Students who opted in to be seen by landlords, ranked by how many of this landlord's rooms fit them
app.get('/api/host/students', auth('landlord'), (req, res) => {
  const rooms = mine(req).filter(l => l.available);
  res.json(data.users.filter(u => u.role === 'student' && u.looking === true && (u.budget || u.preferred_locality))
    .map(u => ({
      id: u.id, name: u.name, college: u.college, phone: u.phone, budget: u.budget, preferred_locality: u.preferred_locality,
      amenities: u.preferences?.amenities || [],
      fits: rooms.filter(l => (!u.budget || l.rent <= u.budget * 1.1) && (!u.preferred_locality || has(l.locality, u.preferred_locality))).length,
    })).sort((a, b) => b.fits - a.fits));
});

app.listen(process.env.PORT || 5000, () => console.log('CampusNest API running on http://localhost:5000'));
