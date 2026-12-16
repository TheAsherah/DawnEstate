const cloudinary = require("cloudinary").v2;

cloudinary.config({
  cloud_name: process.env.COULDINARY_CLOUD_NAME || process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.COULDINARY_API_KEY || process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.COULDINARY_API_SECRET || process.env.CLOUDINARY_API_SECRET,
});

// Upload image from either a Multer file object (memory buffer or disk path) or a file path string
const cloudinaryUploadImage = async (fileOrPath, folder = "dawn-estate") => {
  try {
    const options = {
      resource_type: "auto",
      folder,
    };

    if (fileOrPath && typeof fileOrPath === "object" && Buffer.isBuffer(fileOrPath.buffer)) {
      return await new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(options, (err, result) => {
          if (err) return reject(err);
          resolve(result);
        });
        stream.end(fileOrPath.buffer);
      });
    }

    const filePath = typeof fileOrPath === "string" ? fileOrPath : fileOrPath?.path;
    if (!filePath) {
      throw new Error("No image file provided for upload");
    }

    return await cloudinary.uploader.upload(filePath, options);
  } catch (error) {
    console.error("Cloudinary Upload Error:", error);
    throw new Error(`Image upload failed: ${error?.message || "Cloudinary error"}`);
  }
};

const cloudinaryRomveImage = async (imagePublicId) => {
  try {
    return await cloudinary.uploader.destroy(imagePublicId);
  } catch (error) {
    console.error("Cloudinary Remove Error:", error);
    throw new Error(`Image removal failed: ${error?.message || "Cloudinary error"}`);
  }
};

// Remove multiple images
const cloudinaryRomveMultipleImage = async (PublicIds) => {
  try {
    return await cloudinary.api.delete_resources(PublicIds);
  } catch (error) {
    console.error("Cloudinary Bulk Remove Error:", error);
    throw new Error(`Bulk image removal failed: ${error?.message || "Cloudinary error"}`);
  }
};

module.exports = {
  cloudinaryRomveImage,
  cloudinaryUploadImage,
  cloudinaryRomveMultipleImage,
};
