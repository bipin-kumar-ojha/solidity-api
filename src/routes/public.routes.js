const express = require("express");
const { body, query } = require("express-validator");
const {
  getPublicBlogs,
  getPublicBlog,
  getPublicBlogBySlug,
  getRelatedBlogs,
  submitFeedback
} = require("../controllers/blog.controller");
const { getCategories } = require("../controllers/category.controller");
const validate = require("../middleware/validate.middleware");

const router = express.Router();

const listValidators = [
  query("category").optional().isMongoId().withMessage("Category must be a valid Mongo ID"),
  query("featured").optional().isBoolean().withMessage("Featured must be true or false"),
  query("page").optional().isInt({ min: 1 }).withMessage("Page must be a positive integer"),
  query("limit").optional().isInt({ min: 1, max: 100 }).withMessage("Limit must be between 1 and 100")
];

router.get("/blogs", listValidators, validate, getPublicBlogs);
router.get("/blogs/slug/:slug", getPublicBlogBySlug);
router.get("/blogs/slug/:slug/related", getRelatedBlogs);
router.post("/blogs/slug/:slug/feedback", [
  body("helpful").isBoolean().withMessage("Helpful must be true or false"),
  body("comment").optional().isString().withMessage("Comment must be a string")
], validate, submitFeedback);
router.get("/blogs/:id", getPublicBlog);
router.get("/categories", getCategories);

module.exports = router;
