const bcrypt = require("bcryptjs");
const User = require("../models/User");

const registerUser = async (name, email, password, requestedRole) => {
  const normalizedEmail = email.trim().toLowerCase();
  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    throw new Error("The email is already in use.");
  }

  const userCount = await User.countDocuments();
  const role =
    requestedRole && ["super-admin", "admin"].includes(requestedRole)
      ? requestedRole
      : userCount === 0
      ? "super-admin"
      : "admin";

  const hashedPassword = await bcrypt.hash(password, 10);
  const newUser = new User({
    name: name.trim(),
    email: normalizedEmail,
    password: hashedPassword,
    role,
    status: "active",
    isadmin: role === "super-admin",
  });
  await newUser.save();
  return newUser;
};

const loginUser = async (email, password) => {
  const normalizedEmail = email.trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail });
  if (!user) {
    throw new Error("The email or password is incorrect.");
  }
  if (user.status === "suspended") {
    throw new Error("Your account has been suspended. Please contact a Super-Admin.");
  }
  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    throw new Error("The email or password is incorrect.");
  }

  return user;
};

module.exports = {
  registerUser,
  loginUser,
};
