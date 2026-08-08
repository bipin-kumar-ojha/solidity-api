const mongoose = require("mongoose");

const tagSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      unique: true,
      trim: true
    },
    slug: {
      type: String,
      required: [true, "Slug is required"],
      unique: true,
      trim: true,
      lowercase: true
    },
    postCount: {
      type: Number,
      default: 0
    }
  },
  {
    timestamps: true,
    versionKey: false
  }
);

tagSchema.index({ name: 1 }, { unique: true });
tagSchema.index({ slug: 1 }, { unique: true });

tagSchema.methods.toDTO = function toDTO() {
  return {
    id: this._id.toString(),
    name: this.name,
    slug: this.slug,
    postCount: this.postCount || 0,
    createdAt: this.createdAt.toISOString(),
    updatedAt: this.updatedAt.toISOString()
  };
};

module.exports = mongoose.model("Tag", tagSchema);
