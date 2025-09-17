import mongoose from 'mongoose';

const refreshTokenSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  tokenHash: { type: String, required: true }, // sha256 of token
  issuedAt: { type: Date, default: Date.now },
  expiresAt: { type: Date, required: true, index: true },
  revoked: { type: Boolean, default: false },
  replacedByTokenHash: { type: String, default: null }, // hashed replacement token if rotated
  ip: { type: String },
  userAgent: { type: String }
}, { timestamps: true });

refreshTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 }); // cleanup via TTL in Mongo (expiresAt)
export default mongoose.model('RefreshToken', refreshTokenSchema);
