const fs = require("fs");
const { Property, AVAILABILITY_STATUSES } = require("../models/Property");
const User = require("../models/User");
const PropertyService = require("../services/property.service");
const { cloudinaryUploadImage } = require("../utils/cloudinary");

const slugify = (str = "") =>
  str
    .toString()
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");

const parseNumericField = (val) => {
  if (val === undefined || val === null || val === "") return undefined;
  const cleaned = Number(String(val).replace(/,/g, "").trim());
  return Number.isFinite(cleaned) ? cleaned : undefined;
};

const cleanupFiles = (files) => {
  if (!files) return;
  const all = [
    ...(files.mainImage || []),
    ...(files.gallery || []),
  ];
  for (const file of all) {
    if (file?.path) {
      fs.promises.unlink(file.path).catch(() => {});
    }
  }
};

/** --------------------------------------------------
 * @desc    Create new Property (Authenticated CMS)
 * @route   POST /api/properties/add
 -------------------------------------------------- **/
exports.createPropertyCtrl = async (req, res) => {
  const {
    title,
    slug,
    price,
    category,
    prestation,
    city,
    address,
    surface,
    bedrooms,
    bathrooms,
    pool,
    metaTitle,
    metaDescription,
    description,
  } = req.body;

  const user = req.id;
  const files = req.files;

  try {
    const staff = await User.findById(user);
    if (!staff) {
      return res
        .status(403)
        .json({ message: "Access denied. Staff or admin only." });
    }

    const parsedPrice = parseNumericField(price);
    if (!title || parsedPrice === undefined || !city || !files?.mainImage) {
      return res.status(400).json({
        message: "Title, valid numeric price, city, and main image are required",
      });
    }

    const finalSlug = slugify(slug || title) || `property-${Date.now()}`;

    // Upload main image to Cloudinary
    const mainImageUpload = await cloudinaryUploadImage(
      files.mainImage[0].path
    );

    // Upload gallery images to Cloudinary
    const galleryImages = [];
    if (files.gallery && files.gallery.length > 0) {
      for (const img of files.gallery) {
        const uploaded = await cloudinaryUploadImage(img.path);
        galleryImages.push({
          url: uploaded.secure_url,
          publicId: uploaded.public_id,
        });
      }
    }

    const newProperty = await PropertyService.createProperty({
      title,
      slug: finalSlug,
      price: parsedPrice,
      category: category || "villa",
      prestation: prestation || "sale",
      city,
      address,
      surface: parseNumericField(surface),
      bedrooms: parseNumericField(bedrooms),
      bathrooms: parseNumericField(bathrooms),
      pool: pool === "no" || pool === false || pool === "false" ? "no" : "yes",
      metaTitle: metaTitle || title,
      metaDescription,
      description: description || `${title} in ${city}`,
      user,
      mainImage: {
        url: mainImageUpload.secure_url,
        publicId: mainImageUpload.public_id,
      },
      gallery: galleryImages,
    });

    res.status(201).json({
      message: "Property created successfully",
      property: newProperty,
    });
  } catch (error) {
    console.error("Error creating property:", error);
    res
      .status(500)
      .json({ message: "Error creating property", error: error.message });
  } finally {
    cleanupFiles(files);
  }
};

/** --------------------------------------------------
 * @desc    Submit a Property publicly (pending admin review)
 * @route   POST /api/properties/submit
 -------------------------------------------------- **/
exports.submitPublicPropertyCtrl = async (req, res) => {
  const {
    firstName,
    lastName,
    title,
    price,
    category,
    prestation,
    city,
    address,
    surface,
    bedrooms,
    bathrooms,
    pool,
    description,
  } = req.body;

  const files = req.files;

  try {
    const parsedPrice = parseNumericField(price);
    const derivedTitle =
      title?.trim() ||
      `${category ? category.charAt(0).toUpperCase() + category.slice(1) : "Property"} in ${address || city || "Marrakech"}`;

    if (!firstName || !lastName || !city || parsedPrice === undefined) {
      return res.status(400).json({
        message: "First name, last name, city, and valid price are required",
      });
    }

    const finalSlug = `${slugify(derivedTitle)}-${Date.now()}`;

    let mainImage = { url: "", publicId: null };
    if (files?.mainImage?.[0]) {
      const mainImageUpload = await cloudinaryUploadImage(
        files.mainImage[0].path
      );
      mainImage = {
        url: mainImageUpload.secure_url,
        publicId: mainImageUpload.public_id,
      };
    }

    const galleryImages = [];
    if (files?.gallery?.length > 0) {
      for (const img of files.gallery) {
        const uploaded = await cloudinaryUploadImage(img.path);
        galleryImages.push({
          url: uploaded.secure_url,
          publicId: uploaded.public_id,
        });
      }
    }

    const newProperty = await PropertyService.createProperty({
      title: derivedTitle,
      slug: finalSlug,
      price: parsedPrice,
      category: category || "villa",
      prestation: prestation || "sale",
      city: city || "Marrakech",
      address,
      surface: parseNumericField(surface),
      bedrooms: parseNumericField(bedrooms),
      bathrooms: parseNumericField(bathrooms),
      pool: pool === "no" || pool === false || pool === "false" ? "no" : "yes",
      description:
        description?.trim() ||
        `Submitted by ${firstName} ${lastName}. ${derivedTitle}.`,
      ownerFirstName: firstName,
      ownerLastName: lastName,
      mainImage,
      gallery: galleryImages,
    });

    res.status(201).json({
      message: "Property submitted for review successfully",
      property: newProperty,
    });
  } catch (error) {
    console.error("Error submitting property:", error);
    res
      .status(500)
      .json({ message: "Error submitting property", error: error.message });
  } finally {
    cleanupFiles(files);
  }
};

exports.getAllPropertiesCtrl = async (req, res) => {
  try {
    const properties = await Property.find({ accepted: true })
      .sort({ createdAt: -1 })
      .lean();

    res.status(200).json(properties);
  } catch (error) {
    console.error("Error fetching properties:", error);
    res.status(500).json({ message: "Error fetching properties", error: error.message });
  }
};

exports.getSinglePropertyCtrl = async (req, res) => {
  try {
    const { slug } = req.params;
    if (!slug) {
      return res.status(400).json({ message: "Property slug is required" });
    }

    const property = await Property.findOne({ slug, accepted: true }).lean();

    if (!property) {
      return res.status(404).json({ message: "Property not found" });
    }

    res.status(200).json(property);
  } catch (error) {
    console.error("Error fetching property:", error);
    res.status(500).json({ message: "Internal Server Error", error: error.message });
  }
};

/* ================= GET PROPERTY BY ID (ADMIN) ================= */
exports.getPropertyByIdCtrl = async (req, res) => {
  try {
    const { id } = req.params;
    const property = await Property.findById(id).lean();
    if (!property) {
      return res.status(404).json({ message: "Property not found" });
    }
    res.status(200).json(property);
  } catch (error) {
    console.error("Error fetching property by id:", error);
    res.status(500).json({ message: "Error fetching property", error: error.message });
  }
};

/* ================= UPDATE PROPERTY (ADMIN) ================= */
exports.updatePropertyCtrl = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      title,
      slug,
      price,
      category,
      prestation,
      city,
      address,
      surface,
      bedrooms,
      bathrooms,
      pool,
      metaTitle,
      metaDescription,
      description,
      accepted,
      availabilityStatus,
    } = req.body;

    const updatePayload = {};
    if (title !== undefined) updatePayload.title = title;
    if (slug !== undefined && slug.trim()) updatePayload.slug = slugify(slug);
    if (price !== undefined) {
      const parsedPrice = parseNumericField(price);
      if (parsedPrice === undefined) {
        return res.status(400).json({ message: "Invalid price value" });
      }
      updatePayload.price = parsedPrice;
    }
    if (category !== undefined) updatePayload.category = category;
    if (prestation !== undefined) updatePayload.prestation = prestation;
    if (city !== undefined) updatePayload.city = city;
    if (address !== undefined) updatePayload.address = address;
    if (surface !== undefined) updatePayload.surface = parseNumericField(surface);
    if (bedrooms !== undefined) updatePayload.bedrooms = parseNumericField(bedrooms);
    if (bathrooms !== undefined) updatePayload.bathrooms = parseNumericField(bathrooms);
    if (pool !== undefined) {
      updatePayload.pool =
        pool === "no" || pool === false || pool === "false" ? "no" : "yes";
    }
    if (metaTitle !== undefined) updatePayload.metaTitle = metaTitle;
    if (metaDescription !== undefined) updatePayload.metaDescription = metaDescription;
    if (description !== undefined) updatePayload.description = description;
    if (accepted !== undefined) updatePayload.accepted = Boolean(accepted);
    if (availabilityStatus !== undefined) {
      if (!AVAILABILITY_STATUSES.includes(availabilityStatus)) {
        return res.status(400).json({
          message: `Invalid availability status. Allowed: ${AVAILABILITY_STATUSES.join(", ")}`,
        });
      }
      updatePayload.availabilityStatus = availabilityStatus;
    }

    const updatedProperty = await Property.findByIdAndUpdate(
      id,
      updatePayload,
      { new: true, runValidators: true }
    );

    if (!updatedProperty) {
      return res.status(404).json({ message: "Property not found" });
    }

    res.status(200).json({
      message: "Property updated successfully",
      property: updatedProperty,
    });
  } catch (error) {
    console.error("Error updating property:", error);
    res.status(500).json({ message: "Error updating property", error: error.message });
  }
};

/* ================= GET PROPERTIES (ADMIN LIST) ================= */
exports.getPropertiesCtrl = async (req, res) => {
  try {
    const properties = await Property.find()
      .sort({ createdAt: -1 })
      .select(
        "title slug city price category prestation mainImage accepted availabilityStatus"
      )
      .lean();

    res.status(200).json(properties);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

/* ================= SITEMAP ================= */
exports.getPropertySitemapCtrl = async (req, res) => {
  try {
    const properties = await Property.find({ accepted: true })
      .select("slug updatedAt")
      .lean();

    res.status(200).json(properties);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

/* ================= LAST PROPERTIES ================= */
exports.getLastPropertiesCtrl = async (req, res) => {
  try {
    const properties = await Property.find({ accepted: true })
      .select(
        "title slug mainImage city address price surface bedrooms bathrooms category prestation availabilityStatus"
      )
      .sort({ _id: -1 })
      .limit(6)
      .lean();

    res.status(200).json(properties);
  } catch (error) {
    console.error("Error fetching last properties:", error);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

/* ================= REJECT PROPERTY ================= */
exports.rejectPropertyCtrl = async (req, res) => {
  try {
    const { id } = req.body;

    const deletedProperty = await Property.findOneAndDelete({ _id: id });

    if (!deletedProperty) {
      return res.status(404).json({ message: "Property not found" });
    }

    res.status(200).json({
      message: "Property deleted successfully",
      deletedProperty,
    });
  } catch (error) {
    res.status(500).json({ message: "Error deleting property", error: error.message });
  }
};

/* ================= ACCEPT PROPERTY ================= */
exports.acceptPropertyCtrl = async (req, res) => {
  try {
    const { id } = req.body;

    const updatedProperty = await Property.findOneAndUpdate(
      { _id: id },
      { accepted: true },
      { new: true }
    );

    if (!updatedProperty) {
      return res.status(404).json({ message: "Property not found" });
    }

    res.status(200).json({
      message: "Property accepted successfully",
      updatedProperty,
    });
  } catch (error) {
    res.status(500).json({ message: "Error accepting property", error: error.message });
  }
};
