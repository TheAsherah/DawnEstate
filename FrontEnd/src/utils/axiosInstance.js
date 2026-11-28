import axios from "axios";
import { checkTokenExpiry } from "../utils/checkTokenExpiry";
import { API_BASE_URL } from "../utils/apiConfig";
import { logout } from "../redux/slices/adminSlice";
import store from "../redux/store";

const axiosInstance = axios.create({
  baseURL: API_BASE_URL,
});

axiosInstance.interceptors.request.use(
  (config) => {
    if (typeof window !== "undefined") {
      const token = localStorage.getItem("accessToken");

      if (token) {
        if (!checkTokenExpiry(token)) {
          config.headers.Authorization = `Bearer ${token}`;
        } else {
          store.dispatch(logout());
        }
      }
    }

    return config;
  },
  (error) => {
    console.error("Error intercepting request:", error);
    return Promise.reject(error);
  }
);

export default axiosInstance;
