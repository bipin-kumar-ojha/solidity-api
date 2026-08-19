const mongoose = require("mongoose");
const BlogPost = require("../models/BlogPost");
const Category = require("../models/Category");
const Redirect = require("../models/Redirect");
const slugify = require("../utils/slugify");
const { sendSuccess, sendError } = require("../utils/sendResponse");
const sanitizeHtml = require("../utils/sanitizeHtml");

const parseTags = (tags) => {
  if (Array.isArray(tags)) {
    return [...new Map(tags.map((tag) => String(tag).trim()).filter(Boolean).map((tag) => [tag.toLowerCase(), tag])).values()];
  }

  if (typeof tags === "string") {
    return [...new Map(tags.split(",").map((tag) => tag.trim()).filter(Boolean).map((tag) => [tag.toLowerCase(), tag])).values()];
  }

  return [];
};

const parseStringArray = (value) => {
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean);
  }

  if (typeof value === "string") {
    return value.split(",").map((item) => item.trim()).filter(Boolean);
  }

  return [];
};

const parseJsonField = (value, fallback) => {
  if (value === undefined) {
    return fallback;
  }

  if (typeof value !== "string") {
    return value;
  }

  try {
    return JSON.parse(value);
  } catch (error) {
    return fallback;
  }
};

const assignBlogFields = (post, body) => {
  const assignableFields = [
    "title",
    "excerpt",
    "content",
    "contentHtml",
    "coverImage",
    "coverImageAlt",
    "featuredImageUrl",
    "featuredImageAlt",
    "authorName",
    "authorRole",
    "status",
    "featured",
    "seoTitle",
    "seoDescription",
    "metaTitle",
    "metaDescription",
    "focusKeyword",
    "canonicalUrl",
    "isNoindex",
    "robotsMeta",
    "ogImageUrl",
    "quickAnswerText",
    "schemaType",
    "scheduledFor"
  ];

  assignableFields.forEach((field) => {
    if (body[field] !== undefined) {
      post[field] = body[field];
    }
  });

  if (body.content !== undefined || body.contentHtml !== undefined) {
    const clean = sanitizeHtml(body.contentHtml ?? body.content ?? "");
    post.content = clean;
    post.contentHtml = clean;
  }

  if (body.contentJson !== undefined) {
    post.contentJson = parseJsonField(body.contentJson, null);
  }

  if (body.faqItems !== undefined) {
    post.faqItems = parseJsonField(body.faqItems, []);
  }

  if (body.keyTakeaways !== undefined) {
    post.keyTakeaways = parseStringArray(parseJsonField(body.keyTakeaways, body.keyTakeaways));
  }

  if (body.definitionBlocks !== undefined) {
    post.definitionBlocks = parseJsonField(body.definitionBlocks, []);
  }

  if (body.statisticsBlocks !== undefined) {
    post.statisticsBlocks = parseJsonField(body.statisticsBlocks, []);
  }

  if (body.entityTags !== undefined) {
    post.entityTags = parseJsonField(body.entityTags, []);
  }

  if (body.authorProfile !== undefined) {
    post.authorProfile = {
      ...(post.authorProfile?.toObject ? post.authorProfile.toObject() : post.authorProfile || {}),
      ...parseJsonField(body.authorProfile, {})
    };
  }

  if (body.series !== undefined) {
    post.series = {
      ...(post.series?.toObject ? post.series.toObject() : post.series || {}),
      ...parseJsonField(body.series, {})
    };
  }
};

const ensureUniqueSlug = async (baseValue, ignoredId = null) => {
  const baseSlug = slugify(baseValue) || "blog-post";
  let slug = baseSlug;
  let counter = 2;

  while (await BlogPost.exists({ slug, ...(ignoredId ? { _id: { $ne: ignoredId } } : {}) })) {
    slug = `${baseSlug}-${counter}`;
    counter += 1;
  }

  return slug;
};

const validateCategory = async (categoryId) => {
  if (!categoryId) {
    return null;
  }

  if (!mongoose.Types.ObjectId.isValid(categoryId)) {
    const error = new Error("Invalid category ID");
    error.statusCode = 400;
    throw error;
  }

  const category = await Category.findById(categoryId);

  if (!category) {
    const error = new Error("Category not found");
    error.statusCode = 404;
    throw error;
  }

  return category._id;
};

const populateCategory = (query) => query.populate("category");

const getBlogs = async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);
    const skip = (page - 1) * limit;
    const filter = {};

    if (req.query.search) {
      const search = req.query.search.trim();
      filter.$or = [
        { title: { $regex: search, $options: "i" } },
        { excerpt: { $regex: search, $options: "i" } },
        { content: { $regex: search, $options: "i" } },
        { tags: { $regex: search, $options: "i" } }
      ];
    }

    if (req.query.status) {
      filter.status = req.query.status;
    }

    if (req.query.category) {
      if (!mongoose.Types.ObjectId.isValid(req.query.category)) {
        return sendError(res, "Invalid Mongo ID", 400);
      }
      filter.category = req.query.category;
    }

    if (req.query.featured !== undefined) {
      filter.featured = req.query.featured === "true";
    }

    const sort = req.query.sort || "-updatedAt";
    const [posts, total] = await Promise.all([
      populateCategory(BlogPost.find(filter).sort(sort).skip(skip).limit(limit)),
      BlogPost.countDocuments(filter)
    ]);

    return sendSuccess(res, posts.map((post) => post.toDTO()), 200, {
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    return next(error);
  }
};

const getPublicBlogs = async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);
    const skip = (page - 1) * limit;
    const filter = { status: "published", publishedAt: { $lte: new Date() } };

    if (req.query.search) {
      const search = req.query.search.trim();
      filter.$or = [
        { title: { $regex: search, $options: "i" } },
        { excerpt: { $regex: search, $options: "i" } },
        { content: { $regex: search, $options: "i" } },
        { tags: { $regex: search, $options: "i" } }
      ];
    }

    if (req.query.category) {
      if (!mongoose.Types.ObjectId.isValid(req.query.category)) {
        return sendError(res, "Invalid Mongo ID", 400);
      }
      filter.category = req.query.category;
    }

    if (req.query.featured !== undefined) {
      filter.featured = req.query.featured === "true";
    }

    const sort = req.query.sort || "-publishedAt";
    const [posts, total] = await Promise.all([
      populateCategory(BlogPost.find(filter).sort(sort).skip(skip).limit(limit)),
      BlogPost.countDocuments(filter)
    ]);

    return sendSuccess(res, posts.map((post) => post.toDTO()), 200, {
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    return next(error);
  }
};

const getBlog = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return sendError(res, "Invalid Mongo ID", 400);
    }

    const post = await populateCategory(BlogPost.findById(req.params.id));

    if (!post) {
      return sendError(res, "Blog post not found", 404);
    }

    return sendSuccess(res, post.toDTO());
  } catch (error) {
    return next(error);
  }
};

const getPublicBlog = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return sendError(res, "Invalid Mongo ID", 400);
    }

    const post = await populateCategory(BlogPost.findOne({ _id: req.params.id, status: "published", publishedAt: { $lte: new Date() } }));

    if (!post) {
      return sendError(res, "Blog post not found", 404);
    }

    post.viewCount += 1;
    await post.save();

    return sendSuccess(res, post.toDTO());
  } catch (error) {
    return next(error);
  }
};

const getBlogBySlug = async (req, res, next) => {
  try {
    const post = await populateCategory(BlogPost.findOne({ slug: req.params.slug }));

    if (!post) {
      return sendError(res, "Blog post not found", 404);
    }

    return sendSuccess(res, post.toDTO());
  } catch (error) {
    return next(error);
  }
};

const getPublicBlogBySlug = async (req, res, next) => {
  try {
    const post = await populateCategory(BlogPost.findOne({ slug: req.params.slug, status: "published", publishedAt: { $lte: new Date() } }));

    if (!post) {
      const redirect = await Redirect.findOne({ fromSlug: req.params.slug });

      if (redirect) {
        return res.status(301).json({
          success: true,
          redirect: {
            fromSlug: redirect.fromSlug,
            toSlug: redirect.toSlug,
            type: redirect.type,
            location: `/blog/${redirect.toSlug}`
          }
        });
      }

      return sendError(res, "Blog post not found", 404);
    }

    post.viewCount += 1;
    await post.save();

    return sendSuccess(res, post.toDTO());
  } catch (error) {
    return next(error);
  }
};

const createBlog = async (req, res, next) => {
  try {
    const slug = await ensureUniqueSlug(req.body.slug || req.body.title);
    const category = await validateCategory(req.body.categoryId ?? req.body.category);
    console.log('test');
    console.log(req.body.authorName, req.user.name);
    console.log(typeof req.body.authorName, typeof req.user.name);

    const post = new BlogPost({
      title: req.body.title,
      slug,
      excerpt: req.body.excerpt,
      content: req.body.content,
      category,
      authorName: req.body.authorName || req.user.name,
      authorRole: req.body.authorRole || req.user.role 
    });

    console.log(post);

    assignBlogFields(post, {
      ...req.body,
      status: req.body.status || "draft",
      featured: req.body.featured || false
    });
    post.tags = parseTags(req.body.tags);

    await post.save();
    await post.populate("category");
    return sendSuccess(res, post.toDTO(), 201);
  } catch (error) {
    return next(error);
  }
};

const updateBlog = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return sendError(res, "Invalid Mongo ID", 400);
    }

    const post = await BlogPost.findById(req.params.id);

    if (!post) {
      return sendError(res, "Blog post not found", 404);
    }

    const previousSlug = post.slug;
    assignBlogFields(post, req.body);

    if (req.body.slug !== undefined || req.body.title !== undefined) {
      post.slug = await ensureUniqueSlug(req.body.slug || req.body.title || post.title, post._id);
    }

    const expectedVersion = req.body.version ?? (req.get("if-match") ? Number(req.get("if-match").replace(/\"/g, "")) : undefined);
    if (expectedVersion !== undefined && expectedVersion !== post.version) {
      return sendError(res, "This post was changed by another editor", 409, [], "STALE_VERSION");
    }

    if (req.body.category !== undefined || req.body.categoryId !== undefined) {
      post.category = await validateCategory(req.body.categoryId ?? req.body.category);
    }

    if (req.body.tags !== undefined) {
      post.tags = parseTags(req.body.tags);
    }

    await post.save();

    if (previousSlug !== post.slug) {
      await Redirect.findOneAndUpdate(
        { fromSlug: previousSlug },
        { fromSlug: previousSlug, toSlug: post.slug, type: 301 },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
    }

    await post.populate("category");

    return sendSuccess(res, post.toDTO());
  } catch (error) {
    return next(error);
  }
};

const updateBlogStatus = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return sendError(res, "Invalid Mongo ID", 400);
    }

    const post = await BlogPost.findById(req.params.id);

    if (!post) {
      return sendError(res, "Blog post not found", 404);
    }

    if (req.body.status === "scheduled" && (!req.body.scheduledFor || new Date(req.body.scheduledFor) <= new Date())) {
      return sendError(res, "A future scheduledFor value is required", 422, [{ field: "scheduledFor", message: "Must be in the future" }]);
    }
    post.status = req.body.status;
    post.scheduledFor = req.body.status === "scheduled" ? req.body.scheduledFor : null;
    await post.save();
    await post.populate("category");

    return sendSuccess(res, post.toDTO());
  } catch (error) {
    return next(error);
  }
};

const bulkUpdateBlogs = async (req, res, next) => {
  try {
    const ids = Array.isArray(req.body.ids) ? req.body.ids : [];
    const invalidId = ids.find((id) => !mongoose.Types.ObjectId.isValid(id));

    if (ids.length === 0 || invalidId) {
      return sendError(res, "Valid blog IDs are required", 400);
    }

    const update = {};

    const actionStatuses = { publish: "published", unpublish: "draft", draft: "draft", archive: "archived" };
    if (req.body.action && !actionStatuses[req.body.action] && req.body.action !== "change_category") {
      return sendError(res, "Unsupported bulk action", 400, [{ field: "action", message: "Unsupported action" }]);
    }

    if (req.body.status !== undefined || actionStatuses[req.body.action]) {
      update.status = req.body.status || actionStatuses[req.body.action];
      if (update.status === "published") update.publishedAt = new Date();
    }

    if (req.body.category !== undefined) {
      update.category = await validateCategory(req.body.category);
    }

    const result = await BlogPost.updateMany({ _id: { $in: ids } }, { $set: update });

    return sendSuccess(res, {
      matched: result.matchedCount,
      modified: result.modifiedCount
    });
  } catch (error) {
    return next(error);
  }
};

const submitFeedback = async (req, res, next) => {
  try {
    const post = await BlogPost.findOne({ slug: req.params.slug, status: "published" });

    if (!post) {
      return sendError(res, "Blog post not found", 404);
    }

    const helpful = req.body.helpful === true;
    post.feedback.push({
      helpful,
      comment: req.body.comment || ""
    });

    if (helpful) {
      post.helpfulVotes += 1;
    } else {
      post.unhelpfulVotes += 1;
    }

    await post.save();

    return sendSuccess(res, {
      helpfulVotes: post.helpfulVotes,
      unhelpfulVotes: post.unhelpfulVotes
    });
  } catch (error) {
    return next(error);
  }
};

const getRelatedBlogs = async (req, res, next) => {
  try {
    const post = await BlogPost.findOne({ slug: req.params.slug, status: "published" });

    if (!post) {
      return sendError(res, "Blog post not found", 404);
    }

    const related = await populateCategory(
      BlogPost.find({
        _id: { $ne: post._id },
        status: "published",
        $or: [
          { category: post.category },
          { tags: { $in: post.tags || [] } }
        ]
      })
        .sort("-publishedAt")
        .limit(3)
    );

    return sendSuccess(res, related.map((item) => item.toDTO()));
  } catch (error) {
    return next(error);
  }
};

const deleteBlog = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return sendError(res, "Invalid Mongo ID", 400);
    }

    const post = await BlogPost.findById(req.params.id);

    if (!post) {
      return sendError(res, "Blog post not found", 404);
    }

    await post.deleteOne();
    return sendSuccess(res, { id: req.params.id });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getBlogs,
  getBlog,
  getBlogBySlug,
  getPublicBlogs,
  getPublicBlog,
  getPublicBlogBySlug,
  createBlog,
  updateBlog,
  updateBlogStatus,
  bulkUpdateBlogs,
  submitFeedback,
  getRelatedBlogs,
  deleteBlog
};
