const jwt = require("jsonwebtoken");
const User = require("../models/User");
const AdminSession = require("../models/AdminSession");
const crypto = require("crypto");
const { sendSuccess, sendError } = require("../utils/sendResponse");

const accessTtlSeconds = () => Number(process.env.JWT_ACCESS_TTL_SECONDS || 900);
const hashToken = (value) => crypto.createHash("sha256").update(value).digest("hex");
const signToken = (user) => {
  return jwt.sign({ id: user._id.toString(), role: user.role, type: "access" }, process.env.JWT_SECRET, {
    expiresIn: accessTtlSeconds()
  });
};
const createSession = async (user, req) => {
  const refreshToken = crypto.randomBytes(48).toString("base64url");
  const days = Number(process.env.REFRESH_TOKEN_TTL_DAYS || 30);
  const expiresAt = new Date(Date.now() + days * 86400000);
  await AdminSession.create({ user: user._id, tokenHash: hashToken(refreshToken), expiresAt, userAgent: req.get("user-agent") || "" });
  return { refreshToken, refreshExpiresAt: expiresAt };
};
const authPayload = async (user, req) => {
  const token = signToken(user);
  const session = await createSession(user, req);
  return { token, expiresAt: new Date(Date.now() + accessTtlSeconds() * 1000).toISOString(), user: user.toDTO(), ...session };
};
const setRefreshCookie = (res, value, expiresAt) => res.cookie("refreshToken", value, {
  httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/api/auth", expires: expiresAt
});

const register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    const user = await User.create({ name, email, password });
    const payload = await authPayload(user, req);
    setRefreshCookie(res, payload.refreshToken, payload.refreshExpiresAt);
    return sendSuccess(res, { token: payload.token, expiresAt: payload.expiresAt, user: payload.user }, 201);
  } catch (error) {
    return next(error);
  }
};

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: email.toLowerCase() }).select("+password");

    if (!user || !(await user.comparePassword(password))) {
      return sendError(res, "Invalid email or password", 401);
    }

    const payload = await authPayload(user, req);
    setRefreshCookie(res, payload.refreshToken, payload.refreshExpiresAt);
    return sendSuccess(res, { token: payload.token, expiresAt: payload.expiresAt, user: payload.user });
  } catch (error) {
    return next(error);
  }
};

const me = async (req, res) => {
  return sendSuccess(res, req.user.toDTO());
};

const readRefreshToken = (req) => req.body.refreshToken || (req.headers.cookie || "").split(";").map((v) => v.trim()).find((v) => v.startsWith("refreshToken="))?.slice(13);
const refresh = async (req, res, next) => {
  try {
    const raw = readRefreshToken(req);
    if (!raw) return sendError(res, "Refresh token is required", 401, [], "INVALID_REFRESH_TOKEN");
    const session = await AdminSession.findOne({ tokenHash: hashToken(raw), revokedAt: null, expiresAt: { $gt: new Date() } }).populate("user");
    if (!session || !session.user) return sendError(res, "Invalid or expired refresh token", 401, [], "INVALID_REFRESH_TOKEN");
    session.revokedAt = new Date();
    await session.save();
    const payload = await authPayload(session.user, req);
    setRefreshCookie(res, payload.refreshToken, payload.refreshExpiresAt);
    return sendSuccess(res, { token: payload.token, expiresAt: payload.expiresAt, user: payload.user });
  } catch (error) { return next(error); }
};

const logout = async (req, res, next) => {
  try {
    const raw = readRefreshToken(req);
    if (raw) await AdminSession.updateOne({ tokenHash: hashToken(raw), revokedAt: null }, { $set: { revokedAt: new Date() } });
    res.clearCookie("refreshToken", { path: "/api/auth" });
    return res.status(204).send();
  } catch (error) { return next(error); }
};

module.exports = {
  register,
  login,
  me,
  refresh,
  logout
};
