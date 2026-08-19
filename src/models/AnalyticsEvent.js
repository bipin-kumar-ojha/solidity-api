const mongoose = require("mongoose");

const analyticsEventSchema = new mongoose.Schema(
  {
    post: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "BlogPost",
      default: null
    },

    postSlug: {
      type: String,
      default: "",
      trim: true,
      lowercase: true
    },

    eventType: {
      type: String,
      required: [true, "Event type is required"],
      enum: [
        "page_view",
        "share",
        "scroll_depth",
        "cta_click",
        "newsletter_view",
        "newsletter_signup"
      ],
      trim: true
    },

    referrer: {
      type: String,
      default: "",
      trim: true
    },

    country: {
      type: String,
      default: "",
      trim: true
    },

    deviceType: {
      type: String,
      enum: ["mobile", "tablet", "desktop", "unknown"],
      default: "unknown"
    },

    method: {
      type: String,
      default: "",
      trim: true
    },

    ctaType: {
      type: String,
      default: "",
      trim: true
    },

    scrollDepth: {
      type: Number,
      default: null,
      min: 0,
      max: 100
    }
  },
  {
    timestamps: true,
    versionKey: false
  }
);

// Indexes
analyticsEventSchema.index({ post: 1 });
analyticsEventSchema.index({ postSlug: 1 });
analyticsEventSchema.index({ eventType: 1 });
analyticsEventSchema.index({ createdAt: -1 });

analyticsEventSchema.methods.toDTO = function toDTO() {
  return {
    id: this._id.toString(),
    post: this.post ? this.post.toString() : null,
    postSlug: this.postSlug || "",
    eventType: this.eventType,
    referrer: this.referrer || "",
    country: this.country || "",
    deviceType: this.deviceType,
    method: this.method || "",
    ctaType: this.ctaType || "",
    scrollDepth: this.scrollDepth,
    createdAt: this.createdAt.toISOString()
  };
};

module.exports = mongoose.model("AnalyticsEvent", analyticsEventSchema);