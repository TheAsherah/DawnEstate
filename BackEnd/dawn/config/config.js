const mongoose = require("mongoose");

require("dotenv").config();

let lastDbError = null;

const connectDB = async () => {
  const dbURI = process.env.MONGODB_URI;
  if (!dbURI) {
    lastDbError = "MONGODB_URI is not configured";
    console.error("MongoDB connection error:", lastDbError);
    return false;
  }

  try {
    await mongoose.connect(dbURI, {
      serverSelectionTimeoutMS: 10000,
    });
    lastDbError = null;
    console.log("MongoDB connected successfully");
    return true;
  } catch (error) {
    lastDbError = error.message || "Connection failed";
    console.error("MongoDB connection error:", lastDbError);
    return false;
  }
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
