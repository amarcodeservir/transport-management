import { useCallback, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import {
  AlertTriangle,
  CheckCircle2,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  Truck,
  UserRound,
  X,
} from "lucide-react";
import { createAssignment, getAssignments, updateAssignmentStatus } from "../services/api.js/assignmentService.js";
import { approveShipment, getShipments } from "../services/api.js/shipmentService.js";
import { getDrivers, getVehicles } from "../services/api.js/fleetService.js";
import { formatDisplayDate, getExpiryStatus } from "../utils/formatters.js";

const pretty = (value) =>
  String(value || "")
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

const parseMeasure = (val) => {
  const parsed = parseFloat(String(val || "").replace(/[^0-9.]/g, ""));
  return Number.isFinite(parsed) ? parsed : 0;
};

const statusStyle = {
  ASSIGNED: "border-blue-200 bg-blue-50 text-blue-700",
  ACCEPTED: "border-emerald-200 bg-emerald-50 text-emerald-700",
  REJECTED: "border-red-200 bg-red-50 text-red-700",
  RELEASED: "border-slate-200 bg-slate-50 text-slate-600",
};

const COMPLIANCE_CHECKS = [
  ["insurance_expiry", "Insurance"],
  ["fitness_expiry", "Fitness"],
  ["permit_expiry", "Permit"],
];

const getVehicleComplianceIssues = (vehicle) => {
  if (!vehicle) return [];
  const issues = [];
  COMPLIANCE_CHECKS.forEach(([field, label]) => {
    const status = getExpiryStatus(vehicle[field]);
    if (status === "EXPIRED") {
      issues.push({ level: "error", text: `${label} expired (${formatDisplayDate(vehicle[field])})` });
    } else if (status === "EXPIRING_SOON") {
      issues.push({ level: "warn", text: `${label} expires soon (${formatDisplayDate(vehicle[field])})` });
    }
  });
  return issues;
};

const getDriverLicenseIssue = (driver) => {
  if (!driver?.license_expiry) return null;
  const status = getExpiryStatus(driver.license_expiry);
  if (status === "EXPIRED") {
    return { level: "error", text: `License expired (${formatDisplayDate(driver.license_expiry)})` };
  }
  if (status === "EXPIRING_SOON") {
    return { level: "warn", text: `License expires soon (${formatDisplayDate(driver.license_expiry)})` };
  }
  return null;
};

export default function Assignments() {
  const userRole = useMemo(
    () => String(JSON.parse(localStorage.getItem("user") || "null")?.role || "").toLowerCase().replace(/[-\s]+/g, "_"),
    [],
  );
  const isDriver = userRole === "driver";
  const [assignments, setAssignments] = useState([]);
  const [shipments, setShipments] = useState([]);
  const [pendingShipments, setPendingShipments] = useState([]);
  const [allVehicles, setAllVehicles] = useState([]);
  const [allDrivers, setAllDrivers] = useState([]);
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ shipment_id: "", vehicle_id: "", driver_id: "", remarks: "" });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [approvingId, setApprovingId] = useState(null);
  const [decisionId, setDecisionId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    if (isDriver) {
      try {
        const result = await getAssignments(status ? { status } : {});
        setAssignments(result?.data || []);
      } catch (error) {
        setAssignments([]);
        toast.error(error.response?.data?.message || "Unable to load assignments.");
      } finally {
        setLoading(false);
      }
      return;
    }

    const results = await Promise.allSettled([
      getAssignments(status ? { status } : {}),
      getShipments({ status: "UNASSIGNED", limit: 500 }),
      getShipments({ status: "PENDING", limit: 500 }),
      getVehicles(),
      getDrivers(),
    ]);
    const [assignmentResult, shipmentResult, pendingShipmentResult, vehicleResult, driverResult] = results;
    if (assignmentResult.status === "fulfilled") setAssignments(assignmentResult.value?.data || []);
    else {
      setAssignments([]);
      toast.error("Unable to load assignments.");
    }
    setShipments(
      shipmentResult.status === "fulfilled" ? shipmentResult.value?.data || shipmentResult.value?.shipments || [] : [],
    );
    setPendingShipments(
      pendingShipmentResult.status === "fulfilled"
        ? pendingShipmentResult.value?.data || pendingShipmentResult.value?.shipments || []
        : [],
    );
    setAllVehicles(vehicleResult.status === "fulfilled" ? vehicleResult.value?.data || [] : []);
    setAllDrivers(driverResult.status === "fulfilled" ? driverResult.value?.data || [] : []);
    setLoading(false);
  }, [isDriver, status]);

  useEffect(() => {
    load();
  }, [load]);

  const vehicles = useMemo(
    () => allVehicles.filter((item) => ["AVAILABLE", "ACTIVE"].includes(String(item.status).toUpperCase())),
    [allVehicles],
  );
  const drivers = useMemo(
    () => allDrivers.filter((item) => item.user_id && ["AVAILABLE", "ACTIVE"].includes(String(item.status).toUpperCase())),
    [allDrivers],
  );

  const vehicleMap = useMemo(() => {
    const map = new Map();
    allVehicles.forEach((v) => map.set(String(v.id), v));
    return map;
  }, [allVehicles]);

  const driverMap = useMemo(() => {
    const map = new Map();
    allDrivers.forEach((d) => map.set(String(d.id), d));
    return map;
  }, [allDrivers]);

  const selectedShipment = useMemo(
    () => shipments.find((s) => String(s.id) === String(form.shipment_id)) || null,
    [shipments, form.shipment_id],
  );
  const selectedVehicle = useMemo(
    () => vehicles.find((v) => String(v.id) === String(form.vehicle_id)) || null,
    [vehicles, form.vehicle_id],
  );
  const selectedDriver = useMemo(
    () => drivers.find((d) => String(d.id) === String(form.driver_id)) || null,
    [drivers, form.driver_id],
  );

  const modalComplianceAlerts = useMemo(() => {
    const alerts = [];
    if (selectedShipment && selectedVehicle) {
      const shipmentWeight = parseMeasure(selectedShipment.weight);
      const vehicleCapacity = parseMeasure(selectedVehicle.capacity);
      if (shipmentWeight > 0 && vehicleCapacity > 0 && shipmentWeight > vehicleCapacity) {
        alerts.push({
          level: "error",
          text: `Shipment weight (${shipmentWeight} kg) exceeds vehicle payload capacity (${selectedVehicle.capacity}).`,
        });
      }
    }
    if (selectedVehicle) {
      alerts.push(...getVehicleComplianceIssues(selectedVehicle));
    }
    if (selectedDriver) {
      const licIssue = getDriverLicenseIssue(selectedDriver);
      if (licIssue) alerts.push(licIssue);
    }
    return alerts;
  }, [selectedShipment, selectedVehicle, selectedDriver]);

  const hasBlockingComplianceError = modalComplianceAlerts.some((a) => a.level === "error");

  const approveForAssignment = async (shipment) => {
    setApprovingId(shipment.id);
    try {
      await approveShipment(shipment.id);
      setForm((current) => ({ ...current, shipment_id: String(shipment.id) }));
      toast.success(`${shipment.shipment_number} approved. Please select a vehicle and driver.`);
      await load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to approve shipment.");
    } finally {
      setApprovingId(null);
    }
  };

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return assignments;
    return assignments.filter((assignment) =>
      [assignment.Shipment?.shipment_number, assignment.Vehicle?.vehicle_number, assignment.Driver?.name].some((value) =>
        String(value || "").toLowerCase().includes(query),
      ),
    );
  }, [assignments, search]);

  const submit = async (event) => {
    event.preventDefault();
    if (!form.shipment_id || !form.vehicle_id || !form.driver_id) {
      return toast.error("Shipment, vehicle, and driver are required.");
    }
    setSaving(true);
    try {
      await createAssignment(form);
      toast.success("Shipment assigned and trip created automatically.");
      setForm({ shipment_id: "", vehicle_id: "", driver_id: "", remarks: "" });
      setShowCreate(false);
      await load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Assignment failed.");
    } finally {
      setSaving(false);
    }
  };

  const changeAssignment = async (assignment, nextStatus) => {
    setDecisionId(assignment.id);
    try {
      const remarks = isDriver
        ? `${nextStatus === "ACCEPTED" ? "Accepted" : "Rejected"} by driver`
        : "Released by organization admin";
      await updateAssignmentStatus(assignment.id, nextStatus, remarks);
      if (nextStatus === "ACCEPTED") toast.success("Assignment accepted. You can now start the trip.");
      else if (nextStatus === "REJECTED") toast.success("Assignment rejected and fleet resources released.");
      else toast.success("Assignment released; fleet resources are now available.");
      await load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to update assignment.");
    } finally {
      setDecisionId(null);
    }
  };

  const driverCards = [
    ["Awaiting Decision", assignments.filter((item) => item.status === "ASSIGNED").length, "border-blue-200 bg-blue-50 text-blue-900"],
    ["Accepted", assignments.filter((item) => item.status === "ACCEPTED").length, "border-emerald-200 bg-emerald-50 text-emerald-900"],
    ["Assignment History", assignments.length, "border-slate-200 bg-white text-slate-900"],
  ];

  return (
    <div className="min-h-full bg-slate-50 p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-[1600px] space-y-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-orange-500">Step 3 · Assignment</p>
            <h1 className="mt-1 text-2xl font-bold text-slate-900">
              {isDriver ? "My Assignments" : "Fleet Assignment"}
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              {isDriver
                ? "Review new assignments and accept or reject them. Once accepted, start your trip from Live Tracking."
                : "Link approved unassigned shipments with an available vehicle and driver."}
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={load}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 hover:border-orange-200 hover:text-orange-600 cursor-pointer"
            >
              <RefreshCw size={15} /> Refresh
            </button>
            {!isDriver && (
              <button
                type="button"
                onClick={() => setShowCreate(true)}
                className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-600 cursor-pointer"
              >
                <Plus size={16} /> New Assignment
              </button>
            )}
          </div>
        </div>

        {isDriver ? (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {driverCards.map(([name, value, tone]) => (
              <div key={name} className={`rounded-2xl border p-4 ${tone}`}>
                <p className="text-xs font-bold uppercase">{name}</p>
                <p className="mt-1 text-3xl font-bold tabular-nums">{value}</p>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
              <p className="text-xs font-bold uppercase text-emerald-700">Ready Shipments</p>
              <p className="mt-1 text-3xl font-bold text-emerald-900 tabular-nums">{shipments.length}</p>
              <p className="text-xs text-emerald-700">Approved and unassigned</p>
            </div>
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
              <p className="text-xs font-bold uppercase text-amber-700">Pending Approval</p>
              <p className="mt-1 text-3xl font-bold text-amber-900 tabular-nums">{pendingShipments.length}</p>
              <p className="text-xs text-amber-700">Approve before assignment</p>
            </div>
            <div className="rounded-2xl border border-blue-200 bg-blue-50 p-4">
              <p className="text-xs font-bold uppercase text-blue-700">Available Vehicles</p>
              <p className="mt-1 text-3xl font-bold text-blue-900 tabular-nums">{vehicles.length}</p>
            </div>
            <div className="rounded-2xl border border-orange-200 bg-orange-50 p-4">
              <p className="text-xs font-bold uppercase text-orange-700">Available Drivers</p>
              <p className="mt-1 text-3xl font-bold text-orange-900 tabular-nums">{drivers.length}</p>
            </div>
          </div>
        )}

        <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 md:flex-row">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search shipment, vehicle, or driver..."
              className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-orange-400"
            />
          </div>
          <select
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm"
          >
            <option value="">All assignment statuses</option>
            {["ASSIGNED", "ACCEPTED", "REJECTED", "RELEASED"].map((item) => (
              <option key={item} value={item}>
                {pretty(item)}
              </option>
            ))}
          </select>
        </div>

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left">
              <thead className="border-b border-slate-200 bg-slate-50">
                <tr>
                  {["Shipment", "Vehicle & Capacity", "Driver & License", "Assigned At", "Status", "Action"].map((heading) => (
                    <th key={heading} className="px-5 py-3.5 text-xs uppercase tracking-wider text-slate-500">
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan="6" className="py-16 text-center text-sm text-slate-500">
                      Loading assignments...
                    </td>
                  </tr>
                ) : !filtered.length ? (
                  <tr>
                    <td colSpan="6" className="py-16 text-center text-sm text-slate-500">
                      No assignments found.
                    </td>
                  </tr>
                ) : (
                  filtered.map((assignment) => {
                    const vehicleObj =
                      vehicleMap.get(String(assignment.Vehicle?.id || assignment.vehicle_id)) || assignment.Vehicle;
                    const driverObj =
                      driverMap.get(String(assignment.Driver?.id || assignment.driver_id)) || assignment.Driver;
                    const vehicleIssues = getVehicleComplianceIssues(vehicleObj);
                    const driverIssue = getDriverLicenseIssue(driverObj);

                    return (
                      <tr key={assignment.id} className="hover:bg-slate-50">
                        <td className="px-5 py-4">
                          <p className="font-semibold text-slate-800 tabular-nums">
                            {assignment.Shipment?.shipment_number || `#${assignment.shipment_id}`}
                          </p>
                          <p className="text-xs text-slate-500">
                            {assignment.Shipment?.origin || "-"} → {assignment.Shipment?.destination || "-"}
                          </p>
                        </td>
                        <td className="px-5 py-4">
                          <p className="flex items-center gap-1.5 text-sm font-medium text-slate-900">
                            <Truck size={14} className="text-orange-500" />
                            {vehicleObj?.vehicle_number || assignment.vehicle_id}
                          </p>
                          <p className="text-xs text-slate-500 tabular-nums">
                            {vehicleObj?.vehicle_type || "Vehicle"}
                            {vehicleObj?.capacity ? ` · Payload: ${vehicleObj.capacity}` : ""}
                          </p>
                          {vehicleIssues.length > 0 && (
                            <div className="mt-1.5 flex flex-wrap gap-1">
                              {vehicleIssues.map((issue) => (
                                <span
                                  key={issue.text}
                                  className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[11px] font-medium ${
                                    issue.level === "error"
                                      ? "border-red-200 bg-red-50 text-red-700"
                                      : "border-amber-200 bg-amber-50 text-amber-700"
                                  }`}
                                >
                                  <ShieldAlert size={11} />
                                  {issue.text}
                                </span>
                              ))}
                            </div>
                          )}
                        </td>
                        <td className="px-5 py-4">
                          <p className="flex items-center gap-1.5 text-sm font-medium text-slate-900">
                            <UserRound size={14} className="text-blue-500" />
                            {driverObj?.name || assignment.driver_id}
                          </p>
                          <p className="text-xs text-slate-500 tabular-nums">
                            {driverObj?.mobile || "-"}
                            {driverObj?.license_expiry
                              ? ` · Lic exp: ${formatDisplayDate(driverObj.license_expiry)}`
                              : ""}
                          </p>
                          {driverIssue && (
                            <span
                              className={`mt-1.5 inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[11px] font-medium ${
                                driverIssue.level === "error"
                                  ? "border-red-200 bg-red-50 text-red-700"
                                  : "border-amber-200 bg-amber-50 text-amber-700"
                              }`}
                            >
                              <AlertTriangle size={11} />
                              {driverIssue.text}
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-4 text-xs text-slate-500 tabular-nums">
                          {assignment.assigned_at ? new Date(assignment.assigned_at).toLocaleString("en-IN") : "-"}
                        </td>
                        <td className="px-5 py-4">
                          <span
                            className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${
                              statusStyle[assignment.status] || statusStyle.ASSIGNED
                            }`}
                          >
                            Assignment: {pretty(assignment.status)}
                          </span>
                          <p className="mt-2 text-[11px] font-semibold text-slate-500">
                            Shipment: {pretty(assignment.Shipment?.current_status || "PENDING")}
                          </p>
                        </td>
                        <td className="px-5 py-4">
                          {isDriver && assignment.status === "ASSIGNED" ? (
                            <div className="flex gap-2">
                              <button
                                type="button"
                                disabled={decisionId === assignment.id}
                                onClick={() => changeAssignment(assignment, "ACCEPTED")}
                                className="rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 disabled:opacity-50 cursor-pointer"
                              >
                                Accept
                              </button>
                              <button
                                type="button"
                                disabled={decisionId === assignment.id}
                                onClick={() => changeAssignment(assignment, "REJECTED")}
                                className="rounded-lg bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-100 disabled:opacity-50 cursor-pointer"
                              >
                                Reject
                              </button>
                            </div>
                          ) : !isDriver && ["ASSIGNED", "ACCEPTED"].includes(assignment.status) ? (
                            <button
                              type="button"
                              disabled={decisionId === assignment.id}
                              onClick={() => changeAssignment(assignment, "RELEASED")}
                              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50 cursor-pointer"
                            >
                              <RotateCcw size={14} /> Release
                            </button>
                          ) : (
                            <span className="text-xs text-slate-400">
                              {isDriver && assignment.status === "ACCEPTED" ? "Ready for trip" : "No action"}
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {showCreate && !isDriver && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-3 sm:p-5">
          <form
            onSubmit={submit}
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-assignment-title"
            className="ui-modal max-h-[90dvh] w-full max-w-lg space-y-4 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-orange-500">Assign Resources</p>
                <h2 id="create-assignment-title" className="text-xl font-bold text-slate-800">
                  Create Trip Assignment
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                aria-label="Close assignment modal"
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {pendingShipments.length > 0 && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
                <div className="flex gap-2 text-sm text-amber-800">
                  <AlertTriangle size={18} className="shrink-0 mt-0.5" />
                  <span>These shipments are pending approval. Approve one below to assign fleet:</span>
                </div>
                <div className="mt-3 max-h-36 space-y-2 overflow-y-auto">
                  {pendingShipments.map((shipment) => (
                    <div
                      key={shipment.id}
                      className="flex items-center justify-between gap-3 rounded-lg bg-white px-3 py-2 border border-amber-200"
                    >
                      <span className="min-w-0 truncate text-sm font-semibold text-slate-700">
                        {shipment.shipment_number} · {shipment.origin || "-"} → {shipment.destination || "-"}
                      </span>
                      <button
                        type="button"
                        disabled={approvingId === shipment.id}
                        onClick={() => approveForAssignment(shipment)}
                        className="shrink-0 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-600 disabled:opacity-50 cursor-pointer"
                      >
                        {approvingId === shipment.id ? "Approving..." : "Approve & Select"}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {!shipments.length && !pendingShipments.length && (
              <div className="flex gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-700">
                <AlertTriangle size={18} className="shrink-0" />
                <span>Create a shipment first before assigning fleet resources.</span>
              </div>
            )}

            {(!vehicles.length || !drivers.length) && (
              <div className="flex gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-700">
                <AlertTriangle size={18} className="shrink-0" />
                <span>An available vehicle and a driver with a linked login account are required.</span>
              </div>
            )}

            <div>
              <label htmlFor="assign-shipment-select" className="block text-xs font-semibold uppercase tracking-wide text-slate-500 mb-1.5">
                Approved Shipment *
              </label>
              <select
                id="assign-shipment-select"
                required
                value={form.shipment_id}
                onChange={(event) => setForm({ ...form, shipment_id: event.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-3 text-sm bg-white"
              >
                <option value="">Select approved shipment</option>
                {shipments.map((shipment) => (
                  <option key={shipment.id} value={shipment.id}>
                    {shipment.shipment_number} · {shipment.origin || "-"} → {shipment.destination || "-"}
                    {shipment.weight ? ` (${shipment.weight} kg)` : ""}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="assign-vehicle-select" className="block text-xs font-semibold uppercase tracking-wide text-slate-500 mb-1.5">
                Vehicle & Payload Capacity *
              </label>
              <select
                id="assign-vehicle-select"
                required
                value={form.vehicle_id}
                onChange={(event) => setForm({ ...form, vehicle_id: event.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-3 text-sm bg-white"
              >
                <option value="">Select available vehicle</option>
                {vehicles.map((vehicle) => (
                  <option key={vehicle.id} value={vehicle.id}>
                    {vehicle.vehicle_number} · {vehicle.vehicle_type}
                    {vehicle.capacity ? ` · Cap: ${vehicle.capacity}` : ""}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="assign-driver-select" className="block text-xs font-semibold uppercase tracking-wide text-slate-500 mb-1.5">
                Driver & License Expiry *
              </label>
              <select
                id="assign-driver-select"
                required
                value={form.driver_id}
                onChange={(event) => setForm({ ...form, driver_id: event.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-3 text-sm bg-white"
              >
                <option value="">Select available driver</option>
                {drivers.map((driver) => (
                  <option key={driver.id} value={driver.id}>
                    {driver.name} · {driver.mobile}
                    {driver.license_expiry ? ` · Lic exp: ${formatDisplayDate(driver.license_expiry)}` : ""}
                  </option>
                ))}
              </select>
            </div>

            {(selectedVehicle || selectedDriver) && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs space-y-2 tabular-nums">
                {selectedVehicle && (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-slate-700">
                      Vehicle Payload Capacity: {selectedVehicle.capacity || "Not specified"}
                    </span>
                    <span className="text-slate-500">
                      Insurance: {formatDisplayDate(selectedVehicle.insurance_expiry)} · Fitness:{" "}
                      {formatDisplayDate(selectedVehicle.fitness_expiry)} · Permit:{" "}
                      {formatDisplayDate(selectedVehicle.permit_expiry)}
                    </span>
                  </div>
                )}
                {selectedDriver && (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-slate-700">
                      Driver License: {selectedDriver.license_number || "N/A"}
                    </span>
                    <span className="text-slate-500">
                      Expiry: {formatDisplayDate(selectedDriver.license_expiry)}
                    </span>
                  </div>
                )}
                {modalComplianceAlerts.map((alert) => (
                  <div
                    key={alert.text}
                    className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 font-medium ${
                      alert.level === "error"
                        ? "border-red-200 bg-red-50 text-red-700"
                        : "border-amber-200 bg-amber-50 text-amber-800"
                    }`}
                  >
                    <ShieldAlert size={14} className="shrink-0" />
                    <span>{alert.text}</span>
                  </div>
                ))}
              </div>
            )}

            <div>
              <label htmlFor="assign-remarks" className="block text-xs font-semibold uppercase tracking-wide text-slate-500 mb-1.5">
                Remarks
              </label>
              <textarea
                id="assign-remarks"
                value={form.remarks}
                onChange={(event) => setForm({ ...form, remarks: event.target.value })}
                placeholder="Assignment remarks (optional)"
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
              />
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || !shipments.length || !vehicles.length || !drivers.length || hasBlockingComplianceError}
                className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-600 disabled:opacity-50 cursor-pointer"
              >
                {saving ? <RefreshCw size={15} className="animate-spin" /> : <CheckCircle2 size={15} />}
                {saving ? "Assigning..." : "Assign & Create Trip"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
