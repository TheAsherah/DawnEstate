const mongoose = require("mongoose");

require("dotenv").config();

let lastDbError = null;
let connectionPromise = null;

const connectDB = async () => {
  if (mongoose.connection.readyState === 1) {
    return true;
  }
  if (connectionPromise) {
    return connectionPromise;
  }

  const dbURI = (process.env.MONGODB_URI || "").trim().replace(/^["']|["']$/g, "");
  if (!dbURI) {
    lastDbError = "MONGODB_URI is not configured";
    console.error("MongoDB connection error:", lastDbError);
    return false;
  }

  connectionPromise = mongoose
    .connect(dbURI, {
      serverSelectionTimeoutMS: 10000,
    })
    .then(() => {
      lastDbError = null;
      console.log("MongoDB connected successfully");
      return true;
    })
    .catch((error) => {
      lastDbError = error.message || "Connection failed";
      console.error("MongoDB connection error:", lastDbError);
      return false;
    })
    .finally(() => {
      connectionPromise = null;
    });

  return connectionPromise;
};

const getDbStatus = () => {
  const states = {
    0: "disconnected",
    1: "connected",
    2: "connecting",
    3: "disconnecting",
  };
  return {
    state: states[mongoose.connection.readyState] || "unknown",
    hasUri: Boolean(process.env.MONGODB_URI),
    error: mongoose.connection.readyState === 1 ? null : lastDbError,
  };
};

connectDB.getDbStatus = getDbStatus;

module.exports = connectDB;
