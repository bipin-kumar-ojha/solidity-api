const express = require("express");
const { body } = require("express-validator");
const protect = require("../middleware/auth.middleware");
const validate = require("../middleware/validate.middleware");
const c = require("../controllers/newsletter.controller");
const rateLimit = require("../middleware/rateLimit.middleware");
const router = express.Router();

router.post("/subscribe", rateLimit({ max: 10 }), [body("email").isEmail().normalizeEmail(), body("consent").custom((value) => value === true).withMessage("Consent is required")], validate, c.subscribe);

router.post(
  "/unsubscribe",
  rateLimit({ max: 10 }),
  [body("email").isEmail().normalizeEmail()],
  validate,
  c.unsubscribe
);
router.get("/subscribers", protect, c.getSubscribers);
module.exports = router;
