const router = require('express').Router();
const bcrypt = require('bcryptjs');
const { User } = require('../models');

const login = (req, res, user) => req.session.regenerate(() => {
  req.session.userId = user.id;
  res.redirect('/');
});
router.get('/register', (req, res) => res.render('auth', { mode: 'register', error: null }));
router.get('/login', (req, res) => res.render('auth', { mode: 'login', error: null }));

router.post('/register', async (req, res) => {
  const { name, email, password } = req.body;
  const fail = (error) => res.status(400).render('auth', { mode: 'register', error });
  if (!name || !email || String(password).length < 8) return fail('Fill every field. Password needs 8 characters.');
  if (await User.exists({ email: String(email).toLowerCase() })) return fail('This email is already registered.');
  const user = await User.create({ name, email, password: await bcrypt.hash(String(password), 10) });
  login(req, res, user);
});
router.post('/login', async (req, res) => {
  const user = await User.findOne({ email: String(req.body.email).toLowerCase() });
  if (!user || !(await bcrypt.compare(String(req.body.password), user.password)))
    return res.status(400).render('auth', { mode: 'login', error: 'Wrong email or password.' });
  login(req, res, user);
});
router.post('/logout', (req, res) => req.session.destroy(() => res.redirect('/')));
module.exports = router;
