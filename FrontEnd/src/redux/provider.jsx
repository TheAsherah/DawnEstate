"use client";

import { useEffect } from "react";
import { Provider } from "react-redux";
import store from "./store";
import { setLanguage } from "./slices/languageSlice";
import { hydrateAuth } from "./slices/adminSlice";

export const ReduxProvider = ({ children }) => {
  useEffect(() => {
    const savedLanguage = localStorage.getItem("dawn-estate-language");
    if (savedLanguage) {
      store.dispatch(setLanguage(savedLanguage));
    }
    store.dispatch(hydrateAuth());
  }, []);

  return <Provider store={store}>{children}</Provider>;
};
