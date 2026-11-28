import axiosInstance from "../utils/axiosInstance";

export const getAdminsAPI = async () => {
  const response = await axiosInstance.get("/api/admins");
  return response;
};

export const createAdminAPI = async (data) => {
  const response = await axiosInstance.post("/api/admins", data);
  return response;
};

export const updateAdminAPI = async (id, data) => {
  const response = await axiosInstance.put(`/api/admins/${id}`, data);
  return response;
};

export const toggleSuspendAdminAPI = async (id) => {
  const response = await axiosInstance.patch(`/api/admins/${id}/suspend`);
  return response;
};

export const deleteAdminAPI = async (id) => {
  const response = await axiosInstance.delete(`/api/admins/${id}`);
  return response;
};
