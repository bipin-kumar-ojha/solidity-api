const { validationResult } = require("express-validator");
const { sendError } = require("../utils/sendResponse");

const validate = (req, res, next) => {
  const result = validationResult(req);

  if (result.isEmpty()) {
    return next();
  }

  const errors = result.array().map((error) => ({
    field: error.path,
    message: error.msg
  }));

  return sendError(res, "Validation failed", 400, errors);
};

module.exports = validate;
