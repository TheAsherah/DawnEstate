const express = require("express");
const os = require("os");
const path = require("path");
const {
  createblogCtrl,
  getblogsCtrl,
  getallBlogsCtrl,
  rejectblogCtrl,
  acceptblogCtrl,
  getlastBlogsCtrl,
  getSingleBlogCtrl,
  getblogsitemapCtrl,
  updateblogCTRL,
  createAIBlogCtrl,
  generateAIBlogDraftCtrl,
} = require("../controllers/blogcontroller");
const { verifyToken } = require("../middlewares/authMiddleware");
const router = express.Router();
const multer = require("multer");
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024, files: 22 },
});


router.get("/", getblogsitemapCtrl);
router.get("/getlastBlogs", getlastBlogsCtrl);
router.get("/getblogs", getblogsCtrl);
router.get("/getallblogs", getallBlogsCtrl);

router.get("/:slug", getSingleBlogCtrl);

router.use(verifyToken);
router.post("/generate-ai-draft", generateAIBlogDraftCtrl);
router.post(
  "/createaiblog",
  upload.fields([
    { name: "featuredImage", maxCount: 1 },
    { name: "galleryImages", maxCount: 20 },
  ]),
  createAIBlogCtrl
);

router.put("/updateblog/:id", updateblogCTRL);
router.post(
  "/AddBlog",
  upload.fields([
    { name: "featuredImage", maxCount: 1 },
    { name: "galleryImages", maxCount: 20 },
  ]),
  createblogCtrl
);




router.post("/delete", rejectblogCtrl);
router.post("/accepctblog", acceptblogCtrl);
module.exports = router;
