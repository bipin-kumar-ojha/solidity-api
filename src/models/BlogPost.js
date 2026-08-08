const mongoose = require("mongoose");
const {
  buildSeoWarnings,
  buildSerpPreview,
  buildShareLinks,
  buildStructuredData,
  calculateReadingTime,
  countWords,
  extractTableOfContents,
  keywordDensity
} = require("../utils/blogContent");

const blogPostSchema = new mongoose.Schema(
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
    excerpt: {
      type: String,
      required: [true, "Excerpt is required"],
      trim: true
    },
    content: {
      type: String,
      required: [true, "Content is required"]
    },
    contentJson: {
      type: mongoose.Schema.Types.Mixed,
      default: null
    },
    contentHtml: {
      type: String,
      default: ""
    },
    coverImage: {
      type: String,
      default: "",
      trim: true
    },
    coverImageAlt: {
      type: String,
      default: "",
      trim: true
    },
    featuredImageUrl: {
      type: String,
      default: "",
      trim: true
    },
    featuredImageAlt: {
      type: String,
      default: "",
      trim: true
    },
    featuredImageWidth: {
      type: Number,
      default: null
    },
    featuredImageHeight: {
      type: Number,
      default: null
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      default: null
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Author",
      default: null
    },
    seriesRef: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Series",
      default: null
    },
    authorName: {
      type: String,
      required: [true, "Author name is required"],
      trim: true
    },
    authorRole: {
      type: String,
      default: "",
      trim: true
    },
    tags: {
      type: [String],
      default: []
    },
    status: {
      type: String,
      enum: ["draft", "scheduled", "published", "archived"],
      default: "draft"
    },
    featured: {
      type: Boolean,
      default: false
    },
    seoTitle: {
      type: String,
      default: "",
      trim: true
    },
    seoDescription: {
      type: String,
      default: "",
      trim: true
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
    focusKeyword: {
      type: String,
      default: "",
      trim: true
    },
    canonicalUrl: {
      type: String,
      default: "",
      trim: true
    },
    isNoindex: {
      type: Boolean,
      default: false
    },
    robotsMeta: {
      type: String,
      default: "",
      trim: true
    },
    ogImageUrl: {
      type: String,
      default: "",
      trim: true
    },
    quickAnswerText: {
      type: String,
      default: "",
      trim: true
    },
    faqItems: {
      type: [
        {
          question: { type: String, required: true, trim: true },
          answer: { type: String, required: true, trim: true }
        }
      ],
      default: []
    },
    keyTakeaways: {
      type: [String],
      default: []
    },
    definitionBlocks: {
      type: [
        {
          term: { type: String, required: true, trim: true },
          definition: { type: String, required: true, trim: true }
        }
      ],
      default: []
    },
    statisticsBlocks: {
      type: [
        {
          stat: { type: String, required: true, trim: true },
          sourceName: { type: String, required: true, trim: true },
          sourceUrl: { type: String, required: true, trim: true },
          year: { type: Number, required: true }
        }
      ],
      default: []
    },
    entityTags: {
      type: [
        {
          name: { type: String, required: true, trim: true },
          type: {
            type: String,
            enum: ["person", "company", "product", "technology", "location"],
            required: true
          }
        }
      ],
      default: []
    },
    authorProfile: {
      name: { type: String, default: "", trim: true },
      credentials: { type: String, default: "", trim: true },
      bio: { type: String, default: "", trim: true },
      linkedinUrl: { type: String, default: "", trim: true },
      expertiseAreas: { type: [String], default: [] }
    },
    schemaType: {
      type: String,
      enum: ["Article", "BlogPosting", "TechArticle", "HowTo", "FAQPage", "NewsArticle"],
      default: "Article",
      trim: true
    },
    series: {
      title: { type: String, default: "", trim: true },
      position: { type: Number, default: null },
      total: { type: Number, default: null },
      previousSlug: { type: String, default: "", trim: true },
      nextSlug: { type: String, default: "", trim: true }
    },
    scheduledFor: {
      type: Date,
      default: null
    },
    lastModifiedAt: {
      type: Date,
      default: null
    },
    readingTimeMinutes: {
      type: Number,
      default: 1
    },
    wordCount: {
      type: Number,
      default: 0
    },
    viewCount: {
      type: Number,
      default: 0
    },
    shareCount: {
      type: Number,
      default: 0
    },
    helpfulVotes: {
      type: Number,
      default: 0
    },
    unhelpfulVotes: {
      type: Number,
      default: 0
    },
    feedback: {
      type: [
        {
          helpful: { type: Boolean, required: true },
          comment: { type: String, default: "", trim: true },
          createdAt: { type: Date, default: Date.now }
        }
      ],
      default: []
    },
    avgScrollDepth: {
      type: Number,
      default: 0
    },
    newsletterCtaPosition: {
      type: Number,
      default: null
    },
    publishedAt: {
      type: Date,
      default: null
    },
    version: {
      type: Number,
      default: 1
    }
  },
  {
    timestamps: true,
    versionKey: false
  }
);

blogPostSchema.index({ slug: 1 }, { unique: true });
blogPostSchema.index({ title: "text", excerpt: "text", content: "text", tags: "text" });
blogPostSchema.index({ status: 1, publishedAt: -1 });
blogPostSchema.index({ category: 1, tags: 1 });
blogPostSchema.index({ author: 1 });
blogPostSchema.index({ seriesRef: 1 });

blogPostSchema.pre("save", function setPublishedAt(next) {
  if (this.isModified("status") && this.status === "published" && !this.publishedAt) {
    this.publishedAt = new Date();
  }

  if (this.isModified("content") || this.isModified("contentHtml") || this.isModified("contentJson")) {
    const source = this.contentHtml || this.content || "";
    this.wordCount = countWords(source);
    this.readingTimeMinutes = calculateReadingTime(source);
  }

  if (this.isModified() && !this.isModified("viewCount")) {
    this.lastModifiedAt = new Date();
    if (!this.isNew) this.version += 1;
  }

  next();
});

blogPostSchema.methods.toDTO = function toDTO() {
  const category = this.category && typeof this.category.toDTO === "function"
    ? this.category.toDTO()
    : null;

  const contentForAnalysis = this.contentHtml || this.content || "";

  return {
    id: this._id.toString(),
    title: this.title,
    slug: this.slug,
    excerpt: this.excerpt,
    content: this.contentHtml || this.content || "",
    contentJson: this.contentJson || null,
    contentHtml: this.contentHtml || "",
    coverImage: this.coverImage || "",
    coverImageAlt: this.coverImageAlt || "",
    featuredImageUrl: this.featuredImageUrl || this.coverImage || "",
    featuredImageAlt: this.featuredImageAlt || this.coverImageAlt || "",
    featuredImageWidth: this.featuredImageWidth,
    featuredImageHeight: this.featuredImageHeight,
    category,
    categoryId: this.category ? (this.category._id || this.category).toString() : null,
    author: this.author ? this.author.toString() : null,
    authorId: this.author ? this.author.toString() : null,
    seriesRef: this.seriesRef ? this.seriesRef.toString() : null,
    authorName: this.authorName,
    authorRole: this.authorRole || "",
    tags: this.tags || [],
    status: this.status,
    featured: this.featured,
    seoTitle: this.seoTitle || "",
    seoDescription: this.seoDescription || "",
    metaTitle: this.metaTitle || this.seoTitle || "",
    metaDescription: this.metaDescription || this.seoDescription || "",
    focusKeyword: this.focusKeyword || "",
    keywordDensity: keywordDensity(contentForAnalysis, this.focusKeyword),
    canonicalUrl: this.canonicalUrl || "",
    isNoindex: this.isNoindex,
    robotsMeta: this.robotsMeta || "",
    ogImageUrl: this.ogImageUrl || this.featuredImageUrl || this.coverImage || "",
    quickAnswerText: this.quickAnswerText || "",
    faqItems: this.faqItems || [],
    keyTakeaways: this.keyTakeaways || [],
    definitionBlocks: this.definitionBlocks || [],
    statisticsBlocks: this.statisticsBlocks || [],
    entityTags: this.entityTags || [],
    authorProfile: this.authorProfile || {},
    schemaType: this.schemaType || "Article",
    series: this.series || {},
    scheduledFor: this.scheduledFor ? this.scheduledFor.toISOString() : null,
    lastModifiedAt: this.lastModifiedAt ? this.lastModifiedAt.toISOString() : this.updatedAt.toISOString(),
    readingTimeMinutes: this.readingTimeMinutes || calculateReadingTime(contentForAnalysis),
    wordCount: this.wordCount || countWords(contentForAnalysis),
    viewCount: this.viewCount || 0,
    shareCount: this.shareCount || 0,
    helpfulVotes: this.helpfulVotes || 0,
    unhelpfulVotes: this.unhelpfulVotes || 0,
    helpfulYes: this.helpfulVotes || 0,
    helpfulNo: this.unhelpfulVotes || 0,
    avgScrollDepth: this.avgScrollDepth || 0,
    newsletterCtaPosition: this.newsletterCtaPosition,
    seoWarnings: buildSeoWarnings(this),
    serpPreview: buildSerpPreview(this),
    tableOfContents: extractTableOfContents(contentForAnalysis),
    shareLinks: buildShareLinks(this),
    structuredData: buildStructuredData(this),
    publishedAt: this.publishedAt ? this.publishedAt.toISOString() : null,
    createdAt: this.createdAt.toISOString(),
    updatedAt: this.updatedAt.toISOString(),
    version: this.version || 1
  };
};

module.exports = mongoose.model("BlogPost", blogPostSchema);
