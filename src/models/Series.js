const mongoose = require("mongoose");

const seriesSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Title is required"],
      trim: true
    },
    slug: {
      type: String,
      required: [true, "Slug is required"],
      unique: true,
      trim: true,
      lowercase: true
    },
    description: {
      type: String,
      default: "",
      trim: true
    },
    totalParts: {
      type: Number,
      default: 0
    },
    isComplete: {
      type: Boolean,
      default: false
    }
  },
  {
    timestamps: true,
    versionKey: false
  }
);

seriesSchema.index({ slug: 1 }, { unique: true });

seriesSchema.methods.toDTO = function toDTO() {
  return {
    id: this._id.toString(),
    title: this.title,
    slug: this.slug,
    description: this.description || "",
    totalParts: this.totalParts || 0,
    isComplete: this.isComplete,
    createdAt: this.createdAt.toISOString(),
    updatedAt: this.updatedAt.toISOString()
  };
};

module.exports = mongoose.model("Series", seriesSchema);
