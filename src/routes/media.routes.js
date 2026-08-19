const express = require("express");
const { body, query } = require("express-validator");
const { getMediaLibrary, uploadImage, validateImageUrl, deleteMedia } = require("../controllers/media.controller");
const { handleImageUpload } = require("../middleware/upload.middleware");
const validate = require("../middleware/validate.middleware");

const router = express.Router();

router.get("/", [
  query("page").optional().isInt({ min: 1 }).withMessage("Page must be a positive integer"),
  query("limit").optional().isInt({ min: 1, max: 100 }).withMessage("Limit must be between 1 and 100")
], validate, getMediaLibrary);
router.post("/upload", handleImageUpload, uploadImage);

router.delete("/:id", deleteMedia);

router.post(
  "/validate-url",
  [body("url").isURL({ require_protocol: true }).withMessage("Valid URL is required")],
  validate,
  validateImageUrl
);

module.exports = router;
