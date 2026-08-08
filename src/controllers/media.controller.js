const validator = require("validator");
const path = require("path");
const crypto = require("crypto");
const { getSupabaseClient } = require("../config/supabase");
const Media = require("../models/Media");
const { sendSuccess, sendError } = require("../utils/sendResponse");

const imageExtensions = [".jpg", ".jpeg", ".png", ".gif", ".webp", ".avif", ".svg"];
const uploadExtensions = [".jpg", ".jpeg", ".png", ".gif", ".webp"];

const uploadImage = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Image file is required"
      });
    }

    if (!req.body.altText || !req.body.altText.trim()) {
      return sendError(res, "Alt text is required", 400, [
        {
          field: "altText",
          message: "Alt text is required for uploaded images"
        }
      ]);
    }

    const extension = path.extname(req.file.originalname).toLowerCase();

    if (!uploadExtensions.includes(extension)) {
      return res.status(400).json({
        success: false,
        message: "Only jpg, jpeg, png, webp, and gif images are allowed"
      });
    }

    const supabase = getSupabaseClient();
    const bucket = process.env.SUPABASE_BUCKET || "blog-images";
    const randomString = crypto.randomBytes(8).toString("hex");
    const filename = `${Date.now()}-${randomString}${extension}`;
    const storagePath = `blogs/${filename}`;

    const { error } = await supabase.storage.from(bucket).upload(storagePath, req.file.buffer, {
      contentType: req.file.mimetype,
      cacheControl: "3600",
      upsert: false
    });

    if (error) {
      return res.status(500).json({
        success: false,
        message: error.message || "Image upload failed"
      });
    }

    const { data } = supabase.storage.from(bucket).getPublicUrl(storagePath);

    const media = await Media.create({
      filename: req.file.originalname,
      originalUrl: data.publicUrl,
      webpUrl: extension === ".webp" ? data.publicUrl : "",
      sizes: {
        thumbnail: data.publicUrl,
        card: data.publicUrl,
        full: data.publicUrl
      },
      altText: req.body.altText.trim(),
      fileSizeBytes: req.file.size,
      mimeType: req.file.mimetype,
      storagePath
    });

    return sendSuccess(res, media.toDTO(), 201);
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Image upload failed"
    });
  }
};

const getMediaLibrary = async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);
    const skip = (page - 1) * limit;
    const filter = {};

    if (req.query.search) {
      const search = req.query.search.trim();
      filter.$or = [
        { filename: { $regex: search, $options: "i" } },
        { altText: { $regex: search, $options: "i" } }
      ];
    }

    const [items, total] = await Promise.all([
      Media.find(filter).sort("-createdAt").skip(skip).limit(limit),
      Media.countDocuments(filter)
    ]);

    return sendSuccess(res, items.map((item) => item.toDTO()), 200, {
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    return next(error);
  }
};

const validateImageUrl = async (req, res) => {
  const { url } = req.body;

  if (!url || !validator.isURL(url, { require_protocol: true })) {
    return sendError(res, "Valid URL is required", 400, [
      {
        field: "url",
        message: "URL must include http:// or https://"
      }
    ]);
  }

  const parsedUrl = new URL(url);
  const pathname = parsedUrl.pathname.toLowerCase();
  const validByExtension = imageExtensions.some((extension) => pathname.endsWith(extension));
  let validByContentType = false;
  let contentType = "";

  if (!validByExtension && typeof fetch === "function") {
    try {
      const response = await fetch(url, { method: "HEAD" });
      contentType = response.headers.get("content-type") || "";
      validByContentType = contentType.startsWith("image/");
    } catch (error) {
      contentType = "";
    }
  }

  return sendSuccess(res, {
    url,
    valid: validByExtension || validByContentType,
    reason: validByExtension ? "extension" : validByContentType ? "content-type" : "not-recognized",
    contentType
  });
};

module.exports = {
  getMediaLibrary,
  uploadImage,
  validateImageUrl
};
