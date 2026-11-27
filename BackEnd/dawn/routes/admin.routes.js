const express = require("express");
const router = express.Router();
const { verifyToken, requireRole } = require("../middlewares/authMiddleware");
const {
  getAllAdminsCtrl,
  createAdminCtrl,
  updateAdminCtrl,
  toggleSuspendAdminCtrl,
  deleteAdminCtrl,
} = require("../controllers/adminController");

router.use(verifyToken);
router.use(requireRole("super-admin"));

router.get("/", getAllAdminsCtrl);
router.post("/", createAdminCtrl);
router.put("/:id", updateAdminCtrl);
router.patch("/:id/suspend", toggleSuspendAdminCtrl);
router.delete("/:id", deleteAdminCtrl);

module.exports = router;
