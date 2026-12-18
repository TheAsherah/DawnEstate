const jwt = require("jsonwebtoken");

exports.generateToken = (user) => {
  const effectiveRole =
    user.role || (user.isadmin ? "super-admin" : "admin");

  return jwt.sign(
    {
      id: user._id,
      email: user.email,
      role: effectiveRole,
    },
    process.env.JWT_SECRTKEY,
    { expiresIn: "24h" }
  );
};
