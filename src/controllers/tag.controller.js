const mongoose = require("mongoose");
const BlogPost = require("../models/BlogPost");
const Tag = require("../models/Tag");
const slugify = require("../utils/slugify");
const { sendSuccess, sendError } = require("../utils/sendResponse");

const ensureUniqueSlug = async (baseValue, ignoredId = null) => {
  const baseSlug = slugify(baseValue) || "tag";
  let slug = baseSlug;
  let counter = 2;

  while (await Tag.exists({ slug, ...(ignoredId ? { _id: { $ne: ignoredId } } : {}) })) {
    slug = `${baseSlug}-${counter}`;
    counter += 1;
  }

  return slug;
};

const getTags = async (req, res, next) => {
  try {
    const tags = await Tag.find().sort({ name: 1 });
    return sendSuccess(res, tags.map((tag) => tag.toDTO()));
  } catch (error) {
    return next(error);
  }
};

const createTag = async (req, res, next) => {
  try {
    const tag = await Tag.create({
      name: req.body.name,
      slug: await ensureUniqueSlug(req.body.slug || req.body.name)
    });

    return sendSuccess(res, tag.toDTO(), 201);
  } catch (error) {
    return next(error);
  }
};

const updateTag = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return sendError(res, "Invalid Mongo ID", 400);
    }

    const tag = await Tag.findById(req.params.id);

    if (!tag) {
      return sendError(res, "Tag not found", 404);
    }

    if (req.body.name !== undefined) {
      tag.name = req.body.name;
    }

    if (req.body.slug !== undefined || req.body.name !== undefined) {
      tag.slug = await ensureUniqueSlug(req.body.slug || req.body.name || tag.name, tag._id);
    }

    await tag.save();
    return sendSuccess(res, tag.toDTO());
  } catch (error) {
    return next(error);
  }
};

const mergeTags = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id) || !mongoose.Types.ObjectId.isValid(req.body.targetTagId)) {
      return sendError(res, "Valid tag IDs are required", 400);
    }

    const [source, target] = await Promise.all([
      Tag.findById(req.params.id),
      Tag.findById(req.body.targetTagId)
    ]);

    if (!source || !target) {
      return sendError(res, "Tag not found", 404);
    }

    await BlogPost.updateMany({ tags: source.name }, { $addToSet: { tags: target.name } });
    await BlogPost.updateMany({ tags: source.name }, { $pull: { tags: source.name } });
    await source.deleteOne();

    return sendSuccess(res, {
      mergedFrom: source.toDTO(),
      mergedInto: target.toDTO()
    });
  } catch (error) {
    return next(error);
  }
};

const deleteTag = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return sendError(res, "Invalid Mongo ID", 400);
    }

    const tag = await Tag.findById(req.params.id);

    if (!tag) {
      return sendError(res, "Tag not found", 404);
    }

    await BlogPost.updateMany({ tags: tag.name }, { $pull: { tags: tag.name } });
    await tag.deleteOne();

    return sendSuccess(res, { id: req.params.id });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getTags,
  createTag,
  updateTag,
  mergeTags,
  deleteTag
};
