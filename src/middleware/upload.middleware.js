const path = require("path");
const multer = require("multer");

const allowedMimeTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const allowedExtensions = [".jpg", ".jpeg", ".png", ".webp", ".gif"];

const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  const extension = path.extname(file.originalname).toLowerCase();
  const isAllowedMime = allowedMimeTypes.includes(file.mimetype);
  const isAllowedExtension = allowedExtensions.includes(extension);

  if (!isAllowedMime || !isAllowedExtension) {
    return cb(new Error("Only jpg, jpeg, png, webp, and gif images are allowed"));
  }

  return cb(null, true);
};

const uploadImage = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024
  }
}).single("image");

const handleImageUpload = (req, res, next) => {
  uploadImage(req, res, (error) => {
    if (!error) {
      if (!req.file) return next();
      const bytes = req.file.buffer;
      const signatureMatches = req.file.mimetype === "image/jpeg" ? bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
        : req.file.mimetype === "image/png" ? bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
          : req.file.mimetype === "image/gif" ? ["GIF87a", "GIF89a"].includes(bytes.subarray(0, 6).toString("ascii"))
            : req.file.mimetype === "image/webp" ? bytes.subarray(0, 4).toString("ascii") === "RIFF" && bytes.subarray(8, 12).toString("ascii") === "WEBP"
              : false;
      if (!signatureMatches) return res.status(400).json({ success: false, message: "File content does not match its image type", code: "INVALID_UPLOAD_SIGNATURE", errors: [], requestId: res.locals.requestId });
      return next();
    }

    if (error instanceof multer.MulterError && error.code === "LIMIT_FILE_SIZE") {
      error.message = "Image must be 5MB or smaller";
      error.statusCode = 413;
    }

    return res.status(error.statusCode || 400).json({
      success: false,
      message: error.message,
      code: error.statusCode === 413 ? "UPLOAD_TOO_LARGE" : "INVALID_UPLOAD",
      errors: [],
      requestId: res.locals.requestId
    });
  });
};

module.exports = {
  handleImageUpload
};
