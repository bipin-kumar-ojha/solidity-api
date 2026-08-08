const mongoose = require("mongoose");
const BlogPost = require("../models/BlogPost");
const Series = require("../models/Series");
const slugify = require("../utils/slugify");
const { sendSuccess, sendError } = require("../utils/sendResponse");

const ensureUniqueSlug = async (baseValue, ignoredId = null) => {
  const baseSlug = slugify(baseValue) || "series";
  let slug = baseSlug;
  let counter = 2;

  while (await Series.exists({ slug, ...(ignoredId ? { _id: { $ne: ignoredId } } : {}) })) {
    slug = `${baseSlug}-${counter}`;
    counter += 1;
  }

  return slug;
};

const getSeriesList = async (req, res, next) => {
  try {
    const series = await Series.find().sort({ title: 1 });
    return sendSuccess(res, series.map((item) => item.toDTO()));
  } catch (error) {
    return next(error);
  }
};

const getSeries = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return sendError(res, "Invalid Mongo ID", 400);
    }

    const series = await Series.findById(req.params.id);

    if (!series) {
      return sendError(res, "Series not found", 404);
    }

    const posts = await BlogPost.find({ seriesRef: series._id }).sort({ "series.position": 1, publishedAt: 1 });
    return sendSuccess(res, {
      ...series.toDTO(),
      posts: posts.map((post) => post.toDTO())
    });
  } catch (error) {
    return next(error);
  }
};

const createSeries = async (req, res, next) => {
  try {
    const series = await Series.create({
      title: req.body.title,
      slug: await ensureUniqueSlug(req.body.slug || req.body.title),
      description: req.body.description || "",
      totalParts: req.body.totalParts || 0,
      isComplete: req.body.isComplete || false
    });

    return sendSuccess(res, series.toDTO(), 201);
  } catch (error) {
    return next(error);
  }
};

const updateSeries = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return sendError(res, "Invalid Mongo ID", 400);
    }

    const series = await Series.findById(req.params.id);

    if (!series) {
      return sendError(res, "Series not found", 404);
    }

    ["title", "description", "totalParts", "isComplete"].forEach((field) => {
      if (req.body[field] !== undefined) {
        series[field] = req.body[field];
      }
    });

    if (req.body.slug !== undefined || req.body.title !== undefined) {
      series.slug = await ensureUniqueSlug(req.body.slug || req.body.title || series.title, series._id);
    }

    await series.save();
    return sendSuccess(res, series.toDTO());
  } catch (error) {
    return next(error);
  }
};

const deleteSeries = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return sendError(res, "Invalid Mongo ID", 400);
    }

    const usedCount = await BlogPost.countDocuments({ seriesRef: req.params.id });
    const force = req.query.force === "true";

    if (usedCount > 0 && !force) {
      return sendError(res, "Series is used by blog posts", 409, [
        {
          field: "series",
          message: "Use ?force=true to delete and detach related posts"
        }
      ]);
    }

    if (force) {
      await BlogPost.updateMany({ seriesRef: req.params.id }, { $set: { seriesRef: null, series: {} } });
    }

    const series = await Series.findByIdAndDelete(req.params.id);

    if (!series) {
      return sendError(res, "Series not found", 404);
    }

    return sendSuccess(res, { id: req.params.id });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getSeriesList,
  getSeries,
  createSeries,
  updateSeries,
  deleteSeries
};
