const bcrypt = require("bcryptjs");
const User = require("../models/User");

/**
 * GET /api/admins — List all admin accounts (Super-Admin only)
 */
exports.getAllAdminsCtrl = async (req, res) => {
  try {
    const admins = await User.find()
      .select("-password")
      .sort({ createdAt: -1 })
      .lean();

    const formatted = admins.map((u) => ({
      ...u,
      role: u.role || (u.isadmin ? "super-admin" : "admin"),
      status: u.status || "active",
    }));

    return res.status(200).json(formatted);
  } catch (error) {
    console.error("Error fetching admins:", error);
    return res
      .status(500)
      .json({ message: "Failed to fetch admin accounts", error: error.message });
  }
};

/**
 * POST /api/admins — Create a new admin account (Super-Admin only)
 */
exports.createAdminCtrl = async (req, res) => {
  try {
    const { name, email, password, role = "admin" } = req.body;

    if (!name?.trim() || !email?.trim() || !password || password.length < 6) {
      return res.status(400).json({
        message: "Name, email, and a password of at least 6 characters are required.",
      });
    }

    if (!["super-admin", "admin"].includes(role)) {
      return res.status(400).json({ message: "Invalid role specified." });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(400).json({ message: "An account with this email already exists." });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const newAdmin = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role,
      status: "active",
      isadmin: role === "super-admin",
    });

    const sanitized = newAdmin.toObject();
    delete sanitized.password;

    return res.status(201).json({
      message: "Admin account created successfully.",
      admin: sanitized,
    });
  } catch (error) {
    console.error("Error creating admin:", error);
    return res
      .status(500)
      .json({ message: "Failed to create admin account", error: error.message });
  }
};

/**
 * PUT /api/admins/:id — Edit an admin account (Super-Admin only)
 */
exports.updateAdminCtrl = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, email, role, password, status } = req.body;

    const target = await User.findById(id);
    if (!target) {
      return res.status(404).json({ message: "Admin account not found." });
    }

    if (String(target._id) === String(req.id)) {
      if (role && role !== "super-admin") {
        return res
          .status(400)
          .json({ message: "You cannot demote your own Super-Admin role." });
      }
      if (status && status === "suspended") {
        return res
          .status(400)
          .json({ message: "You cannot suspend your own account." });
      }
    }

    if (name?.trim()) target.name = name.trim();
    if (email?.trim()) {
      const normalizedEmail = email.trim().toLowerCase();
      const duplicate = await User.findOne({
        email: normalizedEmail,
        _id: { $ne: target._id },
      });
      if (duplicate) {
        return res
          .status(400)
          .json({ message: "Another account already uses this email." });
      }
      target.email = normalizedEmail;
    }
    if (role && ["super-admin", "admin"].includes(role)) {
      target.role = role;
      target.isadmin = role === "super-admin";
    }
    if (status && ["active", "suspended"].includes(status)) {
      target.status = status;
    }
    if (password && password.length >= 6) {
      target.password = await bcrypt.hash(password, 10);
    }

    await target.save();

    const sanitized = target.toObject();
    delete sanitized.password;

    return res.status(200).json({
      message: "Admin account updated successfully.",
      admin: sanitized,
    });
  } catch (error) {
    console.error("Error updating admin:", error);
    return res
      .status(500)
      .json({ message: "Failed to update admin account", error: error.message });
  }
};

/**
 * PATCH /api/admins/:id/suspend — Toggle active/suspended status (Super-Admin only)
 */
exports.toggleSuspendAdminCtrl = async (req, res) => {
  try {
    const { id } = req.params;
    if (String(id) === String(req.id)) {
      return res
        .status(400)
        .json({ message: "You cannot suspend your own account." });
    }

    const target = await User.findById(id);
    if (!target) {
      return res.status(404).json({ message: "Admin account not found." });
    }

    target.status = target.status === "suspended" ? "active" : "suspended";
    await target.save();

    const sanitized = target.toObject();
    delete sanitized.password;

    return res.status(200).json({
      message:
        target.status === "suspended"
          ? "Admin account suspended."
          : "Admin account reactivated.",
      admin: sanitized,
    });
  } catch (error) {
    console.error("Error suspending admin:", error);
    return res
      .status(500)
      .json({ message: "Failed to update admin status", error: error.message });
  }
};

/**
 * DELETE /api/admins/:id — Remove an admin account (Super-Admin only)
 */
exports.deleteAdminCtrl = async (req, res) => {
  try {
    const { id } = req.params;
    if (String(id) === String(req.id)) {
      return res
        .status(400)
        .json({ message: "You cannot delete your own account." });
    }

    const deleted = await User.findByIdAndDelete(id).select("-password");
    if (!deleted) {
      return res.status(404).json({ message: "Admin account not found." });
    }

    return res.status(200).json({
      message: "Admin account deleted successfully.",
      deletedAdmin: deleted,
    });
  } catch (error) {
    console.error("Error deleting admin:", error);
    return res
      .status(500)
      .json({ message: "Failed to delete admin account", error: error.message });
  }
};
