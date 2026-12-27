require('dotenv').config({ quiet: true });
const express = require('express');
const mongoose = require('mongoose');
const session = require('express-session');
const MongoStore = require('connect-mongo');
const path = require('path');
const { User } = require('./models');

const app = express();
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: false }));
app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  store: MongoStore.create({ mongoUrl: process.env.MONGO_URI }),
  cookie: { httpOnly: true, sameSite: 'lax', maxAge: 86400000 }
}));
app.use(async (req, res, next) => {
  req.user = req.session.userId ? await User.findById(req.session.userId) : null;
  res.locals.user = req.user;
  next();
});
app.use(require('./routes/auth'));
app.use(require('./routes/items'));
app.use((err, req, res, next) => {
  console.error(err);
  res.status(400).send('Something went wrong. Check your input (photo must be under 2 MB) and go back.');
});

mongoose.connect(process.env.MONGO_URI)
  .then(() => app.listen(process.env.PORT || 3000, () => console.log('Running on port ' + (process.env.PORT || 3000))))
  .catch(err => console.error('MongoDB connection failed:', err.message));
