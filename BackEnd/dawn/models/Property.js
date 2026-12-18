const mongoose = require("mongoose");

const AVAILABILITY_STATUSES = [
  "available",
  "reserved",
  "sold",
  "rented",
  "unavailable",
];

// Property schema
const PropertySchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 200,
    },
    slug: {
      type: String,
      required: true,
      trim: true,
      unique: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    price: {
      type: Number,
      required: false,
      default: null,
    },
    pricingMode: {
      type: String,
      enum: ["fixed", "on_request", "calendar"],
      default: "fixed",
    },
    category: {
      type: String,
      required: true,
      enum: ["villa", "house", "apartment", "studio", "land", "daily-renting"],
      default: "villa",
    },
    prestation: {
      type: String,
      required: true,
      enum: ["sale", "rent"],
      default: "sale",
    },
    city: {
      type: String,
      required: true,
      trim: true,
      default: "Marrakech",
    },
    address: {
      type: String,
      required: false,
      trim: true,
    },
    surface: {
      type: Number,
      required: false,
    },
    bedrooms: {
      type: Number,
      required: false,
    },
    bathrooms: {
      type: Number,
      required: false,
    },
    pool: {
      type: String,
      enum: ["yes", "no"],
      default: "yes",
    },
    metaTitle: {
      type: String,
      required: false,
      trim: true,
    },
    metaDescription: {
      type: String,
      required: false,
      trim: true,
    },
    ownerFirstName: {
      type: String,
      required: false,
      trim: true,
    },
    ownerLastName: {
      type: String,
      required: false,
      trim: true,
    },
    user: {
      type: mongoose.Types.ObjectId,
      required: false,
      ref: "User",
    },
    mainImage: {
      type: Object,
      default: { url: "", publicId: null },
    },
    gallery: {
      type: [Object],
      default: [],
    },
    accepted: {
      type: Boolean,
      default: false,
    },
    availabilityStatus: {
      type: String,
      enum: AVAILABILITY_STATUSES,
      default: "available",
    },
    bookedRanges: {
      type: [
        {
          startDate: { type: Date, required: true },
          endDate: { type: Date, required: true },
          type: {
            type: String,
            enum: ["booked", "blocked"],
            default: "booked",
          },
          guestName: { type: String, trim: true, default: "" },
          notes: { type: String, trim: true, default: "" },
        },
      ],
      default: [],
    },
    customRates: {
      type: [
        {
          startDate: { type: Date, required: true },
          endDate: { type: Date, required: true },
          pricePerNight: { type: Number, required: true, min: 0 },
          label: { type: String, trim: true, default: "" },
        },
      ],
      default: [],
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Property model
const Property = mongoose.model("Property", PropertySchema);

module.exports = {
  Property,
  AVAILABILITY_STATUSES,
};