const mongoose = require("mongoose");
const Redirect = require("../models/Redirect");
const { sendSuccess, sendError } = require("../utils/sendResponse");

const getRedirects = async (req, res, next) => {
  try {
    const redirects = await Redirect.find().sort("-createdAt");
    return sendSuccess(res, redirects.map((redirect) => redirect.toDTO()));
  } catch (error) {
    return next(error);
  }
};

const createRedirect = async (req, res, next) => {
  try {
    const redirect = await Redirect.create({
      fromSlug: req.body.fromSlug,
      toSlug: req.body.toSlug,
      type: req.body.type || 301
    });

    return sendSuccess(res, redirect.toDTO(), 201);
  } catch (error) {
    return next(error);
  }
};

const updateRedirect = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return sendError(res, "Invalid Mongo ID", 400);
    }

    const redirect = await Redirect.findById(req.params.id);

    if (!redirect) {
      return sendError(res, "Redirect not found", 404);
    }

    ["fromSlug", "toSlug", "type"].forEach((field) => {
      if (req.body[field] !== undefined) {
        redirect[field] = req.body[field];
      }
    });

    await redirect.save();
    return sendSuccess(res, redirect.toDTO());
  } catch (error) {
    return next(error);
  }
};

const deleteRedirect = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return sendError(res, "Invalid Mongo ID", 400);
    }

    const redirect = await Redirect.findByIdAndDelete(req.params.id);

    if (!redirect) {
      return sendError(res, "Redirect not found", 404);
    }

    return sendSuccess(res, { id: req.params.id });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getRedirects,
  createRedirect,
  updateRedirect,
  deleteRedirect
};
