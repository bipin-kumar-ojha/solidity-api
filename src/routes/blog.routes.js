const express = require("express");
const { body, query } = require("express-validator");
const {
  getBlogs,
  getBlog,
  getBlogBySlug,
  createBlog,
  updateBlog,
  updateBlogStatus,
  bulkUpdateBlogs,
  deleteBlog
} = require("../controllers/blog.controller");
const validate = require("../middleware/validate.middleware");

const router = express.Router();

const statuses = ["draft", "scheduled", "published", "archived"];
const statusValidator = body("status").optional().isIn(statuses).withMessage("Status must be draft, scheduled, published, or archived");
const jsonOrArrayValidator = (field) => body(field).optional().custom((value) => Array.isArray(value) || typeof value === "string").withMessage(`${field} must be an array or JSON string`);
const jsonOrObjectValidator = (field) => body(field).optional().custom((value) => value && (typeof value === "object" || typeof value === "string")).withMessage(`${field} must be an object or JSON string`);

const createValidators = [
  body("title").trim().notEmpty().withMessage("Title is required"),
  body("slug").optional({ values: "falsy" }).trim().isLength({ min: 1 }).withMessage("Slug cannot be empty"),
  body("excerpt").trim().notEmpty().withMessage("Excerpt is required"),
  body("content").trim().notEmpty().withMessage("Content is required"),
  body("coverImage").optional({ values: "falsy" }).isURL({ require_protocol: true }).withMessage("Cover image must be a valid URL"),
  body("featuredImageUrl").optional({ values: "falsy" }).isURL({ require_protocol: true }).withMessage("Featured image must be a valid URL"),
  body("ogImageUrl").optional({ values: "falsy" }).isURL({ require_protocol: true }).withMessage("Open Graph image must be a valid URL"),
  body("canonicalUrl").optional({ values: "falsy" }).isURL({ require_protocol: true }).withMessage("Canonical URL must be a valid URL"),
  body("category").optional({ values: "falsy" }).isMongoId().withMessage("Category must be a valid Mongo ID"),
  body("authorName").optional({ values: "falsy" }).trim().notEmpty().withMessage("Author name cannot be empty"),
  body("authorRole").optional().isString().withMessage("Author role must be a string"),
  body("tags").optional().custom((value) => Array.isArray(value) || typeof value === "string").withMessage("Tags must be an array or comma-separated string"),
  statusValidator,
  body("scheduledFor").optional({ values: "falsy" }).isISO8601().withMessage("Scheduled publish date must be a valid date"),
  body("featured").optional().isBoolean().withMessage("Featured must be a boolean"),
  body("isNoindex").optional().isBoolean().withMessage("Noindex must be a boolean"),
  body("seoTitle").optional().isString().withMessage("SEO title must be a string"),
  body("seoDescription").optional().isString().withMessage("SEO description must be a string"),
  body("metaTitle").optional().isString().withMessage("Meta title must be a string"),
  body("metaDescription").optional().isString().withMessage("Meta description must be a string"),
  body("focusKeyword").optional().isString().withMessage("Focus keyword must be a string"),
  body("quickAnswerText").optional().isString().withMessage("Featured snippet / AI answer must be a string"),
  jsonOrArrayValidator("faqItems"),
  jsonOrArrayValidator("keyTakeaways"),
  jsonOrArrayValidator("definitionBlocks"),
  jsonOrArrayValidator("statisticsBlocks"),
  jsonOrArrayValidator("entityTags"),
  jsonOrObjectValidator("authorProfile"),
  jsonOrObjectValidator("series")
];

const updateValidators = [
  body("title").optional().trim().notEmpty().withMessage("Title cannot be empty"),
  body("slug").optional({ values: "falsy" }).trim().isLength({ min: 1 }).withMessage("Slug cannot be empty"),
  body("excerpt").optional().trim().notEmpty().withMessage("Excerpt cannot be empty"),
  body("content").optional().trim().notEmpty().withMessage("Content cannot be empty"),
  body("coverImage").optional({ values: "falsy" }).isURL({ require_protocol: true }).withMessage("Cover image must be a valid URL"),
  body("featuredImageUrl").optional({ values: "falsy" }).isURL({ require_protocol: true }).withMessage("Featured image must be a valid URL"),
  body("ogImageUrl").optional({ values: "falsy" }).isURL({ require_protocol: true }).withMessage("Open Graph image must be a valid URL"),
  body("canonicalUrl").optional({ values: "falsy" }).isURL({ require_protocol: true }).withMessage("Canonical URL must be a valid URL"),
  body("category").optional({ values: "falsy" }).isMongoId().withMessage("Category must be a valid Mongo ID"),
  body("authorName").optional({ values: "falsy" }).trim().notEmpty().withMessage("Author name cannot be empty"),
  body("authorRole").optional().isString().withMessage("Author role must be a string"),
  body("tags").optional().custom((value) => Array.isArray(value) || typeof value === "string").withMessage("Tags must be an array or comma-separated string"),
  statusValidator,
  body("scheduledFor").optional({ values: "falsy" }).isISO8601().withMessage("Scheduled publish date must be a valid date"),
  body("featured").optional().isBoolean().withMessage("Featured must be a boolean"),
  body("isNoindex").optional().isBoolean().withMessage("Noindex must be a boolean"),
  body("seoTitle").optional().isString().withMessage("SEO title must be a string"),
  body("seoDescription").optional().isString().withMessage("SEO description must be a string"),
  body("metaTitle").optional().isString().withMessage("Meta title must be a string"),
  body("metaDescription").optional().isString().withMessage("Meta description must be a string"),
  body("focusKeyword").optional().isString().withMessage("Focus keyword must be a string"),
  body("quickAnswerText").optional().isString().withMessage("Featured snippet / AI answer must be a string"),
  jsonOrArrayValidator("faqItems"),
  jsonOrArrayValidator("keyTakeaways"),
  jsonOrArrayValidator("definitionBlocks"),
  jsonOrArrayValidator("statisticsBlocks"),
  jsonOrArrayValidator("entityTags"),
  jsonOrObjectValidator("authorProfile"),
  jsonOrObjectValidator("series")
];

const listValidators = [
  query("status").optional().isIn(statuses).withMessage("Status must be draft, scheduled, published, or archived"),
  query("category").optional().isMongoId().withMessage("Category must be a valid Mongo ID"),
  query("featured").optional().isBoolean().withMessage("Featured must be true or false"),
  query("page").optional().isInt({ min: 1 }).withMessage("Page must be a positive integer"),
  query("limit").optional().isInt({ min: 1, max: 100 }).withMessage("Limit must be between 1 and 100")
];

router.get("/", listValidators, validate, getBlogs);
const bulkValidators = [
  body("ids").isArray({ min: 1 }).withMessage("IDs are required"),
  body("ids.*").isMongoId().withMessage("Each ID must be a valid Mongo ID"),
  body("status").optional().isIn(statuses).withMessage("Status must be draft, scheduled, published, or archived"),
  body("category").optional({ values: "falsy" }).isMongoId().withMessage("Category must be a valid Mongo ID")
];
router.patch("/bulk", bulkValidators, validate, bulkUpdateBlogs);
router.post("/bulk", bulkValidators, validate, bulkUpdateBlogs);
router.get("/slug/:slug", getBlogBySlug);
router.get("/:id", getBlog);
router.post("/", createValidators, validate, createBlog);
router.put("/:id", updateValidators, validate, updateBlog);
router.patch("/:id/status", [body("status").isIn(statuses).withMessage("Status must be draft, scheduled, published, or archived")], validate, updateBlogStatus);
router.delete("/:id", deleteBlog);

module.exports = router;
