require("dotenv").config();

const app = require("./app");
const mongoose = require("mongoose");
const connectDB = require("./config/db");
const validateEnv = require("./config/env");

const port = process.env.PORT || 5001;

validateEnv();

connectDB().then(() => {
  const server = app.listen(port, () => {
    console.log(`Solidity Labs Blog API running on http://localhost:${port}`);
  });

  server.on("error", (error) => {
    if (error.code === "EADDRINUSE") {
      console.error(`Port ${port} is already in use.`);
      console.error("Stop the process using that port or set a different PORT in .env, for example PORT=5001.");
      process.exit(1);
    }

    console.error(error);
    process.exit(1);
  });

  const shutdown = (signal) => {
    console.log(`${signal} received; shutting down`);
    server.close(async () => {
      await mongoose.connection.close();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
  };
  process.once("SIGTERM", () => shutdown("SIGTERM"));
  process.once("SIGINT", () => shutdown("SIGINT"));
});
