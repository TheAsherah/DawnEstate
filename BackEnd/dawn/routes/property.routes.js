const express = require("express");
const os = require("os");
const path = require("path");
const multer = require("multer");

const { verifyToken } = require("../middlewares/authMiddleware");
const {
  getPropertySitemapCtrl,
  getLastPropertiesCtrl,
  getPropertiesCtrl,
  getAllPropertiesCtrl,
  getSinglePropertyCtrl,
  getPropertyByIdCtrl,
  updatePropertyCtrl,
  rejectPropertyCtrl,
  acceptPropertyCtrl,
  createPropertyCtrl,
  submitPublicPropertyCtrl,
  getPropertyAvailabilityCtrl,
  addBookedRangeCtrl,
  removeBookedRangeCtrl,
  addCustomRateCtrl,
  removeCustomRateCtrl,
} = require("../controllers/propertyController");

const router = express.Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024, files: 32 },
});

/* ================= PUBLIC ROUTES ================= */
router.get("/", getPropertySitemapCtrl);
router.get("/getlastproperties", getLastPropertiesCtrl);
router.get("/getproperties", getPropertiesCtrl);
router.get("/getallproperties", getAllPropertiesCtrl);
router.post(
  "/submit",
  upload.fields([
    { name: "mainImage", maxCount: 1 },
    { name: "gallery", maxCount: 30 },
  ]),
  submitPublicPropertyCtrl
);

/* ================= PROTECTED ROUTES ================= */
router.get("/id/:id", verifyToken, getPropertyByIdCtrl);
router.get("/:id/availability", getPropertyAvailabilityCtrl);
router.get("/:slug", getSinglePropertyCtrl);

router.use(verifyToken);

router.post("/:id/availability", addBookedRangeCtrl);
router.delete("/:id/availability/:rangeId", removeBookedRangeCtrl);
router.post("/:id/rates", addCustomRateCtrl);
router.delete("/:id/rates/:rateId", removeCustomRateCtrl);

router.post(
  "/add",
  upload.fields([
    { name: "mainImage", maxCount: 1 },
    { name: "gallery", maxCount: 30 },
  ]),
  createPropertyCtrl
);

router.put("/update/:id", updatePropertyCtrl);
router.post("/delete", rejectPropertyCtrl);
router.post("/acceptproperty", acceptPropertyCtrl);

module.exports = router;
