const mongoose = require("mongoose");

const mediaSchema = new mongoose.Schema(
  {
    filename: {
      type: String,
      required: true,
      trim: true
    },
    cloudinaryId: {
      type: String,
      default: "",
      trim: true
    },
    originalUrl: {
      type: String,
      required: true,
      trim: true
    },
    webpUrl: {
      type: String,
      default: "",
      trim: true
    },
    sizes: {
      thumbnail: { type: String, default: "" },
      card: { type: String, default: "" },
      full: { type: String, default: "" }
    },
    altText: {
      type: String,
      required: [true, "Alt text is required"],
      trim: true
    },
    caption: {
      type: String,
      default: "",
      trim: true
    },
    fileSizeBytes: {
      type: Number,
      default: 0
    },
    width: {
      type: Number,
      default: null
    },
    height: {
      type: Number,
      default: null
    },
    format: {
      type: String,
      default: "",
      trim: true
    },
    tags: {
      type: [String],
      default: []
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },
    mimeType: {
      type: String,
      default: "",
      trim: true
    },
    storagePath: {
      type: String,
      default: "",
      trim: true
    }
  },
  {
    timestamps: true,
    versionKey: false
  }
);

mediaSchema.index({ filename: "text", altText: "text" });
mediaSchema.index({ cloudinaryId: 1 });

mediaSchema.methods.toDTO = function toDTO() {
  return {
    id: this._id.toString(),
    url: this.originalUrl,
    path: this.storagePath || this.cloudinaryId || "",
    filename: this.filename,
    cloudinaryId: this.cloudinaryId || "",
    originalUrl: this.originalUrl,
    webpUrl: this.webpUrl || this.originalUrl,
    sizes: {
      thumbnail: this.sizes?.thumbnail || this.originalUrl,
      card: this.sizes?.card || this.originalUrl,
      full: this.sizes?.full || this.originalUrl
    },
    altText: this.altText,
    caption: this.caption || "",
    fileSizeBytes: this.fileSizeBytes,
    width: this.width,
    height: this.height,
    format: this.format || "",
    tags: this.tags || [],
    uploadedBy: this.uploadedBy ? this.uploadedBy.toString() : null,
    mimeType: this.mimeType,
    storagePath: this.storagePath,
    uploadedAt: this.createdAt.toISOString()
  };
};

module.exports = mongoose.model("Media", mediaSchema);
