import api from "../axiosInstance.js";

export const getVehicles = async () => {
  const response = await api.get("/fleet/vehicles");
  return response.data;
};

export const createVehicle = async (vehicleData) => {
  const response = await api.post("/fleet/vehicles", vehicleData);
  return response.data;
};

export const updateVehicle = async (id, data) => {
  const response = await api.put(`/fleet/vehicles/${id}`, data);
  return response.data;
};

export const deleteVehicle = async (id) => {
  const response = await api.delete(`/fleet/vehicles/${id}`);
  return response.data;
};

export const getDrivers = async () => {
  const response = await api.get("/fleet/drivers");
  return response.data;
};

export const createDriver = async (driverData) => {
  const response = await api.post("/fleet/drivers", driverData);
  return response.data;
};

export const updateDriver = async (id, data) => {
  const response = await api.put(`/fleet/drivers/${id}`, data);
  return response.data;
};

export const deleteDriver = async (id) => {
  const response = await api.delete(`/fleet/drivers/${id}`);
  return response.data;
};

export const linkDriverLogin = async (driverId, loginData) => {
  const response = await api.post(`/fleet/drivers/${driverId}/link-login`, loginData);
  return response.data;
};

export const resetDriverPassword = async (driverId, password) => {
  const response = await api.post(`/fleet/drivers/${driverId}/reset-password`, { password });
  return response.data;
};

export const getTrips = async (params = {}) => {
  const response = await api.get("/fleet/trips", { params });
  return response.data;
};

export const createTrip = async (tripData) => {
  const response = await api.post("/fleet/trips", tripData);
  return response.data;
};

export const updateTrip = async (id, data) => {
  const response = await api.put(`/fleet/trips/${id}`, data);
  return response.data;
};

export const deleteTrip = async (id) => {
  const response = await api.delete(`/fleet/trips/${id}`);
  return response.data;
};

export const getFuelLogs = async () => {
  const response = await api.get("/fleet/fuel-logs");
  return response.data;
};

export const createFuelLog = async (fuelLog) => {
  const response = await api.post("/fleet/fuel-logs", fuelLog);
  return response.data;
};

export const updateFuelLog = async (id, fuelLog) => {
  const response = await api.put(`/fleet/fuel-logs/${id}`, fuelLog);
  return response.data;
};

export const deleteFuelLog = async (id) => {
  const response = await api.delete(`/fleet/fuel-logs/${id}`);
  return response.data;
};

export const getMaintenanceRecords = async () => {
  const response = await api.get("/fleet/maintenance");
  return response.data;
};

export const createMaintenanceRecord = async (record) => {
  const response = await api.post("/fleet/maintenance", record);
  return response.data;
};

export const updateMaintenanceRecord = async (id, record) => {
  const response = await api.put(`/fleet/maintenance/${id}`, record);
  return response.data;
};

export const deleteMaintenanceRecord = async (id) => {
  const response = await api.delete(`/fleet/maintenance/${id}`);
  return response.data;
};

export const getVehicleDocuments = async () => {
  const response = await api.get("/fleet/vehicle-documents");
  return response.data;
};

export const createVehicleDocument = async (documentData) => {
  const response = await api.post("/fleet/vehicle-documents", documentData);
  return response.data;
};

export const updateVehicleDocument = async (id, documentData) => {
  const response = await api.put(`/fleet/vehicle-documents/${id}`, documentData);
  return response.data;
};

export const deleteVehicleDocument = async (id) => {
  const response = await api.delete(`/fleet/vehicle-documents/${id}`);
  return response.data;
};

export const deleteDocument = deleteVehicleDocument;

export const assignShipment = async (shipmentId, data) => {
  const response = await api.post(`/shipments/${shipmentId}/assign`, data);
  return response.data;
};
