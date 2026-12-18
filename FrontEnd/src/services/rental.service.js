import axiosInstance from "../utils/axiosInstance";

export const submitRentalWizardAPI = async (payload) => {
  const response = await axiosInstance.post("/api/rental-submissions", payload);
  return response;
};

export const getRentalSubmissionsAPI = async (params = {}) => {
  const query = new URLSearchParams();
  if (params.requestType && params.requestType !== "all") {
    query.set("requestType", params.requestType);
  }
  if (params.status && params.status !== "Tous") {
    query.set("status", params.status);
  }
  if (params.search?.trim()) {
    query.set("search", params.search.trim());
  }
  const qs = query.toString() ? `?${query.toString()}` : "";
  const response = await axiosInstance.get(`/api/rental-submissions${qs}`);
  return response;
};

export const updateSubmissionStatusAPI = async (id, data) => {
  const response = await axiosInstance.patch(
    `/api/rental-submissions/${id}/status`,
    data
  );
  return response;
};

export const deleteSubmissionAPI = async (id) => {
  const response = await axiosInstance.delete(`/api/rental-submissions/${id}`);
  return response;
};
