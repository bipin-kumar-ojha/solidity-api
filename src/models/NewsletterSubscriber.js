const mongoose = require("mongoose");

const newsletterSubscriberSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      trim: true,
      lowercase: true
    },
    status: {
      type: String,
      enum: ["subscribed", "unsubscribed", "bounced"],
      default: "subscribed"
    },
    sourceUrl: {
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

newsletterSubscriberSchema.index({ email: 1 }, { unique: true });
newsletterSubscriberSchema.index({ status: 1, createdAt: -1 });

newsletterSubscriberSchema.methods.toDTO = function toDTO() {
  return {
    id: this._id.toString(),
    email: this.email,
    status: this.status,
    sourceUrl: this.sourceUrl || "",
    subscribedAt: this.createdAt.toISOString(),
    updatedAt: this.updatedAt.toISOString()
  };
};

module.exports = mongoose.model("NewsletterSubscriber", newsletterSubscriberSchema);
