const mongoose = require("mongoose");
const BlogPost = require("../models/BlogPost");
const Category = require("../models/Category");
const slugify = require("../utils/slugify");
const { sendSuccess, sendError } = require("../utils/sendResponse");

const ensureUniqueSlug = async (baseValue, ignoredId = null) => {
  const baseSlug = slugify(baseValue) || "category";
  let slug = baseSlug;
  let counter = 2;

  while (await Category.exists({ slug, ...(ignoredId ? { _id: { $ne: ignoredId } } : {}) })) {
    slug = `${baseSlug}-${counter}`;
    counter += 1;
  }

  return slug;
};

const validateParent = async (parentId, currentId = null) => {
  if (!parentId) {
    return null;
  }

  if (!mongoose.Types.ObjectId.isValid(parentId)) {
    const error = new Error("Invalid parent category ID");
    error.statusCode = 400;
    throw error;
  }

  if (currentId && String(parentId) === String(currentId)) {
    const error = new Error("A category cannot be its own parent");
    error.statusCode = 400;
    throw error;
  }

  const parent = await Category.findById(parentId);

  if (!parent) {
    const error = new Error("Parent category not found");
    error.statusCode = 404;
    throw error;
  }

  return parent._id;
};

const getCategories = async (req, res, next) => {
  try {
    const categories = await Category.find().sort({ displayOrder: 1, name: 1 });
    return sendSuccess(res, categories.map((category) => category.toDTO()));
  } catch (error) {
    return next(error);
  }
};

const getCategory = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return sendError(res, "Invalid Mongo ID", 400);
    }

    const category = await Category.findById(req.params.id);

    if (!category) {
      return sendError(res, "Category not found", 404);
    }

    return sendSuccess(res, category.toDTO());
  } catch (error) {
    return next(error);
  }
};

const createCategory = async (req, res, next) => {
  try {
    const slug = await ensureUniqueSlug(req.body.slug || req.body.name);
    const category = await Category.create({
      name: req.body.name,
      slug,
      description: req.body.description || "",
      parent: await validateParent(req.body.parent),
      iconName: req.body.iconName || "",
      displayOrder: req.body.displayOrder || 0,
      metaTitle: req.body.metaTitle || "",
      metaDescription: req.body.metaDescription || "",
      ogImageUrl: req.body.ogImageUrl || ""
    });

    return sendSuccess(res, category.toDTO(), 201);
  } catch (error) {
    return next(error);
  }
};

const updateCategory = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return sendError(res, "Invalid Mongo ID", 400);
    }

    const category = await Category.findById(req.params.id);

    if (!category) {
      return sendError(res, "Category not found", 404);
    }

    if (req.body.name !== undefined) {
      category.name = req.body.name;
    }

    if (req.body.slug !== undefined || req.body.name !== undefined) {
      category.slug = await ensureUniqueSlug(req.body.slug || req.body.name || category.name, category._id);
    }

    if (req.body.description !== undefined) {
      category.description = req.body.description;
    }

    if (req.body.parent !== undefined) {
      category.parent = await validateParent(req.body.parent, category._id);
    }

    if (req.body.metaTitle !== undefined) {
      category.metaTitle = req.body.metaTitle;
    }

    if (req.body.metaDescription !== undefined) {
      category.metaDescription = req.body.metaDescription;
    }

    if (req.body.iconName !== undefined) {
      category.iconName = req.body.iconName;
    }

    if (req.body.displayOrder !== undefined) {
      category.displayOrder = req.body.displayOrder;
    }

    if (req.body.ogImageUrl !== undefined) {
      category.ogImageUrl = req.body.ogImageUrl;
    }

    await category.save();
    return sendSuccess(res, category.toDTO());
  } catch (error) {
    return next(error);
  }
};

const deleteCategory = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return sendError(res, "Invalid Mongo ID", 400);
    }

    const category = await Category.findById(req.params.id);

    if (!category) {
      return sendError(res, "Category not found", 404);
    }

    const usedCount = await BlogPost.countDocuments({ category: category._id });
    const force = req.query.force === "true";

    if (usedCount > 0 && !force) {
      return sendError(res, "Category is used by blog posts", 409, [
        {
          field: "category",
          message: "Use ?force=true to delete and detach related posts"
        }
      ]);
    }

    if (force) {
      await BlogPost.updateMany({ category: category._id }, { $set: { category: null } });
    }

    await category.deleteOne();
    return sendSuccess(res, { id: req.params.id });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getCategories,
  getCategory,
  createCategory,
  updateCategory,
  deleteCategory
};
