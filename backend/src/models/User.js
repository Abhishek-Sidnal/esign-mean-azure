import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import validator from 'validator';

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 200, index: true },
  password: { type: String, required: true, minlength: 8 },
  plan: { type: String, enum: ['free','basic','pro'], default: 'free' },
  createdAt: { type: Date, default: Date.now },
  lastLoginAt: { type: Date }
}, {
  timestamps: true
});

// Hash password before save (only when modified)
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(12); // 12 is a good balance for MVP; raise if CPU permits
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Instance method to check password
userSchema.methods.comparePassword = async function(candidate) {
  return bcrypt.compare(candidate, this.password);
};

// Static sign-up helper
userSchema.statics.safeCreate = async function({ name, email, password }) {
  if (!validator.isEmail(email)) throw new Error('Invalid email');
  if (!password || password.length < 8) throw new Error('Password must be at least 8 chars');
  const existing = await this.findOne({ email });
  if (existing) throw new Error('Email already in use');
  const user = new this({ name, email, password });
  await user.save();
  return user;
};

export default mongoose.model('User', userSchema);
