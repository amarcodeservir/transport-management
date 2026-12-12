import api from "../axiosInstance.js";
export const getMyOrganization = async () => (await api.get("/organizations/me")).data;
export const updateMyOrganization = async (payload) => (await api.put("/organizations/me", payload)).data;
export const getOrganizationBranding = async () => (await api.get("/organizations/branding")).data;
export const uploadMyBrandingAssets = async (payload = {}) => {
  let formData;
  if (typeof FormData !== "undefined" && payload instanceof FormData) {
    formData = payload;
  } else {
    formData = new FormData();
    if (payload?.logoFile) formData.append("logo_file", payload.logoFile);
    if (payload?.faviconFile) formData.append("favicon_file", payload.faviconFile);
  }
  return (await api.post("/organizations/me/branding-assets", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  })).data;
};
