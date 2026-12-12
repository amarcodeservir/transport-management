import mongoose from "mongoose";
import Shipment from "../model/Shipment.js";
import ShipmentParty from "../model/ShipmentParty.js";
import ShipmentPackage from "../model/ShipmentPackage.js";
import ShipmentItem from "../model/ShipmentItem.js";
import ShipmentCharge from "../model/ShipmentCharge.js";
import ShipmentTracking from "../model/ShipmentTracking.js";
import ShipmentAssignment from "../model/ShipmentAssignment.js";
import Vehicle from "../model/Vehicle.js";
import Driver from "../model/Driver.js";
import User from "../model/User.js";
import { checkSubscriptionLimit } from "../utils/subscriptionLimits.js";
import { validateAssignmentCompliance } from "../utils/assignmentValidation.js";

const toChargeAmount = (value) => Math.max(0, Number(value) || 0);
const roundCurrency = (value) => Math.round((value + Number.EPSILON) * 100) / 100;
const calculateChargeTotal = (charge = {}) => roundCurrency(Math.max(
  0,
  toChargeAmount(charge.freight_charge)
    + toChargeAmount(charge.loading_charge)
    + toChargeAmount(charge.unloading_charge)
    + toChargeAmount(charge.fuel_surcharge)
    + toChargeAmount(charge.insurance_charge)
    + toChargeAmount(charge.other_charge)
    + toChargeAmount(charge.tax_amount)
    - toChargeAmount(charge.discount_amount)
));

const hasChargeAmount = (charge = {}) => [
  "freight_charge", "loading_charge", "unloading_charge", "fuel_surcharge",
  "insurance_charge", "other_charge", "discount_amount", "tax_amount"
].some((field) => toChargeAmount(charge[field]) > 0);

const upsertShipmentParty = async (shipmentId, partyType, data) => {
  if (!data || typeof data !== "object") return;
  let party = await ShipmentParty.findOne({
    shipment_id: shipmentId,
    party_type: { $in: [partyType, partyType.toUpperCase()] },
  });
  if (!party) {
    party = new ShipmentParty({ shipment_id: shipmentId, party_type: partyType });
  } else {
    party.party_type = partyType;
  }

  const fields = [
    "name", "company_name", "gstin", "mobile", "phone",
    "email", "address", "city", "state", "pincode"
  ];
  for (const field of fields) {
    if (data[field] !== undefined) {
      party[field] = data[field] || null;
    }
  }
  await party.save();
};

const upsertShipmentCharge = async (shipmentId, chargesInput) => {
  const chargeRows = Array.isArray(chargesInput)
    ? chargesInput
    : (chargesInput ? [chargesInput] : []);
  const chargeObj = chargeRows[0];
  if (!chargeObj || typeof chargeObj !== "object") return;

  let charge = await ShipmentCharge.findOne({ shipment_id: shipmentId });
  if (!charge) {
    charge = new ShipmentCharge({ shipment_id: shipmentId });
  }

  const chargeFields = [
    "freight_charge", "loading_charge", "unloading_charge", "fuel_surcharge",
    "insurance_charge", "other_charge", "tax_amount", "discount_amount"
  ];
  for (const field of chargeFields) {
    if (chargeObj[field] !== undefined) {
      charge[field] = toChargeAmount(chargeObj[field]);
    }
  }
  await charge.save();
};

/*
|--------------------------------------------------------------------------
| CREATE SHIPMENT
|--------------------------------------------------------------------------
| Shipment + Sender + Receiver + Packages + Items + Charges + Tracking
*/
export const createShipment = async (req, res) => {
  try {
    const body = req.body || {};
    const {
      shipment_number,
      tracking_number,
      lr_number,
      customer_id: requestedCustomerId,
      organization_id: requestedOrganizationId,
      ref_number,
      indent_number,
      booking_date,
      shipment_date,
      pickup_date,
      weight,
      shipment_type,
      service_type,
      mode,
      payment_mode,
      origin,
      destination,
      expected_delivery_date,
      remarks,
      vehicle_id,
      driver_id,
      sender,
      receiver,
      packages = [],
      items = [],
      charges = []
    } = body;

    const tenantOrganizationId = req.user?.role === "super_admin"
      ? requestedOrganizationId || null
      : req.user?.organization_id || null;
    const isCustomerBooking = req.user?.role === "customer";
    const customer_id = isCustomerBooking ? req.user.id : requestedCustomerId;

    if (!tenantOrganizationId) {
      return res.status(400).json({ success: false, message: "An active organization is required to create a shipment" });
    }

    const shipmentLimit = await checkSubscriptionLimit(tenantOrganizationId, "monthly_shipments");
    if (!shipmentLimit.allowed) {
      return res.status(shipmentLimit.statusCode).json({ success: false, message: shipmentLimit.message });
    }

    if (!customer_id) {
      return res.status(400).json({ success: false, message: "customer_id is required" });
    }

    if (!booking_date) {
      return res.status(400).json({ success: false, message: "booking_date is required" });
    }

    const hasRequiredPartyDetails = (party) => Boolean(
      party?.name && (party?.mobile || party?.phone) && party?.address
    );
    if (isCustomerBooking && (!origin || !destination)) {
      return res.status(400).json({ success: false, message: "Origin and destination are required" });
    }
    if (isCustomerBooking && (!hasRequiredPartyDetails(sender) || !hasRequiredPartyDetails(receiver))) {
      return res.status(400).json({ success: false, message: "Consignor and consignee name, phone and address are required" });
    }

    const requestedChargeRows = Array.isArray(charges) ? charges : (charges ? [charges] : []);
    if (isCustomerBooking && requestedChargeRows.some((charge) => charge && hasChargeAmount(charge))) {
      return res.status(403).json({ success: false, message: "Shipment charges can be added only by the organization admin" });
    }

    const customer = await User.findOne({
      _id: customer_id,
      role: "customer",
      organization_id: tenantOrganizationId,
      status: { $regex: /^active$/i }
    });
    if (!customer) {
      return res.status(404).json({ success: false, message: "Active customer not found in this organization" });
    }

    const normalizedShipmentNumber = shipment_number || ref_number || `SHP-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const normalizedTrackingNumber = tracking_number || normalizedShipmentNumber;

    const hasVehicle = vehicle_id !== undefined && vehicle_id !== null && vehicle_id !== "";
    const hasDriver = driver_id !== undefined && driver_id !== null && driver_id !== "";

    if (isCustomerBooking && (hasVehicle || hasDriver)) {
      return res.status(403).json({ success: false, message: "Customers cannot assign vehicles or drivers" });
    }
    if (hasVehicle || hasDriver) {
      return res.status(409).json({ success: false, message: "Create the shipment first, approve it, then assign fleet from the Assignments step" });
    }

    const existingShipment = await Shipment.findOne({ shipment_number: normalizedShipmentNumber });
    if (existingShipment) {
      return res.status(409).json({ success: false, message: "Shipment number already exists" });
    }

    const shipment = await Shipment.create({
      shipment_number: normalizedShipmentNumber,
      tracking_number: normalizedTrackingNumber,
      lr_number: lr_number || null,
      customer_id,
      organization_id: tenantOrganizationId,
      ref_number: ref_number || null,
      indent_number: indent_number || null,
      booking_date,
      shipment_date: shipment_date || null,
      weight: weight || 0,
      pickup_date: pickup_date || null,
      shipment_type: shipment_type || "Domestic",
      service_type: service_type || "Standard",
      mode: mode || "ROAD",
      payment_mode: payment_mode || "PREPAID",
      origin: origin || null,
      destination: destination || null,
      expected_delivery_date: expected_delivery_date || null,
      current_status: "PENDING",
      remarks: remarks || null,
      vehicle_id: null,
      driver_id: null,
    });

    const shipmentId = shipment._id;

    // Save Sender & Receiver
    if (sender) {
      await ShipmentParty.create({
        shipment_id: shipmentId,
        party_type: "sender",
        name: sender.name || null,
        company_name: sender.company_name || null,
        gstin: sender.gstin || null,
        mobile: sender.mobile || null,
        phone: sender.phone || null,
        email: sender.email || null,
        address: sender.address || null,
        city: sender.city || null,
        state: sender.state || null,
        pincode: sender.pincode || null,
      });
    }

    if (receiver) {
      await ShipmentParty.create({
        shipment_id: shipmentId,
        party_type: "receiver",
        name: receiver.name || null,
        company_name: receiver.company_name || null,
        gstin: receiver.gstin || null,
        mobile: receiver.mobile || null,
        phone: receiver.phone || null,
        email: receiver.email || null,
        address: receiver.address || null,
        city: receiver.city || null,
        state: receiver.state || null,
        pincode: receiver.pincode || null,
      });
    }

    // Packages
    if (Array.isArray(packages) && packages.length > 0) {
      await Promise.all(packages.map((pkg) => ShipmentPackage.create({
        shipment_id: shipmentId,
        package_type: pkg.package_type || null,
        quantity: pkg.quantity || 1,
        weight: pkg.weight || 0,
        length: pkg.length || 0,
        width: pkg.width || 0,
        height: pkg.height || 0,
      })));
    }

    // Items
    if (Array.isArray(items) && items.length > 0) {
      await Promise.all(items.map((item) => ShipmentItem.create({
        shipment_id: shipmentId,
        item_name: item.item_name || null,
        quantity: item.quantity || 1,
        declared_value: item.declared_value || 0,
        weight: item.weight || 0,
      })));
    }

    // Charges
    const chargeObj = requestedChargeRows[0] || {};
    await ShipmentCharge.create({
      shipment_id: shipmentId,
      freight_charge: toChargeAmount(chargeObj.freight_charge),
      loading_charge: toChargeAmount(chargeObj.loading_charge),
      unloading_charge: toChargeAmount(chargeObj.unloading_charge),
      fuel_surcharge: toChargeAmount(chargeObj.fuel_surcharge),
      insurance_charge: toChargeAmount(chargeObj.insurance_charge),
      other_charge: toChargeAmount(chargeObj.other_charge),
      tax_amount: toChargeAmount(chargeObj.tax_amount),
      discount_amount: toChargeAmount(chargeObj.discount_amount),
    });

    // Tracking initial log
    await ShipmentTracking.create({
      shipment_id: shipmentId,
      status: "PENDING",
      remarks: "Shipment created",
    });

    res.status(201).json({
      success: true,
      message: "Shipment created successfully",
      shipment_id: shipment.id,
      shipment_number: normalizedShipmentNumber,
      tracking_number: normalizedTrackingNumber,
    });
  } catch (error) {
    console.error("Create Shipment Error:", error);
    res.status(500).json({ success: false, message: "Failed to create shipment", error: error.message });
  }
};

/*
|--------------------------------------------------------------------------
| GET ALL SHIPMENTS
|--------------------------------------------------------------------------
*/
export const getAllShipments = async (req, res) => {
  try {
    const filter = {};
    if (req.user?.role === "customer") {
      filter.customer_id = req.user.id;
    } else if (req.user?.role !== "super_admin") {
      filter.organization_id = req.user?.organization_id;
    }

    const conditions = [];
    const requestedStatus = req.query.status ? String(req.query.status).trim().toUpperCase() : "";
    const assignmentScope = req.query.assignment_scope ? String(req.query.assignment_scope).trim().toLowerCase() : "";

    if (assignmentScope === "active") {
      const assignmentFilter = { status: { $in: ["ASSIGNED", "ACCEPTED"] } };
      if (req.user?.role !== "super_admin" && req.user?.role !== "customer") {
        assignmentFilter.organization_id = req.user?.organization_id;
      }
      const activeAssignments = await ShipmentAssignment.find(assignmentFilter).select("shipment_id");
      const activeShipmentIds = activeAssignments.map((a) => a.shipment_id);

      if (requestedStatus === "ASSIGNED") {
        conditions.push({
          $or: [
            { current_status: "ASSIGNED" },
            { _id: { $in: activeShipmentIds } },
          ],
        });
      } else {
        conditions.push({ _id: { $in: activeShipmentIds } });
        if (requestedStatus) {
          conditions.push({ current_status: requestedStatus });
        }
      }
    } else if (requestedStatus) {
      conditions.push({ current_status: requestedStatus });
    }

    if (req.query.search && String(req.query.search).trim()) {
      const escaped = String(req.query.search).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = new RegExp(escaped, "i");
      conditions.push({
        $or: [
          { shipment_number: regex },
          { tracking_number: regex },
          { lr_number: regex },
          { ref_number: regex },
          { origin: regex },
          { destination: regex },
        ],
      });
    }

    if (conditions.length > 0) {
      filter.$and = conditions;
    }

    const hasPagination = req.query.page !== undefined || req.query.limit !== undefined;
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = hasPagination ? Math.min(500, Math.max(1, parseInt(req.query.limit, 10) || 20)) : 0;

    let shipmentsQuery = Shipment.find(filter)
      .populate("customer_id", "name company_name email phone")
      .populate("vehicle_id", "vehicle_number vehicle_type")
      .populate("driver_id", "name mobile phone license_number")
      .sort({ created_at: -1 });

    if (limit > 0) {
      shipmentsQuery = shipmentsQuery.skip((page - 1) * limit).limit(limit);
    }

    const [shipments, total] = await Promise.all([
      shipmentsQuery,
      hasPagination ? Shipment.countDocuments(filter) : Promise.resolve(0),
    ]);

    const shipmentIds = shipments.map((s) => s._id);
    const [parties, chargeRows, activeAssignments] = shipmentIds.length
      ? await Promise.all([
          ShipmentParty.find({ shipment_id: { $in: shipmentIds } }),
          ShipmentCharge.find({ shipment_id: { $in: shipmentIds } }),
          ShipmentAssignment.find({
            shipment_id: { $in: shipmentIds },
            status: { $in: ["ASSIGNED", "ACCEPTED"] },
          }).sort({ assigned_at: -1 }),
        ])
      : [[], [], []];

    const senderMap = new Map();
    const receiverMap = new Map();
    for (const party of parties) {
      const key = String(party.shipment_id);
      const type = String(party.party_type || "").toLowerCase();
      if (type === "sender" && !senderMap.has(key)) senderMap.set(key, party);
      if (type === "receiver" && !receiverMap.has(key)) receiverMap.set(key, party);
    }

    const chargeMap = new Map();
    for (const charge of chargeRows) {
      const key = String(charge.shipment_id);
      if (!chargeMap.has(key)) chargeMap.set(key, charge);
    }

    const assignmentMap = new Map();
    for (const assignment of activeAssignments) {
      const key = String(assignment.shipment_id);
      if (!assignmentMap.has(key)) assignmentMap.set(key, assignment);
    }

    const data = shipments.map((s) => {
      const doc = s.toJSON();
      const key = String(s._id);
      const sender = senderMap.get(key) || null;
      const receiver = receiverMap.get(key) || null;
      const charges = chargeMap.get(key) || null;
      const activeAssignment = assignmentMap.get(key) || null;
      const totalCharges = charges ? calculateChargeTotal(charges) : 0;

      return {
        ...doc,
        Customer: s.customer_id,
        Vehicle: s.vehicle_id,
        Driver: s.driver_id,
        vehicle_number: s.vehicle_id?.vehicle_number || null,
        vehicle_type: s.vehicle_id?.vehicle_type || null,
        driver_name: s.driver_id?.name || null,
        driver_mobile: s.driver_id?.mobile || s.driver_id?.phone || null,
        driver_license_number: s.driver_id?.license_number || null,
        sender_name: sender?.name || null,
        sender_mobile: sender?.mobile || sender?.phone || null,
        sender_city: sender?.city || null,
        receiver_name: receiver?.name || null,
        receiver_mobile: receiver?.mobile || receiver?.phone || null,
        receiver_city: receiver?.city || null,
        total_charges: totalCharges,
        total_amount: totalCharges,
        active_assignment_status: activeAssignment?.status || null,
      };
    });

    const response = { success: true, data };
    if (hasPagination) {
      response.pagination = {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      };
    }

    res.json(response);
  } catch (error) {
    console.error("Get All Shipments Error:", error);
    res.status(500).json({ success: false, message: "Failed to fetch shipments", error: error.message });
  }
};

/*
|--------------------------------------------------------------------------
| GET SHIPMENT DETAILS BY ID
|--------------------------------------------------------------------------
*/
export const getShipmentById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid shipment ID" });
    }
    const filter = { _id: id };

    if (req.user?.role === "customer") {
      filter.customer_id = req.user.id;
    } else if (req.user?.role !== "super_admin") {
      filter.organization_id = req.user?.organization_id;
    }

    const shipment = await Shipment.findOne(filter)
      .populate("customer_id", "name company_name email phone")
      .populate("vehicle_id", "vehicle_number vehicle_type")
      .populate("driver_id", "name mobile phone license_number");

    if (!shipment) {
      return res.status(404).json({ success: false, message: "Shipment not found" });
    }

    const [parties, packages, items, charge, trackingHistory] = await Promise.all([
      ShipmentParty.find({ shipment_id: shipment._id }),
      ShipmentPackage.find({ shipment_id: shipment._id }),
      ShipmentItem.find({ shipment_id: shipment._id }),
      ShipmentCharge.findOne({ shipment_id: shipment._id }),
      ShipmentTracking.find({ shipment_id: shipment._id }).sort({ tracking_date: -1 }),
    ]);

    const sender = parties.find((p) => String(p.party_type).toLowerCase() === "sender") || null;
    const receiver = parties.find((p) => String(p.party_type).toLowerCase() === "receiver") || null;

    res.json({
      success: true,
      data: {
        ...shipment.toJSON(),
        Customer: shipment.customer_id,
        Vehicle: shipment.vehicle_id,
        Driver: shipment.driver_id,
        sender,
        receiver,
        packages,
        items,
        charges: charge ? [charge] : [],
        trackingHistory,
      },
    });
  } catch (error) {
    console.error("Get Shipment By Id Error:", error);
    res.status(500).json({ success: false, message: "Failed to fetch shipment details", error: error.message });
  }
};

/*
|--------------------------------------------------------------------------
| UPDATE SHIPMENT
|--------------------------------------------------------------------------
*/
export const updateShipment = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid shipment ID" });
    }
    const filter = { _id: id };
    if (req.user?.role !== "super_admin") {
      filter.organization_id = req.user?.organization_id;
    }

    const shipment = await Shipment.findOne(filter);
    if (!shipment) {
      return res.status(404).json({ success: false, message: "Shipment not found" });
    }

    if (req.body.shipment_number !== undefined) {
      const nextShipmentNumber = String(req.body.shipment_number || "").trim();
      if (nextShipmentNumber && nextShipmentNumber !== shipment.shipment_number) {
        const existingShipment = await Shipment.findOne({
          shipment_number: nextShipmentNumber,
          _id: { $ne: shipment._id },
        });
        if (existingShipment) {
          return res.status(409).json({ success: false, message: "Shipment number already exists" });
        }
        shipment.shipment_number = nextShipmentNumber;
      }
    }

    if (req.body.booking_date) {
      shipment.booking_date = req.body.booking_date;
    }
    if (req.body.weight !== undefined) {
      shipment.weight = Number(req.body.weight) || 0;
    }

    const nullableDateFields = ["shipment_date", "pickup_date", "expected_delivery_date"];
    for (const key of nullableDateFields) {
      if (req.body[key] !== undefined) {
        shipment[key] = req.body[key] || null;
      }
    }

    const allowedFields = [
      "origin", "destination", "shipment_type", "service_type",
      "mode", "payment_mode", "remarks", "lr_number",
      "ref_number", "indent_number"
    ];
    for (const key of allowedFields) {
      if (req.body[key] !== undefined) {
        shipment[key] = req.body[key] === "" ? null : req.body[key];
      }
    }

    await shipment.save();

    await Promise.all([
      req.body.sender ? upsertShipmentParty(shipment._id, "sender", req.body.sender) : Promise.resolve(),
      req.body.receiver ? upsertShipmentParty(shipment._id, "receiver", req.body.receiver) : Promise.resolve(),
      req.body.charges !== undefined ? upsertShipmentCharge(shipment._id, req.body.charges) : Promise.resolve(),
    ]);

    res.json({ success: true, message: "Shipment updated successfully", data: shipment });
  } catch (error) {
    console.error("Update Shipment Error:", error);
    res.status(500).json({ success: false, message: "Failed to update shipment", error: error.message });
  }
};

/*
|--------------------------------------------------------------------------
| APPROVE SHIPMENT (PENDING -> UNASSIGNED)
|--------------------------------------------------------------------------
*/
export const approveShipment = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid shipment ID" });
    }
    const filter = { _id: id };
    if (req.user?.role !== "super_admin") {
      filter.organization_id = req.user?.organization_id;
    }

    const shipment = await Shipment.findOne(filter);
    if (!shipment) {
      return res.status(404).json({ success: false, message: "Shipment not found" });
    }

    if (shipment.current_status !== "PENDING") {
      return res.status(409).json({ success: false, message: "Only pending shipments can be approved" });
    }

    shipment.current_status = "UNASSIGNED";
    await shipment.save();

    await ShipmentTracking.create({
      shipment_id: shipment._id,
      status: "UNASSIGNED",
      remarks: "Shipment approved by admin, ready for assignment",
    });

    res.json({ success: true, message: "Shipment approved successfully", data: shipment });
  } catch (error) {
    console.error("Approve Shipment Error:", error);
    res.status(500).json({ success: false, message: "Failed to approve shipment", error: error.message });
  }
};

/*
|--------------------------------------------------------------------------
| ASSIGN SHIPMENT (UNASSIGNED -> ASSIGNED)
|--------------------------------------------------------------------------
*/
export const assignShipment = async (req, res) => {
  try {
    const { id } = req.params;
    const { vehicle_id, driver_id, remarks } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid shipment ID" });
    }
    if (!vehicle_id || !driver_id) {
      return res.status(400).json({ success: false, message: "vehicle_id and driver_id are required" });
    }
    if (!mongoose.Types.ObjectId.isValid(vehicle_id) || !mongoose.Types.ObjectId.isValid(driver_id)) {
      return res.status(400).json({ success: false, message: "Invalid vehicle_id or driver_id" });
    }

    const filter = { _id: id };
    const orgFilter = {};
    if (req.user?.role !== "super_admin") {
      filter.organization_id = req.user?.organization_id;
      orgFilter.organization_id = req.user?.organization_id;
    }

    const [shipment, vehicle, driver] = await Promise.all([
      Shipment.findOne(filter),
      Vehicle.findOne({ _id: vehicle_id, ...orgFilter }),
      Driver.findOne({ _id: driver_id, ...orgFilter }),
    ]);
    if (!shipment || !vehicle || !driver) {
      return res.status(404).json({ success: false, message: "Shipment, vehicle, or driver not found" });
    }

    const complianceError = validateAssignmentCompliance(shipment, vehicle, driver);
    if (complianceError) {
      return res.status(400).json({ success: false, message: complianceError });
    }

    shipment.vehicle_id = vehicle_id;
    shipment.driver_id = driver_id;
    shipment.current_status = "ASSIGNED";
    await shipment.save();

    await Vehicle.updateOne({ _id: vehicle_id }, { status: "ASSIGNED" });
    await Driver.updateOne({ _id: driver_id }, { status: "ASSIGNED" });

    await ShipmentTracking.create({
      shipment_id: shipment._id,
      status: "ASSIGNED",
      remarks: remarks || "Shipment assigned to vehicle and driver",
    });

    res.json({ success: true, message: "Shipment assigned successfully", data: shipment });
  } catch (error) {
    console.error("Assign Shipment Error:", error);
    res.status(500).json({ success: false, message: "Failed to assign shipment", error: error.message });
  }
};

/*
|--------------------------------------------------------------------------
| UPDATE SHIPMENT STATUS
|--------------------------------------------------------------------------
*/
export const updateShipmentStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, remarks } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid shipment ID" });
    }
    if (!status || !String(status).trim()) {
      return res.status(400).json({ success: false, message: "Status is required" });
    }

    const filter = { _id: id };
    if (req.user?.role !== "super_admin") {
      filter.organization_id = req.user?.organization_id;
    }

    const shipment = await Shipment.findOne(filter);
    if (!shipment) {
      return res.status(404).json({ success: false, message: "Shipment not found" });
    }

    const newStatus = String(status).trim().toUpperCase();
    shipment.current_status = newStatus;
    await shipment.save();

    await ShipmentTracking.create({
      shipment_id: shipment._id,
      status: newStatus,
      remarks: remarks || `Status updated to ${newStatus}`,
    });

    res.json({ success: true, message: "Shipment status updated successfully", data: shipment });
  } catch (error) {
    console.error("Update Shipment Status Error:", error);
    res.status(500).json({ success: false, message: "Failed to update shipment status", error: error.message });
  }
};

/*
|--------------------------------------------------------------------------
| DELETE SHIPMENT
|--------------------------------------------------------------------------
*/
export const deleteShipment = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid shipment ID" });
    }
    const filter = { _id: id };
    if (req.user?.role !== "super_admin") {
      filter.organization_id = req.user?.organization_id;
    }

    const shipment = await Shipment.findOne(filter);
    if (!shipment) {
      return res.status(404).json({ success: false, message: "Shipment not found" });
    }

    await Promise.all([
      ShipmentParty.deleteMany({ shipment_id: id }),
      ShipmentPackage.deleteMany({ shipment_id: id }),
      ShipmentItem.deleteMany({ shipment_id: id }),
      ShipmentCharge.deleteMany({ shipment_id: id }),
      ShipmentTracking.deleteMany({ shipment_id: id }),
      Shipment.deleteOne({ _id: id }),
    ]);

    res.json({ success: true, message: "Shipment deleted successfully" });
  } catch (error) {
    console.error("Delete Shipment Error:", error);
    res.status(500).json({ success: false, message: "Failed to delete shipment", error: error.message });
  }
};
