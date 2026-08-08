const AnalyticsEvent = require("../models/AnalyticsEvent");
const BlogPost = require("../models/BlogPost");
const { sendSuccess, sendError } = require("../utils/sendResponse");

const recordEvent = async (req, res, next) => {
  try {
    const post = req.body.postSlug
      ? await BlogPost.findOne({ slug: req.body.postSlug })
      : null;

    const event = await AnalyticsEvent.create({
      post: post ? post._id : req.body.post || null,
      postSlug: req.body.postSlug || post?.slug || "",
      eventType: req.body.eventType,
      referrer: req.body.referrer || req.get("referer") || "",
      country: req.body.country || req.get("x-vercel-ip-country") || "",
      deviceType: req.body.deviceType || "unknown",
      method: req.body.method || "",
      ctaType: req.body.ctaType || "",
      scrollDepth: req.body.scrollDepth ?? null
    });

    if (post) {
      if (req.body.eventType === "share") {
        post.shareCount += 1;
      }

      if (typeof req.body.scrollDepth === "number") {
        post.avgScrollDepth = post.avgScrollDepth
          ? Number(((post.avgScrollDepth + req.body.scrollDepth) / 2).toFixed(2))
          : req.body.scrollDepth;
      }

      await post.save();
    }

    return sendSuccess(res, event.toDTO(), 201);
  } catch (error) {
    return next(error);
  }
};

const getAnalyticsSummary = async (req, res, next) => {
  try {
    const match = {};

    if (req.query.postSlug) {
      match.postSlug = req.query.postSlug;
    }

    const [byType, recentEvents] = await Promise.all([
      AnalyticsEvent.aggregate([
        { $match: match },
        { $group: { _id: "$eventType", count: { $sum: 1 } } },
        { $sort: { count: -1 } }
      ]),
      AnalyticsEvent.find(match).sort("-createdAt").limit(50)
    ]);

    return sendSuccess(res, {
      byType: byType.map((item) => ({ eventType: item._id, count: item.count })),
      recentEvents: recentEvents.map((event) => event.toDTO())
    });
  } catch (error) {
    return next(error);
  }
};

const getPostAnalytics = async (req, res, next) => {
  try {
    const post = await BlogPost.findOne({ slug: req.params.slug });

    if (!post) {
      return sendError(res, "Blog post not found", 404);
    }

    const events = await AnalyticsEvent.aggregate([
      { $match: { postSlug: post.slug } },
      { $group: { _id: "$eventType", count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);

    return sendSuccess(res, {
      post: post.toDTO(),
      events: events.map((item) => ({ eventType: item._id, count: item.count }))
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  recordEvent,
  getAnalyticsSummary,
  getPostAnalytics
};
