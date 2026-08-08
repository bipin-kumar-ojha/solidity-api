const express = require("express");
const { body } = require("express-validator");
const {
  getCategories,
  getCategory,
  createCategory,
  updateCategory,
  deleteCategory
} = require("../controllers/category.controller");
const validate = require("../middleware/validate.middleware");
const adminOnly = require("../middleware/role.middleware")("admin");

const router = express.Router();

const createValidators = [
  body("name").trim().notEmpty().withMessage("Name is required"),
  body("slug").optional({ values: "falsy" }).trim().isLength({ min: 1 }).withMessage("Slug cannot be empty"),
  body("description").optional().isString().withMessage("Description must be a string"),
  body("parent").optional({ values: "falsy" }).isMongoId().withMessage("Parent must be a valid Mongo ID"),
  body("iconName").optional().isString().withMessage("Icon name must be a string"),
  body("displayOrder").optional().isInt({ min: 0 }).withMessage("Display order must be a positive integer"),
  body("metaTitle").optional().isString().withMessage("Meta title must be a string"),
  body("metaDescription").optional().isString().withMessage("Meta description must be a string"),
  body("ogImageUrl").optional({ values: "falsy" }).isURL({ require_protocol: true }).withMessage("OG image URL must be valid")
];

const updateValidators = [
  body("name").optional().trim().notEmpty().withMessage("Name cannot be empty"),
  body("slug").optional({ values: "falsy" }).trim().isLength({ min: 1 }).withMessage("Slug cannot be empty"),
  body("description").optional().isString().withMessage("Description must be a string"),
  body("parent").optional({ values: "falsy" }).isMongoId().withMessage("Parent must be a valid Mongo ID"),
  body("iconName").optional().isString().withMessage("Icon name must be a string"),
  body("displayOrder").optional().isInt({ min: 0 }).withMessage("Display order must be a positive integer"),
  body("metaTitle").optional().isString().withMessage("Meta title must be a string"),
  body("metaDescription").optional().isString().withMessage("Meta description must be a string"),
  body("ogImageUrl").optional({ values: "falsy" }).isURL({ require_protocol: true }).withMessage("OG image URL must be valid")
];

router.get("/", getCategories);
router.get("/:id", getCategory);
router.post("/", adminOnly, createValidators, validate, createCategory);
router.put("/:id", adminOnly, updateValidators, validate, updateCategory);
router.delete("/:id", adminOnly, deleteCategory);

module.exports = router;
