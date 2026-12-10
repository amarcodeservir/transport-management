/**
 * Parse a numeric measure (e.g., weight or vehicle capacity strings like "10.5 MT" or "5000 kg").
 * @param {string|number|null|undefined} val
 * @returns {number}
 */
export const parseNumericMeasure = (val) => {
  const parsed = parseFloat(String(val || "").replace(/[^0-9.]/g, ""));
  return Number.isFinite(parsed) ? parsed : 0;
};

/**
 * Validate capacity, driver license expiry, and vehicle compliance expiry before assignment.
 * Returns an error message string if invalid, or null if valid.
 * @param {object} shipment
 * @param {object} vehicle
 * @param {object} driver
 * @returns {string|null}
 */
export const validateAssignmentCompliance = (shipment, vehicle, driver) => {
  const shipmentWeight = parseNumericMeasure(shipment?.weight);
  const vehicleCapacity = parseNumericMeasure(vehicle?.capacity);
  if (shipmentWeight > 0 && vehicleCapacity > 0 && shipmentWeight > vehicleCapacity) {
    return `Shipment weight (${shipmentWeight}) exceeds vehicle capacity (${vehicleCapacity})`;
  }

  const now = new Date();
  if (driver?.license_expiry && new Date(driver.license_expiry) < now) {
    return "Selected driver's license has expired";
  }

  if (vehicle?.insurance_expiry && new Date(vehicle.insurance_expiry) < now) {
    return "Selected vehicle's insurance has expired";
  }
  if (vehicle?.fitness_expiry && new Date(vehicle.fitness_expiry) < now) {
    return "Selected vehicle's fitness certificate has expired";
  }
  if (vehicle?.permit_expiry && new Date(vehicle.permit_expiry) < now) {
    return "Selected vehicle's permit has expired";
  }

  return null;
};
