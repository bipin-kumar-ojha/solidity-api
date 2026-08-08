const mongoose = require("mongoose");

const adminSessionSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  tokenHash: { type: String, required: true, unique: true },
  expiresAt: { type: Date, required: true, index: { expires: 0 } },
  revokedAt: { type: Date, default: null },
  userAgent: { type: String, default: "", maxlength: 500 }
}, { timestamps: true, versionKey: false });

module.exports = mongoose.model("AdminSession", adminSessionSchema);
