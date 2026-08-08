require("dotenv").config();

const mongoose = require("mongoose");
const connectDB = require("../config/db");
const User = require("../models/User");

const runSeed = async () => {
  const name = String(process.env.ADMIN_NAME || "").trim();
  const email = String(process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const password = String(process.env.ADMIN_PASSWORD || "");

  if (!name || !email || password.length < 12) {
    throw new Error("ADMIN_NAME, ADMIN_EMAIL, and ADMIN_PASSWORD (minimum 12 characters) are required");
  }

  await connectDB();
  const existing = await User.findOne({ email });
  if (existing) {
    existing.name = name;
    existing.role = "admin";
    await existing.save();
    console.log(`Admin already exists; profile verified for ${email}`);
    return;
  }

  await User.create({ name, email, password, role: "admin" });
  console.log(`Initial admin created for ${email}`);
};

runSeed()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(async () => mongoose.connection.close());
