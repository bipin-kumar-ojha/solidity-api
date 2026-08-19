const validator = require("validator");
const path = require("path");
const crypto = require("crypto");
const cloudinary = require("../config/cloudinary");
const { getSupabaseClient } = require("../config/supabase");
const Media = require("../models/Media");
const { sendSuccess, sendError } = require("../utils/sendResponse");

const imageExtensions = [
  ".jpg",
  ".jpeg",
  ".png",
  ".gif",
  ".webp",
  ".avif",
  ".svg"
];

const uploadExtensions = [
  ".jpg",
  ".jpeg",
  ".png",
  ".gif",
  ".webp"
];

/**
 * Upload image to Cloudinary
 */
const uploadToCloudinary = (buffer) => {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "solidity/blogs",
        resource_type: "image"
      },
      (error, result) => {
        if (error) {
          return reject(error);
        }

        resolve(result);
      }
    );

    stream.end(buffer);
  });
};

/**
 * Upload image to Supabase
 */
const uploadToSupabase = async (file) => {
  const supabase = getSupabaseClient();

  const bucket = process.env.SUPABASE_BUCKET || "blog-images";

  const extension = path.extname(file.originalname).toLowerCase();

  const randomString = crypto.randomBytes(8).toString("hex");

  const filename = `${Date.now()}-${randomString}${extension}`;

  const storagePath = `blogs/${filename}`;

  const { error } = await supabase.storage
    .from(bucket)
    .upload(storagePath, file.buffer, {
      contentType: file.mimetype,
      cacheControl: "3600",
      upsert: false
    });

  if (error) {
    throw new Error(error.message || "Supabase image upload failed");
  }

  const { data } = supabase.storage
    .from(bucket)
    .getPublicUrl(storagePath);

  return {
    bucket,
    storagePath,
    publicUrl: data.publicUrl
  };
};

/**
 * Delete image from Cloudinary
 */
const deleteFromCloudinary = async (cloudinaryId) => {
  if (!cloudinaryId) {
    return;
  }

  const result = await cloudinary.uploader.destroy(cloudinaryId, {
    resource_type: "image"
  });

  return result;
};

/**
 * Delete image from Supabase
 */
const deleteFromSupabase = async (storagePath) => {
  if (!storagePath) {
    return;
  }

  const supabase = getSupabaseClient();

  const bucket = process.env.SUPABASE_BUCKET || "blog-images";

  const { error } = await supabase.storage
    .from(bucket)
    .remove([storagePath]);

  if (error) {
    throw new Error(error.message || "Supabase image deletion failed");
  }

  return true;
};

/**
 * Upload image
 */
const uploadImage = async (req, res, next) => {
  let cloudinaryResult = null;
  let supabaseResult = null;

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

    const storage = (process.env.MEDIA_STORAGE || "supabase")
      .trim()
      .toLowerCase();

  

    if (!["cloudinary", "supabase"].includes(storage)) {
      return sendError(
        res,
        "Invalid MEDIA_STORAGE. Use cloudinary or supabase",
        500
      );
    }

    let mediaData;

    /**
     * ==========================
     * CLOUDINARY
     * ==========================
     */
    if (storage === "cloudinary") {
      cloudinaryResult = await uploadToCloudinary(req.file.buffer);

      console.log("Cloudinary result:", cloudinaryResult);

      mediaData = {
        filename: req.file.originalname,

        cloudinaryId: cloudinaryResult.public_id,

        originalUrl: cloudinaryResult.secure_url,

        webpUrl: cloudinaryResult.secure_url,

        sizes: {
          thumbnail: cloudinaryResult.secure_url,
          card: cloudinaryResult.secure_url,
          full: cloudinaryResult.secure_url
        },

        altText: req.body.altText.trim(),

        fileSizeBytes: req.file.size,

        width: cloudinaryResult.width || null,

        height: cloudinaryResult.height || null,

        format: cloudinaryResult.format || "",

        mimeType: req.file.mimetype,

        storagePath: ""
      };
    }

    /**
     * ==========================
     * SUPABASE
     * ==========================
     */
    if (storage === "supabase") {
      supabaseResult = await uploadToSupabase(req.file);

      mediaData = {
        filename: req.file.originalname,

        cloudinaryId: "",

        originalUrl: supabaseResult.publicUrl,

        webpUrl:
          extension === ".webp"
            ? supabaseResult.publicUrl
            : "",

        sizes: {
          thumbnail: supabaseResult.publicUrl,
          card: supabaseResult.publicUrl,
          full: supabaseResult.publicUrl
        },

        altText: req.body.altText.trim(),

        fileSizeBytes: req.file.size,

        width: null,

        height: null,

        format: extension.replace(".", ""),

        mimeType: req.file.mimetype,

        storagePath: supabaseResult.storagePath
      };
    }

    /**
     * ==========================
     * SAVE TO MONGODB
     * ==========================
     */
    const media = await Media.create(mediaData);

    return sendSuccess(res, media.toDTO(), 201);
  } catch (error) {
    /**
     * If MongoDB save fails after Cloudinary upload,
     * remove the uploaded Cloudinary image.
     */
    if (cloudinaryResult?.public_id) {
      try {
        await deleteFromCloudinary(cloudinaryResult.public_id);
      } catch (cleanupError) {
        console.error(
          "Failed to cleanup Cloudinary image:",
          cleanupError
        );
      }
    }

    /**
     * If MongoDB save fails after Supabase upload,
     * remove the uploaded Supabase image.
     */
    if (supabaseResult?.storagePath) {
      try {
        await deleteFromSupabase(supabaseResult.storagePath);
      } catch (cleanupError) {
        console.error(
          "Failed to cleanup Supabase image:",
          cleanupError
        );
      }
    }

    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Image upload failed"
    });
  }
};

/**
 * Delete media
 */
const deleteMedia = async (req, res, next) => {
  try {
    const { id } = req.params;

    const media = await Media.findById(id);

    if (!media) {
      return sendError(res, "Media not found", 404);
    }

    /**
     * If media has a Cloudinary ID,
     * delete it from Cloudinary.
     */
    if (media.cloudinaryId) {
      await deleteFromCloudinary(media.cloudinaryId);
    }

    /**
     * If media has a Supabase storage path,
     * delete it from Supabase.
     */
    if (media.storagePath) {
      await deleteFromSupabase(media.storagePath);
    }

    await Media.findByIdAndDelete(id);

    return sendSuccess(
      res,
      {
        message: "Media deleted successfully"
      },
      200
    );
  } catch (error) {
    return next(error);
  }
};

/**
 * Get media library
 */
const getMediaLibrary = async (req, res, next) => {
  try {
    const page = Math.max(
      parseInt(req.query.page, 10) || 1,
      1
    );

    const limit = Math.min(
      Math.max(parseInt(req.query.limit, 10) || 20, 1),
      100
    );

    const skip = (page - 1) * limit;

    const filter = {};

    if (req.query.search) {
      const search = req.query.search.trim();

      filter.$or = [
        {
          filename: {
            $regex: search,
            $options: "i"
          }
        },
        {
          altText: {
            $regex: search,
            $options: "i"
          }
        }
      ];
    }

    const [items, total] = await Promise.all([
      Media.find(filter)
        .sort("-createdAt")
        .skip(skip)
        .limit(limit),

      Media.countDocuments(filter)
    ]);

    return sendSuccess(
      res,
      items.map((item) => item.toDTO()),
      200,
      {
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      }
    );
  } catch (error) {
    return next(error);
  }
};

/**
 * Validate image URL
 */
const validateImageUrl = async (req, res) => {
  const { url } = req.body;

  if (
    !url ||
    !validator.isURL(url, {
      require_protocol: true
    })
  ) {
    return sendError(res, "Valid URL is required", 400, [
      {
        field: "url",
        message: "URL must include http:// or https://"
      }
    ]);
  }

  const parsedUrl = new URL(url);

  const pathname = parsedUrl.pathname.toLowerCase();

  const validByExtension = imageExtensions.some(
    (extension) => pathname.endsWith(extension)
  );

  let validByContentType = false;
  let contentType = "";

  if (!validByExtension && typeof fetch === "function") {
    try {
      const response = await fetch(url, {
        method: "HEAD"
      });

      contentType =
        response.headers.get("content-type") || "";

      validByContentType =
        contentType.startsWith("image/");
    } catch (error) {
      contentType = "";
    }
  }

  return sendSuccess(res, {
    url,

    valid:
      validByExtension ||
      validByContentType,

    reason: validByExtension
      ? "extension"
      : validByContentType
        ? "content-type"
        : "not-recognized",

    contentType
  });
};

module.exports = {
  getMediaLibrary,
  uploadImage,
  validateImageUrl,
  deleteMedia
};