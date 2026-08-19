const NewsletterSubscriber = require("../models/NewsletterSubscriber");

const { sendSuccess, sendError } = require("../utils/sendResponse");

const subscribe = async (req, res, next) => {
  try {
    const { email, sourceUrl } = req.body;

    if (!email) {
      return sendError(res, "Email is required", 400);
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existing = await NewsletterSubscriber.findOne({
      email: normalizedEmail
    });

    if (existing) {
      if (existing.status === "subscribed") {
        return sendError(res, "Email is already subscribed", 409);
      }

      existing.status = "subscribed";
      existing.sourceUrl = sourceUrl || existing.sourceUrl || "";
      await existing.save();

      return sendSuccess(res, existing.toDTO());
    }

    const subscriber = await NewsletterSubscriber.create({
      email: normalizedEmail,
      sourceUrl: sourceUrl || ""
    });

    return sendSuccess(res, subscriber.toDTO(), 201);
  } catch (error) {
    return next(error);
  }
};

const unsubscribe = async (req, res, next) => {
  try {
    const { email } = req.body;

    const subscriber = await NewsletterSubscriber.findOne({ email });

    if (!subscriber) {
      return sendError(res, "Subscriber not found", 404);
    }

    if (subscriber.status === "unsubscribed") {
      return sendError(res, "Email is already unsubscribed", 409);
    }

    subscriber.status = "unsubscribed";

    await subscriber.save();

    return sendSuccess(res, subscriber.toDTO());
  } catch (error) {
    return next(error);
  }
};

const getSubscribers = async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(
      Math.max(parseInt(req.query.limit, 10) || 25, 1),
      100
    );
    const skip = (page - 1) * limit;
    const filter = {};

    if (req.query.status) {
      filter.status = req.query.status;
    }

    const [subscribers, total] = await Promise.all([
      NewsletterSubscriber.find(filter)
        .sort("-createdAt")
        .skip(skip)
        .limit(limit),
      NewsletterSubscriber.countDocuments(filter)
    ]);

    return sendSuccess(
      res,
      subscribers.map((subscriber) => subscriber.toDTO()),
      200,
      {
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      }
    );
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  subscribe,
  unsubscribe,
  getSubscribers
};