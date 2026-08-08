const express = require("express");
const { getSeoAudit, getStats } = require("../controllers/dashboard.controller");

const router = express.Router();

router.get("/stats", getStats);
router.get("/seo-audit", getSeoAudit);

module.exports = router;
