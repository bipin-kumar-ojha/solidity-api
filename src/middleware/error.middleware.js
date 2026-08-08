const mongoose = require("mongoose");
const { sendError } = require("../utils/sendResponse");

const notFound = (req, res) => {
  return sendError(res, `Route not found: ${req.originalUrl}`, 404);
};

const errorHandler = (error, req, res, next) => {
  if (res.headersSent) {
    return next(error);
  }

  if (error instanceof mongoose.Error.CastError) {
    return sendError(res, "Invalid Mongo ID", 400);
  }

  if (error instanceof mongoose.Error.ValidationError) {
    const errors = Object.values(error.errors).map((item) => ({
      field: item.path,
      message: item.message
    }));
    return sendError(res, "Validation failed", 400, errors);
  }

  if (error.code === 11000) {
    const field = Object.keys(error.keyPattern || error.keyValue || {})[0] || "field";
    return sendError(res, `Duplicate ${field}`, 409, [
      {
        field,
        message: `${field} already exists`
      }
    ]);
  }

  const statusCode = error.statusCode || 500;
  const message = statusCode === 500 ? "Server error" : error.message;

  if (statusCode === 500) {
    console.error(error);
  }

  return sendError(res, message, statusCode, error.errors || []);
};

module.exports = {
  notFound,
  errorHandler
};
