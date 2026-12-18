const jwt = require("jsonwebtoken");
const User = require("../models/User");

exports.verifyToken = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Not authorized, no token" });
  }

  const token = authHeader.split(" ")[1];
  if (!token) {
    return res.status(401).json({ message: "Not authorized, no token" });
  }

  if (!process.env.JWT_SECRTKEY) {
    return res
      .status(500)
      .json({ message: "Server JWT secret is not configured" });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRTKEY, {
      algorithms: ["HS256"],
    });

    const user = await User.findById(decoded.id).select("-password").lean();
    if (!user) {
      return res.status(401).json({ message: "Account no longer exists" });
    }
    if (user.status === "suspended") {
      return res
        .status(403)
        .json({ message: "Account is suspended. Contact a Super-Admin." });
    }

    req.id = String(user._id);
    req.user = user;
    req.role = user.role || (user.isadmin ? "super-admin" : "admin");
    return next();
  } catch (error) {
    if (error.name === "JsonWebTokenError") {
      return res.status(401).json({ message: "Invalid token" });
    }
    if (error.name === "TokenExpiredError") {
      return res.status(401).json({ message: "Token expired" });
    }
    return res.status(401).json({ message: "Not authorized, token failed" });
  }
};

exports.requireRole = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.role || !allowedRoles.includes(req.role)) {
      return res.status(403).json({
        message: "Access denied. Insufficient permissions.",
      });
    }
    return next();
  };
};
