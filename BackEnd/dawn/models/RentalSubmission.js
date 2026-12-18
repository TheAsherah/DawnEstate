const mongoose = require("mongoose");

const REQUEST_TYPES = ["property-listing", "property-management"];
const TRANSACTION_TYPES = ["Vente", "Location longue durée", "Location saisonnière"];
const ACCOMMODATION_TYPES = [
  "Studio",
  "Appartement",
  "Villa",
  "Riad",
  "Maison",
  "Terrain",
  "Autre",
];
const BEDROOM_OPTIONS = ["1", "2", "3", "4", "5", "Plus que 5", "Non applicable"];
const AVAILABILITY_OPTIONS = [
  "Quelques semaines",
  "Quelques mois",
  "Presque toute l'année",
];
const AMENITY_OPTIONS = [
  "Piscine",
  "Jacuzzi",
  "Jardin",
  "Parking",
  "Climatisation",
  "Ascenseur",
  "Sécurité 24/7",
  "Terrasse / Rooftop",
  "Meublé",
  "Autres",
];
const YES_NO_OPTIONS = ["Oui", "Non"];
const SERVICE_TYPES = ["Intégrale", "Partielle"];
const SUBMISSION_STATUSES = [
  "Nouveau",
  "En cours de traitement",
  "Contacté",
  "Clôturé",
];

const RentalSubmissionSchema = new mongoose.Schema(
  {
    requestType: {
      type: String,
      enum: REQUEST_TYPES,
      required: true,
      default: "property-management",
    },

    // Shared property info
    accommodationType: {
      type: String,
      enum: ACCOMMODATION_TYPES,
      required: true,
    },
    bedrooms: {
      type: String,
      enum: BEDROOM_OPTIONS,
      required: false,
    },
    amenities: {
      type: [String],
      enum: AMENITY_OPTIONS,
      default: [],
    },

    // Track A: Property Listing ("Publier un bien")
    transactionType: {
      type: String,
      enum: TRANSACTION_TYPES,
      required: false,
    },
    city: {
      type: String,
      default: "Marrakech",
      trim: true,
    },
    neighborhood: {
      type: String,
      default: "",
      trim: true,
    },
    surface: {
      type: Number,
      required: false,
    },
    bathrooms: {
      type: Number,
      required: false,
    },
    price: {
      type: Number,
      required: false,
    },
    propertyTitle: {
      type: String,
      default: "",
      trim: true,
    },
    description: {
      type: String,
      default: "",
      trim: true,
    },

    // Track B: Property Management ("Gestion Immobilière")
    availability: {
      type: String,
      enum: AVAILABILITY_OPTIONS,
      required: false,
    },
    otherPlatforms: {
      type: String,
      enum: YES_NO_OPTIONS,
      required: false,
    },
    serviceType: {
      type: String,
      enum: SERVICE_TYPES,
      required: false,
    },

    // Contact details
    contact: {
      firstName: {
        type: String,
        required: true,
        trim: true,
      },
      lastName: {
        type: String,
        required: true,
        trim: true,
      },
      email: {
        type: String,
        required: true,
        trim: true,
        lowercase: true,
      },
      countryCode: {
        type: String,
        default: "+212",
        trim: true,
      },
      phone: {
        type: String,
        required: true,
        trim: true,
      },
    },
    status: {
      type: String,
      enum: SUBMISSION_STATUSES,
      default: "Nouveau",
    },
    notes: {
      type: String,
      default: "",
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

const RentalSubmission = mongoose.model(
  "RentalSubmission",
  RentalSubmissionSchema
);

module.exports = {
  RentalSubmission,
  REQUEST_TYPES,
  TRANSACTION_TYPES,
  ACCOMMODATION_TYPES,
  BEDROOM_OPTIONS,
  AVAILABILITY_OPTIONS,
  AMENITY_OPTIONS,
  YES_NO_OPTIONS,
  SERVICE_TYPES,
  SUBMISSION_STATUSES,
};
