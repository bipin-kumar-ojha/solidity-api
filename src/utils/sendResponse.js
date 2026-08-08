const sendSuccess = (res, data = null, statusCode = 200, extra = {}) => {
  return res.status(statusCode).json({
    success: true,
    ...(data !== null ? { data } : {}),
    ...extra
  });
};

const defaultCode = (statusCode) => ({
  400: "VALIDATION_ERROR", 401: "UNAUTHENTICATED", 403: "FORBIDDEN",
  404: "NOT_FOUND", 409: "CONFLICT", 413: "PAYLOAD_TOO_LARGE",
  422: "INVALID_TRANSITION", 429: "RATE_LIMITED", 500: "INTERNAL_ERROR"
}[statusCode] || "REQUEST_FAILED");

const sendError = (res, message = "Server error", statusCode = 500, errors = [], code) => {
  return res.status(statusCode).json({
    success: false,
    message,
    code: code || defaultCode(statusCode),
    errors,
    requestId: res.locals.requestId
  });
};

module.exports = {
  sendSuccess,
  sendError
};
