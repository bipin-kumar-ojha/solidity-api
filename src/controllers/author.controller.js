const mongoose = require("mongoose");
const Author = require("../models/Author");
const BlogPost = require("../models/BlogPost");
const slugify = require("../utils/slugify");
const { sendSuccess, sendError } = require("../utils/sendResponse");

const parseStringArray = (value) => {
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean);
  }

  if (typeof value === "string") {
    return value.split(",").map((item) => item.trim()).filter(Boolean);
  }

  return [];
};

const ensureUniqueSlug = async (baseValue, ignoredId = null) => {
  const baseSlug = slugify(baseValue) || "author";
  let slug = baseSlug;
  let counter = 2;

  while (await Author.exists({ slug, ...(ignoredId ? { _id: { $ne: ignoredId } } : {}) })) {
    slug = `${baseSlug}-${counter}`;
    counter += 1;
  }

  return slug;
};

const getAuthors = async (req, res, next) => {
  try {
    const filter = {};

    if (req.query.active !== undefined) {
      filter.isActive = req.query.active === "true";
    }

    const authors = await Author.find(filter).sort({ name: 1 });
    return sendSuccess(res, authors.map((author) => author.toDTO()));
  } catch (error) {
    return next(error);
  }
};

const getAuthor = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return sendError(res, "Invalid Mongo ID", 400);
    }

    const author = await Author.findById(req.params.id);

    if (!author) {
      return sendError(res, "Author not found", 404);
    }

    return sendSuccess(res, author.toDTO());
  } catch (error) {
    return next(error);
  }
};

const getAuthorBySlug = async (req, res, next) => {
  try {
    const author = await Author.findOne({ slug: req.params.slug });

    if (!author) {
      return sendError(res, "Author not found", 404);
    }

    return sendSuccess(res, author.toDTO());
  } catch (error) {
    return next(error);
  }
};

const createAuthor = async (req, res, next) => {
  try {
    const author = await Author.create({
      name: req.body.name,
      slug: await ensureUniqueSlug(req.body.slug || req.body.name),
      bio: req.body.bio || "",
      credentials: req.body.credentials || "",
      avatarUrl: req.body.avatarUrl || "",
      linkedinUrl: req.body.linkedinUrl || "",
      twitterUrl: req.body.twitterUrl || "",
      githubUrl: req.body.githubUrl || "",
      expertiseAreas: parseStringArray(req.body.expertiseAreas),
      isActive: req.body.isActive !== undefined ? req.body.isActive : true,
      role: req.body.role || "author"
    });

    return sendSuccess(res, author.toDTO(), 201);
  } catch (error) {
    return next(error);
  }
};

const updateAuthor = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return sendError(res, "Invalid Mongo ID", 400);
    }

    const author = await Author.findById(req.params.id);

    if (!author) {
      return sendError(res, "Author not found", 404);
    }

    ["name", "bio", "credentials", "avatarUrl", "linkedinUrl", "twitterUrl", "githubUrl", "isActive", "role"].forEach((field) => {
      if (req.body[field] !== undefined) {
        author[field] = req.body[field];
      }
    });

    if (req.body.slug !== undefined || req.body.name !== undefined) {
      author.slug = await ensureUniqueSlug(req.body.slug || req.body.name || author.name, author._id);
    }

    if (req.body.expertiseAreas !== undefined) {
      author.expertiseAreas = parseStringArray(req.body.expertiseAreas);
    }

    await author.save();
    return sendSuccess(res, author.toDTO());
  } catch (error) {
    return next(error);
  }
};

const deleteAuthor = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return sendError(res, "Invalid Mongo ID", 400);
    }

    const usedCount = await BlogPost.countDocuments({ author: req.params.id });
    const force = req.query.force === "true";

    if (usedCount > 0 && !force) {
      return sendError(res, "Author is used by blog posts", 409, [
        {
          field: "author",
          message: "Use ?force=true to delete and detach related posts"
        }
      ]);
    }

    if (force) {
      await BlogPost.updateMany({ author: req.params.id }, { $set: { author: null } });
    }

    const author = await Author.findByIdAndDelete(req.params.id);

    if (!author) {
      return sendError(res, "Author not found", 404);
    }

    return sendSuccess(res, { id: req.params.id });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getAuthors,
  getAuthor,
  getAuthorBySlug,
  createAuthor,
  updateAuthor,
  deleteAuthor
};
