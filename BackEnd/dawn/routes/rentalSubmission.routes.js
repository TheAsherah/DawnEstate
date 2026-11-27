const express = require("express");
const router = express.Router();
const { verifyToken } = require("../middlewares/authMiddleware");
const {
  createRentalSubmissionCtrl,
  getRentalSubmissionsCtrl,
  updateSubmissionStatusCtrl,
  deleteSubmissionCtrl,
} = require("../controllers/rentalSubmissionController");

// Public submission from the multi-step wizard
router.post("/", createRentalSubmissionCtrl);

// Protected admin lead management routes
router.use(verifyToken);
router.get("/", getRentalSubmissionsCtrl);
router.patch("/:id/status", updateSubmissionStatusCtrl);
router.delete("/:id", deleteSubmissionCtrl);

module.exports = router;
