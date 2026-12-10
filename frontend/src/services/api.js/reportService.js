import api from "../axiosInstance.js";
export const getReportSummary = async (params) => (await api.get("/reports/summary", { params })).data;
export const exportReportCsv = async (params) => (await api.get("/reports/export", { params, responseType: "blob" })).data;