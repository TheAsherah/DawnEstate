import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  loggedIn: false,
  accessToken: null,
  adminId: null,
  role: null,
  username: null,
  staff: null,
  hydrated: false,
};

export const adminSlice = createSlice({
  name: "user",
  initialState,
  reducers: {
    hydrateAuth: (state) => {
      if (typeof window !== "undefined") {
        const token = localStorage.getItem("accessToken");
        state.loggedIn = Boolean(token);
        state.accessToken = token;
        state.adminId = localStorage.getItem("adminId");
        state.role = localStorage.getItem("adminRole") || "admin";
        state.username = localStorage.getItem("adminUsername");
        state.staff = localStorage.getItem("staff");
      }
      state.hydrated = true;
    },
    login: (state, action) => {
      const payload = action.payload;
      const token = typeof payload === "string" ? payload : payload?.token;
      const role =
        typeof payload === "object" && payload?.role ? payload.role : state.role || "admin";
      const username =
        typeof payload === "object" && payload?.username
          ? payload.username
          : state.username;

      state.loggedIn = true;
      state.accessToken = token;
      state.role = role;
      state.username = username;
      state.hydrated = true;

      if (typeof window !== "undefined") {
        const expirationTime = Date.now() + 24 * 60 * 60 * 1000;
        localStorage.setItem("accessTokenExpiration", String(expirationTime));
        localStorage.setItem("accessToken", token);
        localStorage.setItem("adminRole", role);
        if (username) localStorage.setItem("adminUsername", username);
      }
    },
    logout: (state) => {
      state.loggedIn = false;
      state.accessToken = null;
      state.adminId = null;
      state.role = null;
      state.username = null;
      state.staff = null;
      if (typeof window !== "undefined") {
        localStorage.removeItem("accessToken");
        localStorage.removeItem("accessTokenExpiration");
        localStorage.removeItem("adminId");
        localStorage.removeItem("adminRole");
        localStorage.removeItem("adminUsername");
        localStorage.removeItem("staff");
      }
    },
    setAdminId: (state, action) => {
      state.adminId = action.payload;
      if (typeof window !== "undefined") {
        localStorage.setItem("adminId", action.payload);
      }
    },
    setStaff: (state, action) => {
      state.staff = action.payload;
      if (typeof window !== "undefined") {
        localStorage.setItem("staff", action.payload);
      }
    },
  },
});

export const { hydrateAuth, login, logout, setAdminId, setStaff } =
  adminSlice.actions;

export default adminSlice.reducer;
