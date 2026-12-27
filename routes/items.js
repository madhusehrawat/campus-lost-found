const router = require('express').Router();
const path = require('path');
const multer = require('multer');
const { Item, Claim, CATEGORIES } = require('../models');
const findMatches = require('../utils/match');

const types = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };
const upload = multer({
  storage: multer.diskStorage({
    destination: path.join(__dirname, '../public/uploads'),
    filename: (req, file, cb) => cb(null, Date.now() + '-' + Math.round(Math.random() * 1e6) + types[file.mimetype])
  }),
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (req, file, cb) => cb(null, file.mimetype in types)
});
const auth = (req, res, next) => (req.user ? next() : res.redirect('/login'));
const isAdmin = (u) => u?.role === 'admin';
const owns = (item, u) => u && (String(item.reporter._id || item.reporter) === u.id || isAdmin(u));
const safe = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

router.get('/', async (req, res) => {
  const { q = '', type = '', category = '', location = '' } = req.query;
  const filter = { status: 'open' };
  if (type) filter.type = String(type);
  if (category) filter.category = String(category);
  if (location) filter.location = new RegExp(safe(location), 'i');
  if (q) filter.$or = [{ title: new RegExp(safe(q), 'i') }, { description: new RegExp(safe(q), 'i') }];
  const items = await Item.find(filter).sort('-createdAt').limit(60);
  res.render('home', { items, query: { q, type, category, location }, CATEGORIES });
});

router.get('/report', auth, (req, res) => res.render('report', { CATEGORIES, type: req.query.type === 'found' ? 'found' : 'lost' }));
router.post('/report', auth, upload.single('photo'), async (req, res) => {
  const { type, title, description, category, location, date } = req.body;
  const item = await Item.create({ type, title, description, category, location, date,
    photo: req.file && '/uploads/' + req.file.filename, reporter: req.user.id });
  res.redirect('/items/' + item.id);
});

router.get('/items/:id', async (req, res) => {
  const item = await Item.findById(req.params.id).populate('reporter', 'name email');
  if (!item) return res.status(404).send('Report not found');
  const mine = owns(item, req.user);
  const claims = req.user
    ? await Claim.find({ item: item.id, ...(mine ? {} : { claimant: req.user.id }) }).populate('claimant', 'name email')
    : [];
  const others = await Item.find({ type: item.type === 'lost' ? 'found' : 'lost', status: 'open' });
  res.render('item', { item, mine, claims, matches: findMatches(item, others) });
});

router.post('/items/:id/claim', auth, async (req, res) => {
  const item = await Item.findById(req.params.id);
  if (!item || item.status !== 'open' || String(item.reporter) === req.user.id) return res.status(400).send('You cannot claim this report');
  if (!(await Claim.exists({ item: item.id, claimant: req.user.id })))
    await Claim.create({ item: item.id, claimant: req.user.id, proof: req.body.proof });
  res.redirect('/items/' + item.id);
});

router.post('/claims/:id/:action', auth, async (req, res) => {
  const claim = await Claim.findById(req.params.id).populate('item');
  if (!claim?.item || !owns(claim.item, req.user)) return res.status(403).send('Not allowed');
  claim.status = req.params.action === 'approve' ? 'approved' : 'rejected';
  await claim.save();
  res.redirect('/items/' + claim.item.id);
});

router.post('/items/:id/returned', auth, async (req, res) => {
  const item = await Item.findById(req.params.id);
  if (!item || !owns(item, req.user)) return res.status(403).send('Not allowed');
  item.status = 'returned';
  await item.save();
  res.redirect('/items/' + item.id);
});

router.get('/admin', auth, async (req, res) => {
  if (!isAdmin(req.user)) return res.status(403).send('Admins only');
  const items = await Item.find().sort('-createdAt').populate('reporter', 'name email');
  const pending = await Claim.countDocuments({ status: 'pending' });
  res.render('admin', { items, pending });
});
router.post('/admin/items/:id/delete', auth, async (req, res) => {
  if (!isAdmin(req.user)) return res.status(403).send('Admins only');
  await Claim.deleteMany({ item: req.params.id });
  await Item.findByIdAndDelete(req.params.id);
  res.redirect('/admin');
});
module.exports = router;
