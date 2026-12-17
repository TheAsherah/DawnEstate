require("dotenv").config();
const express = require("express");
const cors = require("cors");
const connectDB = require("./config/config");

const app = express();

const extraOrigins = (process.env.CORS_ORIGINS || "")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

const allowedOrigins = [
  "http://localhost:3000",
  "https://dawn-estate.com",
  "https://www.dawn-estate.com",
  "https://dawn-estate.vercel.app",
  ...extraOrigins,
];

const corsOptions = {
  origin: function (origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error("Not allowed by CORS"));
    }
  },
  credentials: true,
};

app.use(cors(corsOptions));

const PORT = process.env.PORT || 5000;

connectDB();

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get("/", (req, res) => {
  res.status(200).json({
    status: "ok",
    service: "Dawn Estate API",
    db: connectDB.getDbStatus(),
  });
});

const userRoutes = require("./routes/user.routes");
const blogRouter = require("./routes/blog.routes");
const productsRouter = require("./routes/property.routes");
const adminRouter = require("./routes/admin.routes");
const rentalSubmissionRouter = require("./routes/rentalSubmission.routes");

// Ensure DB is connected on cold-start before handling API requests
app.use("/api", async (req, res, next) => {
  const ok = await connectDB();
  if (!ok) {
    return res.status(503).json({
      message: "Database connection unavailable. Please try again shortly.",
    });
  }
  next();
});

app.use("/api/user", userRoutes);
app.use("/api/properties", productsRouter);
app.use("/api/blog", blogRouter);
app.use("/api/admins", adminRouter);
app.use("/api/rental-submissions", rentalSubmissionRouter);

// Global error handler
app.use((err, req, res, next) => {
  console.error("Unhandled error:", err);
  if (err && err.name === "MulterError") {
    const friendly =
      err.code === "LIMIT_FILE_SIZE"
        ? "One of the uploaded images is too large (max 15MB per image)."
        : err.code === "LIMIT_UNEXPECTED_FILE" || err.code === "LIMIT_FILE_COUNT"
        ? "Too many images uploaded (maximum 30 gallery photos allowed)."
        : err.message;
    return res.status(400).json({ message: friendly, error: friendly });
  }
  const statusCode = err.statusCode || 500;
  res.status(statusCode).json({
    message: err.message || "Internal Server Error",
  });
});

if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}

module.exports = app;
