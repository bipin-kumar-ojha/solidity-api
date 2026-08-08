const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { sendError } = require("../utils/sendResponse");

const protect = async (req, res, next) => {
  const authHeader = req.headers.authorization || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : null;

  if (!token) {
    return sendError(res, "Unauthorized access", 401);
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (decoded.type !== "access") return sendError(res, "Unauthorized access", 401);
    const user = await User.findById(decoded.id);

    if (!user) {
      return sendError(res, "Unauthorized access", 401);
    }

    req.user = user;
    return next();
  } catch (error) {
    return sendError(res, "Unauthorized access", 401);
  }
};

module.exports = protect;
