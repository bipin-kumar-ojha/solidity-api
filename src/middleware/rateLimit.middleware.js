const { sendError } = require("../utils/sendResponse");
const buckets = new Map();

module.exports = ({ windowMs = 15 * 60 * 1000, max = 10, key = (req) => req.ip }) => (req, res, next) => {
  const now = Date.now();
  const bucketKey = key(req);
  const current = buckets.get(bucketKey);
  const bucket = !current || current.resetAt <= now ? { count: 0, resetAt: now + windowMs } : current;
  bucket.count += 1;
  buckets.set(bucketKey, bucket);
  res.set("ratelimit-limit", String(max));
  res.set("ratelimit-remaining", String(Math.max(0, max - bucket.count)));
  if (bucket.count > max) {
    res.set("retry-after", String(Math.ceil((bucket.resetAt - now) / 1000)));
    return sendError(res, "Too many requests", 429);
  }
  return next();
};
