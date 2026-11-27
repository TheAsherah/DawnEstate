import { createSlice } from "@reduxjs/toolkit";

const SUPPORTED_LANGUAGES = ["en", "fr", "ar"];

// Keep SSR and initial client render identical to avoid hydration mismatch.
// ReduxProvider syncs the saved language from localStorage in useEffect.
const languageSlice = createSlice({
  name: "language",
  initialState: {
    language: "en",
  },
  reducers: {
    setLanguage: (state, action) => {
      const newLanguage = action.payload;

      if (SUPPORTED_LANGUAGES.includes(newLanguage)) {
        state.language = newLanguage;

        if (typeof window !== "undefined") {
          localStorage.setItem("dawn-estate-language", newLanguage);
        }
      }
    },
  },
});

export const { setLanguage } = languageSlice.actions;
export default languageSlice.reducer;
