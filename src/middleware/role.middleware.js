const { sendError } = require("../utils/sendResponse");

module.exports = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) return sendError(res, "You do not have permission to perform this action", 403);
  return next();
};
