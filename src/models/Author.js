const mongoose = require("mongoose");

const authorSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true
    },
    slug: {
      type: String,
      required: [true, "Slug is required"],
      unique: true,
      trim: true,
      lowercase: true
    },
    bio: {
      type: String,
      default: "",
      trim: true
    },
    credentials: {
      type: String,
      default: "",
      trim: true
    },
    avatarUrl: {
      type: String,
      default: "",
      trim: true
    },
    linkedinUrl: {
      type: String,
      default: "",
      trim: true
    },
    twitterUrl: {
      type: String,
      default: "",
      trim: true
    },
    githubUrl: {
      type: String,
      default: "",
      trim: true
    },
    expertiseAreas: {
      type: [String],
      default: []
    },
    articleCount: {
      type: Number,
      default: 0
    },
    isActive: {
      type: Boolean,
      default: true
    },
    role: {
      type: String,
      enum: ["admin", "author"],
      default: "author"
    }
  },
  {
    timestamps: true,
    versionKey: false
  }
);

authorSchema.index({ slug: 1 }, { unique: true });
authorSchema.index({ name: "text", bio: "text", expertiseAreas: "text" });

authorSchema.methods.toDTO = function toDTO() {
  return {
    id: this._id.toString(),
    name: this.name,
    slug: this.slug,
    bio: this.bio || "",
    credentials: this.credentials || "",
    avatarUrl: this.avatarUrl || "",
    linkedinUrl: this.linkedinUrl || "",
    twitterUrl: this.twitterUrl || "",
    githubUrl: this.githubUrl || "",
    expertiseAreas: this.expertiseAreas || [],
    articleCount: this.articleCount || 0,
    isActive: this.isActive,
    role: this.role,
    createdAt: this.createdAt.toISOString(),
    updatedAt: this.updatedAt.toISOString()
  };
};

module.exports = mongoose.model("Author", authorSchema);
