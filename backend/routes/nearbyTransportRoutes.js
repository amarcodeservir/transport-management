import express from "express";
import {
  getNearbyTransporters,
  createTransportBooking,
  getTransportBookings,
  updateTransportBookingStatus,
} from "../controllers/nearbyTransportController.js";
import { authorizeRoles, verifyToken } from "../middlelware/authMiddleware.js";

const router = express.Router();
router.get("/nearby", getNearbyTransporters);
router.get("/bookings", verifyToken, authorizeRoles("super_admin", "organization_admin", "customer"), getTransportBookings);
router.post("/bookings", verifyToken, authorizeRoles("customer"), createTransportBooking);
router.patch("/bookings/:id/status", verifyToken, authorizeRoles("super_admin", "organization_admin", "customer"), updateTransportBookingStatus);
export default router;
