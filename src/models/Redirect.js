const mongoose = require("mongoose");

const redirectSchema = new mongoose.Schema(
  {
    fromSlug: {
      type: String,
      required: [true, "From slug is required"],
      unique: true,
      trim: true,
      lowercase: true
    },
    toSlug: {
      type: String,
      required: [true, "To slug is required"],
      trim: true,
      lowercase: true
    },
    type: {
      type: Number,
      enum: [301, 302, 307, 308],
      default: 301
    }
  },
  {
    timestamps: true,
    versionKey: false
  }
);

redirectSchema.index({ fromSlug: 1 }, { unique: true });

redirectSchema.methods.toDTO = function toDTO() {
  return {
    id: this._id.toString(),
    fromSlug: this.fromSlug,
    toSlug: this.toSlug,
    type: this.type,
    createdAt: this.createdAt.toISOString(),
    updatedAt: this.updatedAt.toISOString()
  };
};

module.exports = mongoose.model("Redirect", redirectSchema);
