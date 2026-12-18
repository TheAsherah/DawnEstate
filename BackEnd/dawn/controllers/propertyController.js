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

const parseOptionalPrice = (val) => {
  if (val === undefined || val === null) return { isEmpty: true, value: null };
  const trimmed = String(val).replace(/,/g, "").trim();
  if (trimmed === "" || trimmed === "null" || trimmed === "undefined") {
    return { isEmpty: true, value: null };
  }
  const num = Number(trimmed);
  if (!Number.isFinite(num) || num < 0) {
    return { isEmpty: false, invalid: true, value: null };
  }
  return { isEmpty: false, invalid: false, value: num };
};

const parseCustomRates = (raw) => {
  if (!raw) return [];
  let list = raw;
  if (typeof raw === "string") {
    try {
      list = JSON.parse(raw);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(list)) return [];
  const parsed = [];
  for (const item of list) {
    if (!item?.startDate || !item?.endDate) continue;
    const start = new Date(item.startDate);
    const end = new Date(item.endDate);
    const rate = parseNumericField(item.pricePerNight);
    if (
      Number.isNaN(start.getTime()) ||
      Number.isNaN(end.getTime()) ||
      rate === undefined ||
      rate < 0
    ) {
      continue;
    }
    start.setUTCHours(0, 0, 0, 0);
    end.setUTCHours(0, 0, 0, 0);
    if (end < start) continue;
    parsed.push({
      startDate: start,
      endDate: end,
      pricePerNight: rate,
      label: String(item.label || "").trim(),
    });
  }
  parsed.sort((a, b) => a.startDate - b.startDate);
  return parsed;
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
    pricingMode,
    customRates,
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

    const priceInfo = parseOptionalPrice(price);
    if (priceInfo.invalid) {
      return res.status(400).json({
        message: "Price must be a valid positive number or left empty.",
      });
    }
    if (!title || !city || !files?.mainImage) {
      return res.status(400).json({
        message: "Title, city, and main image are required",
      });
    }

    const parsedRates = parseCustomRates(customRates);
    const resolvedPricingMode = ["fixed", "on_request", "calendar"].includes(
      pricingMode
    )
      ? pricingMode
      : parsedRates.length > 0
      ? "calendar"
      : priceInfo.value == null
      ? "on_request"
      : "fixed";
    const finalPrice =
      resolvedPricingMode === "on_request" ? null : priceInfo.value;

    let finalSlug = slugify(slug || title) || `property-${Date.now()}`;
    const existingSlug = await Property.exists({ slug: finalSlug });
    if (existingSlug) {
      finalSlug = `${finalSlug}-${Date.now().toString(36)}`;
    }

    // Upload main image and gallery images to Cloudinary in parallel
    const mainImagePromise = cloudinaryUploadImage(files.mainImage[0], "properties");
    const galleryPromises = (files.gallery || []).map((img) =>
      cloudinaryUploadImage(img, "properties")
    );

    const [mainImageUpload, ...galleryUploads] = await Promise.all([
      mainImagePromise,
      ...galleryPromises,
    ]);

    const galleryImages = galleryUploads.map((uploaded) => ({
      url: uploaded.secure_url,
      publicId: uploaded.public_id,
    }));

    const newProperty = await PropertyService.createProperty({
      title,
      slug: finalSlug,
      price: finalPrice,
      pricingMode: resolvedPricingMode,
      customRates: parsedRates,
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
    const priceInfo = parseOptionalPrice(price);
    if (priceInfo.invalid) {
      return res.status(400).json({
        message: "Price must be a valid positive number or left empty.",
      });
    }
    const derivedTitle =
      title?.trim() ||
      `${category ? category.charAt(0).toUpperCase() + category.slice(1) : "Property"} in ${address || city || "Marrakech"}`;

    if (!firstName || !lastName || !city) {
      return res.status(400).json({
        message: "First name, last name, and city are required",
      });
    }

    const finalSlug = `${slugify(derivedTitle)}-${Date.now()}`;

    const mainUploadPromise = files?.mainImage?.[0]
      ? cloudinaryUploadImage(files.mainImage[0], "properties")
      : Promise.resolve(null);
    const galleryPromises = (files?.gallery || []).map((img) =>
      cloudinaryUploadImage(img, "properties")
    );

    const [mainImageUpload, ...galleryUploads] = await Promise.all([
      mainUploadPromise,
      ...galleryPromises,
    ]);

    const mainImage = mainImageUpload
      ? {
          url: mainImageUpload.secure_url,
          publicId: mainImageUpload.public_id,
        }
      : { url: "", publicId: null };

    const galleryImages = galleryUploads.map((uploaded) => ({
      url: uploaded.secure_url,
      publicId: uploaded.public_id,
    }));

    const newProperty = await PropertyService.createProperty({
      title: derivedTitle,
      slug: finalSlug,
      price: priceInfo.value,
      pricingMode: priceInfo.value == null ? "on_request" : "fixed",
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

    // Strip private guest names/notes from public response
    if (Array.isArray(property.bookedRanges)) {
      property.bookedRanges = property.bookedRanges.map((r) => ({
        _id: r._id,
        startDate: r.startDate,
        endDate: r.endDate,
        type: r.type || "booked",
      }));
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
      pricingMode,
      customRates,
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
    if (pricingMode !== undefined && ["fixed", "on_request", "calendar"].includes(pricingMode)) {
      updatePayload.pricingMode = pricingMode;
    }
    if (price !== undefined) {
      const priceInfo = parseOptionalPrice(price);
      if (priceInfo.invalid) {
        return res.status(400).json({ message: "Invalid price value" });
      }
      updatePayload.price =
        updatePayload.pricingMode === "on_request" ? null : priceInfo.value;
    } else if (updatePayload.pricingMode === "on_request") {
      updatePayload.price = null;
    }
    if (customRates !== undefined) {
      updatePayload.customRates = parseCustomRates(customRates);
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
        "title slug city price pricingMode customRates category prestation mainImage accepted availabilityStatus"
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
        "title slug mainImage city address price pricingMode customRates surface bedrooms bathrooms category prestation availabilityStatus"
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

/* ================= SHORT-TERM RENTAL AVAILABILITY CALENDAR ================= */
exports.getPropertyAvailabilityCtrl = async (req, res) => {
  try {
    const { id } = req.params;
    const property = await Property.findById(id)
      .select("title price pricingMode prestation category availabilityStatus bookedRanges customRates")
      .lean();

    if (!property) {
      return res.status(404).json({ message: "Property not found" });
    }

    const publicRanges = (property.bookedRanges || []).map((r) => ({
      _id: r._id,
      startDate: r.startDate,
      endDate: r.endDate,
      type: r.type || "booked",
    }));

    return res.status(200).json({
      availabilityStatus: property.availabilityStatus || "available",
      prestation: property.prestation,
      category: property.category,
      basePrice: property.price ?? null,
      pricingMode: property.pricingMode || (property.price == null ? "on_request" : "fixed"),
      bookedRanges: publicRanges,
      customRates: property.customRates || [],
    });
  } catch (error) {
    return res
      .status(500)
      .json({ message: "Error fetching availability", error: error.message });
  }
};

exports.addBookedRangeCtrl = async (req, res) => {
  try {
    const { id } = req.params;
    const { startDate, endDate, type = "booked", guestName = "", notes = "" } =
      req.body;

    if (!startDate || !endDate) {
      return res
        .status(400)
        .json({ message: "Start date and end date are required." });
    }

    const start = new Date(startDate);
    const end = new Date(endDate);

    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
      return res.status(400).json({ message: "Invalid date format." });
    }

    start.setUTCHours(0, 0, 0, 0);
    end.setUTCHours(0, 0, 0, 0);

    if (end < start) {
      return res
        .status(400)
        .json({ message: "End date must be on or after start date." });
    }

    if (!["booked", "blocked"].includes(type)) {
      return res
        .status(400)
        .json({ message: "Type must be 'booked' or 'blocked'." });
    }

    const property = await Property.findById(id);
    if (!property) {
      return res.status(404).json({ message: "Property not found" });
    }

    const hasOverlap = (property.bookedRanges || []).some((existing) => {
      const exStart = new Date(existing.startDate);
      const exEnd = new Date(existing.endDate);
      exStart.setUTCHours(0, 0, 0, 0);
      exEnd.setUTCHours(0, 0, 0, 0);
      return start <= exEnd && end >= exStart;
    });

    if (hasOverlap) {
      return res.status(409).json({
        message: "Selected dates overlap with an existing booked or blocked range.",
      });
    }

    property.bookedRanges.push({
      startDate: start,
      endDate: end,
      type,
      guestName: String(guestName || "").trim(),
      notes: String(notes || "").trim(),
    });

    property.bookedRanges.sort(
      (a, b) => new Date(a.startDate) - new Date(b.startDate)
    );

    await property.save();

    return res.status(201).json({
      message: "Availability range added successfully.",
      bookedRanges: property.bookedRanges,
    });
  } catch (error) {
    console.error("Error adding booked range:", error);
    return res
      .status(500)
      .json({ message: "Error adding booked range", error: error.message });
  }
};

exports.removeBookedRangeCtrl = async (req, res) => {
  try {
    const { id, rangeId } = req.params;
    const property = await Property.findById(id);
    if (!property) {
      return res.status(404).json({ message: "Property not found" });
    }

    const beforeCount = property.bookedRanges.length;
    property.bookedRanges = property.bookedRanges.filter(
      (r) => String(r._id) !== String(rangeId)
    );

    if (property.bookedRanges.length === beforeCount) {
      return res.status(404).json({ message: "Date range not found." });
    }

    await property.save();

    return res.status(200).json({
      message: "Availability range removed successfully.",
      bookedRanges: property.bookedRanges,
    });
  } catch (error) {
    console.error("Error removing booked range:", error);
    return res
      .status(500)
      .json({ message: "Error removing booked range", error: error.message });
  }
};

/* ================= DYNAMIC CALENDAR PRICING (CUSTOM RATES) ================= */
exports.addCustomRateCtrl = async (req, res) => {
  try {
    const { id } = req.params;
    const { startDate, endDate, pricePerNight, label = "" } = req.body;

    if (!startDate || !endDate) {
      return res
        .status(400)
        .json({ message: "Start date and end date are required." });
    }

    const start = new Date(startDate);
    const end = new Date(endDate);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
      return res.status(400).json({ message: "Invalid date format." });
    }
    start.setUTCHours(0, 0, 0, 0);
    end.setUTCHours(0, 0, 0, 0);
    if (end < start) {
      return res
        .status(400)
        .json({ message: "End date must be on or after start date." });
    }

    const rate = parseNumericField(pricePerNight);
    if (rate === undefined || rate < 0) {
      return res
        .status(400)
        .json({ message: "A valid non-negative price per night is required." });
    }

    const property = await Property.findById(id);
    if (!property) {
      return res.status(404).json({ message: "Property not found" });
    }

    property.customRates = property.customRates || [];
    property.customRates.push({
      startDate: start,
      endDate: end,
      pricePerNight: rate,
      label: String(label || "").trim(),
    });
    property.customRates.sort(
      (a, b) => new Date(a.startDate) - new Date(b.startDate)
    );
    if (property.pricingMode !== "calendar") {
      property.pricingMode = "calendar";
    }

    await property.save();

    return res.status(201).json({
      message: "Custom rate added successfully.",
      customRates: property.customRates,
      pricingMode: property.pricingMode,
    });
  } catch (error) {
    console.error("Error adding custom rate:", error);
    return res
      .status(500)
      .json({ message: "Error adding custom rate", error: error.message });
  }
};

exports.removeCustomRateCtrl = async (req, res) => {
  try {
    const { id, rateId } = req.params;
    const property = await Property.findById(id);
    if (!property) {
      return res.status(404).json({ message: "Property not found" });
    }

    const beforeCount = (property.customRates || []).length;
    property.customRates = (property.customRates || []).filter(
      (r) => String(r._id) !== String(rateId)
    );

    if (property.customRates.length === beforeCount) {
      return res.status(404).json({ message: "Custom rate not found." });
    }

    await property.save();

    return res.status(200).json({
      message: "Custom rate removed successfully.",
      customRates: property.customRates,
    });
  } catch (error) {
    console.error("Error removing custom rate:", error);
    return res
      .status(500)
      .json({ message: "Error removing custom rate", error: error.message });
  }
};
