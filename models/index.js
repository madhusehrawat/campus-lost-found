const { Schema, model } = require('mongoose');
const ref = (to) => ({ type: Schema.Types.ObjectId, ref: to, required: true });
const text = (max) => ({ type: String, required: true, trim: true, maxlength: max });
const CATEGORIES = ['ID Card', 'Wallet', 'Books', 'Earphones', 'Keys', 'Phone', 'Bag', 'Other'];

exports.CATEGORIES = CATEGORIES;
exports.User = model('User', new Schema({
  name: text(60),
  email: { ...text(100), lowercase: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['student', 'admin'], default: 'student' }
}));
exports.Item = model('Item', new Schema({
  type: { type: String, enum: ['lost', 'found'], required: true },
  title: text(80),
  description: text(600),
  category: { type: String, enum: CATEGORIES, required: true },
  location: text(80),
  date: { type: Date, required: true },
  photo: String,
  status: { type: String, enum: ['open', 'returned'], default: 'open' },
  reporter: ref('User')
}, { timestamps: true }));
exports.Claim = model('Claim', new Schema({
  item: ref('Item'),
  claimant: ref('User'),
  proof: text(500),
  status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' }
}, { timestamps: true }));
