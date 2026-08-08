const express = require("express");
const crypto = require("crypto");
const cors = require("cors");
const authRoutes = require("./routes/auth.routes");
const blogRoutes = require("./routes/blog.routes");
const categoryRoutes = require("./routes/category.routes");
const dashboardRoutes = require("./routes/dashboard.routes");
const mediaRoutes = require("./routes/media.routes");
const publicRoutes = require("./routes/public.routes");
const tagRoutes = require("./routes/tag.routes");
const authorRoutes = require("./routes/author.routes");
const seriesRoutes = require("./routes/series.routes");
const redirectRoutes = require("./routes/redirect.routes");
const analyticsRoutes = require("./routes/analytics.routes");
const newsletterRoutes = require("./routes/newsletter.routes");
const protect = require("./middleware/auth.middleware");
const { notFound, errorHandler } = require("./middleware/error.middleware");

const app = express();

app.disable("x-powered-by");
app.use((req, res, next) => {
  const supplied = req.get("x-request-id");
  res.locals.requestId = supplied && /^[A-Za-z0-9._-]{1,100}$/.test(supplied) ? supplied : crypto.randomUUID();
  res.set("x-request-id", res.locals.requestId);
  res.set("x-content-type-options", "nosniff");
  res.set("x-frame-options", "DENY");
  res.set("referrer-policy", "strict-origin-when-cross-origin");
  next();
});

app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:3000",
    credentials: true
  })
);
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true }));

app.get(["/health", "/api/health"], (req, res) => {
  res.json({ success: true, data: { status: "ok" } });
});
app.get("/api/ready", (req, res) => {
  const mongoose = require("mongoose");
  const ready = mongoose.connection.readyState === 1;
  res.status(ready ? 200 : 503).json({ success: ready, data: { status: ready ? "ready" : "not_ready", database: ready } });
});

app.use("/api/auth", authRoutes);
app.use("/api/public", publicRoutes);
app.use("/api/blogs", protect, blogRoutes);
app.use("/api/categories", protect, categoryRoutes);
app.use("/api/dashboard", protect, dashboardRoutes);
app.use("/api/media", protect, mediaRoutes);
app.use("/api/tags", protect, tagRoutes);
app.use("/api/authors", protect, authorRoutes);
app.use("/api/series", protect, seriesRoutes);
app.use("/api/redirects", protect, redirectRoutes);
app.use("/api/analytics", analyticsRoutes);
app.use("/api/newsletter", newsletterRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
