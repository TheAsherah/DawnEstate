import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  requestType: null, // "property-listing" | "property-management"
  step: 0, // 0 = Welcome & Track selection
  submitted: false,
  formData: {
    // Shared
    accommodationType: "",
    bedrooms: "",
    amenities: [],

    // Track A: Publier un bien ("property-listing")
    transactionType: "",
    city: "Marrakech",
    neighborhood: "",
    surface: "",
    bathrooms: "",
    price: "",
    propertyTitle: "",
    description: "",

    // Track B: Gestion Immobilière ("property-management")
    availability: "",
    otherPlatforms: "",
    serviceType: "",

    // Contact
    contact: {
      firstName: "",
      lastName: "",
      email: "",
      countryCode: "+212",
      phone: "",
    },
  },
};

const getMaxStep = (requestType) =>
  requestType === "property-listing" ? 6 : 7;

const rentalWizardSlice = createSlice({
  name: "rentalWizard",
  initialState,
  reducers: {
    selectRequestType: (state, action) => {
      const nextType = action.payload;
      if (state.requestType !== nextType) {
        state.requestType = nextType;
        state.formData.accommodationType = "";
        state.formData.bedrooms = "";
        state.formData.amenities = [];
      }
      state.step = 1;
    },
    setStep: (state, action) => {
      const max = getMaxStep(state.requestType);
      state.step = Math.max(0, Math.min(max, action.payload));
    },
    nextStep: (state) => {
      const max = getMaxStep(state.requestType);
      if (state.step < max) state.step += 1;
    },
    prevStep: (state) => {
      if (state.step > 0) state.step -= 1;
    },
    setWizardField: (state, action) => {
      const { field, value } = action.payload;
      state.formData[field] = value;
    },
    toggleAmenity: (state, action) => {
      const item = action.payload;
      const exists = state.formData.amenities.includes(item);
      if (exists) {
        state.formData.amenities = state.formData.amenities.filter(
          (a) => a !== item
        );
      } else {
        state.formData.amenities.push(item);
      }
    },
    setContactField: (state, action) => {
      const { field, value } = action.payload;
      state.formData.contact[field] = value;
    },
    setWizardSubmitted: (state, action) => {
      state.submitted = Boolean(action.payload);
    },
    resetWizard: () => initialState,
  },
});

export const {
  selectRequestType,
  setStep,
  nextStep,
  prevStep,
  setWizardField,
  toggleAmenity,
  setContactField,
  setWizardSubmitted,
  resetWizard,
} = rentalWizardSlice.actions;

export default rentalWizardSlice.reducer;
