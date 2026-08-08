const mongoose = require("mongoose");

const categorySchema = new mongoose.Schema(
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
    description: {
      type: String,
      default: "",
      trim: true
    },
    parent: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      default: null
    },
    iconName: {
      type: String,
      default: "",
      trim: true
    },
    displayOrder: {
      type: Number,
      default: 0
    },
    metaTitle: {
      type: String,
      default: "",
      trim: true
    },
    metaDescription: {
      type: String,
      default: "",
      trim: true
    },
    ogImageUrl: {
      type: String,
      default: "",
      trim: true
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

categorySchema.index({ name: 1 }, { unique: true });
categorySchema.index({ slug: 1 }, { unique: true });

categorySchema.methods.toDTO = function toDTO() {
  return {
    id: this._id.toString(),
    name: this.name,
    slug: this.slug,
    description: this.description || "",
    parent: this.parent ? this.parent.toString() : null,
    iconName: this.iconName || "",
    displayOrder: this.displayOrder || 0,
    metaTitle: this.metaTitle || "",
    metaDescription: this.metaDescription || "",
    ogImageUrl: this.ogImageUrl || "",
    postCount: this.postCount || 0,
    createdAt: this.createdAt.toISOString(),
    updatedAt: this.updatedAt.toISOString()
  };
};

module.exports = mongoose.model("Category", categorySchema);
