const {
  RentalSubmission,
  REQUEST_TYPES,
  SUBMISSION_STATUSES,
} = require("../models/RentalSubmission");

const parseOptionalNumber = (value) => {
  if (value === undefined || value === null || value === "") return undefined;
  const num = Number(String(value).replace(/[\s,]/g, ""));
  return Number.isFinite(num) ? num : undefined;
};

/**
 * POST /api/rental-submissions — Public submission from multi-step wizard
 * Supports both tracks: "property-listing" (Publier un bien) and "property-management" (Gestion Immobilière)
 */
exports.createRentalSubmissionCtrl = async (req, res) => {
  try {
    const {
      requestType = "property-management",
      accommodationType,
      bedrooms,
      amenities = [],
      // Listing track fields
      transactionType,
      city,
      neighborhood,
      surface,
      bathrooms,
      price,
      propertyTitle,
      description,
      // Management track fields
      availability,
      otherPlatforms,
      serviceType,
      // Contact
      contact,
    } = req.body;

    if (!REQUEST_TYPES.includes(requestType)) {
      return res.status(400).json({ message: "Type de demande invalide." });
    }

    if (
      !accommodationType ||
      !contact?.firstName?.trim() ||
      !contact?.lastName?.trim() ||
      !contact?.email?.trim() ||
      !contact?.phone?.trim()
    ) {
      return res.status(400).json({
        message: "Veuillez remplir tous les champs obligatoires du formulaire.",
      });
    }

    if (requestType === "property-management") {
      if (!bedrooms || !availability || !otherPlatforms || !serviceType) {
        return res.status(400).json({
          message:
            "Veuillez compléter toutes les étapes de la demande de gestion immobilière.",
        });
      }
    } else if (requestType === "property-listing") {
      if (!transactionType) {
        return res.status(400).json({
          message: "Veuillez indiquer le type de transaction souhaité.",
        });
      }
    }

    const payload = {
      requestType,
      accommodationType,
      bedrooms: bedrooms || undefined,
      amenities: Array.isArray(amenities) ? amenities : [],
      contact: {
        firstName: contact.firstName.trim(),
        lastName: contact.lastName.trim(),
        email: contact.email.trim().toLowerCase(),
        countryCode: contact.countryCode || "+212",
        phone: contact.phone.trim(),
      },
      status: "Nouveau",
    };

    if (requestType === "property-listing") {
      payload.transactionType = transactionType;
      payload.city = city?.trim() || "Marrakech";
      payload.neighborhood = neighborhood?.trim() || "";
      payload.surface = parseOptionalNumber(surface);
      payload.bathrooms = parseOptionalNumber(bathrooms);
      payload.price = parseOptionalNumber(price);
      payload.propertyTitle = propertyTitle?.trim() || "";
      payload.description = description?.trim() || "";
    } else {
      payload.availability = availability;
      payload.otherPlatforms = otherPlatforms;
      payload.serviceType = serviceType;
    }

    const submission = await RentalSubmission.create(payload);

    return res.status(201).json({
      message: "Votre demande a été envoyée avec succès.",
      submission,
    });
  } catch (error) {
    console.error("Error creating rental submission:", error);
    return res.status(500).json({
      message: "Erreur lors de l'enregistrement de la demande.",
      error: error.message,
    });
  }
};

/**
 * GET /api/rental-submissions — List all wizard submissions (Admin & Super-Admin)
 * Supports ?requestType=property-listing|property-management & ?status= & ?search=
 */
exports.getRentalSubmissionsCtrl = async (req, res) => {
  try {
    const { requestType, status, search } = req.query;
    const filter = {};

    if (requestType && REQUEST_TYPES.includes(requestType)) {
      filter.requestType = requestType;
    }

    if (status && SUBMISSION_STATUSES.includes(status)) {
      filter.status = status;
    }

    if (search?.trim()) {
      const regex = new RegExp(search.trim(), "i");
      filter.$or = [
        { "contact.firstName": regex },
        { "contact.lastName": regex },
        { "contact.email": regex },
        { "contact.phone": regex },
        { accommodationType: regex },
        { serviceType: regex },
        { transactionType: regex },
        { city: regex },
        { neighborhood: regex },
        { propertyTitle: regex },
      ];
    }

    const submissions = await RentalSubmission.find(filter)
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json(submissions);
  } catch (error) {
    console.error("Error fetching rental submissions:", error);
    return res.status(500).json({
      message: "Erreur lors du chargement des demandes.",
      error: error.message,
    });
  }
};

/**
 * PATCH /api/rental-submissions/:id/status — Update lead status/notes (Admin & Super-Admin)
 */
exports.updateSubmissionStatusCtrl = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, notes } = req.body;

    if (status && !SUBMISSION_STATUSES.includes(status)) {
      return res.status(400).json({
        message: `Statut invalide. Valeurs autorisées: ${SUBMISSION_STATUSES.join(", ")}`,
      });
    }

    const update = {};
    if (status) update.status = status;
    if (notes !== undefined) update.notes = notes;

    const updated = await RentalSubmission.findByIdAndUpdate(id, update, {
      new: true,
      runValidators: true,
    });

    if (!updated) {
      return res.status(404).json({ message: "Demande introuvable." });
    }

    return res.status(200).json({
      message: "Statut mis à jour avec succès.",
      submission: updated,
    });
  } catch (error) {
    console.error("Error updating submission status:", error);
    return res.status(500).json({
      message: "Erreur lors de la mise à jour du statut.",
      error: error.message,
    });
  }
};

/**
 * DELETE /api/rental-submissions/:id — Delete a lead submission (Admin & Super-Admin)
 */
exports.deleteSubmissionCtrl = async (req, res) => {
  try {
    const { id } = req.params;
    const deleted = await RentalSubmission.findByIdAndDelete(id);

    if (!deleted) {
      return res.status(404).json({ message: "Demande introuvable." });
    }

    return res.status(200).json({
      message: "Demande supprimée avec succès.",
      deletedSubmission: deleted,
    });
  } catch (error) {
    console.error("Error deleting submission:", error);
    return res.status(500).json({
      message: "Erreur lors de la suppression.",
      error: error.message,
    });
  }
};
