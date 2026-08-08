const express = require("express");
const { body } = require("express-validator");
const { register, login, me, refresh, logout } = require("../controllers/auth.controller");
const protect = require("../middleware/auth.middleware");
const validate = require("../middleware/validate.middleware");
const rateLimit = require("../middleware/rateLimit.middleware");

const router = express.Router();

router.post(
  "/register",
  (req, res, next) => process.env.ALLOW_PUBLIC_REGISTRATION === "true" ? next() : res.status(404).json({ success: false, message: "Route not found", code: "NOT_FOUND", errors: [], requestId: res.locals.requestId }),
  [
    body("name").trim().notEmpty().withMessage("Name is required"),
    body("email").isEmail().withMessage("Valid email is required").normalizeEmail(),
    body("password").isLength({ min: 8 }).withMessage("Password must be at least 8 characters")
  ],
  validate,
  register
);

router.post(
  "/login",
  rateLimit({ max: 10, key: (req) => `login:${req.ip}:${String(req.body.email || "").toLowerCase()}` }),
  [
    body("email").isEmail().withMessage("Valid email is required").normalizeEmail(),
    body("password").notEmpty().withMessage("Password is required")
  ],
  validate,
  login
);

router.get("/me", protect, me);
router.post("/refresh", refresh);
router.post("/logout", logout);

module.exports = router;
