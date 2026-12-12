/* eslint-disable react/prop-types */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import toast from "react-hot-toast";
import { ChevronDown, ChevronRight, RefreshCw, X } from "lucide-react";
import { approveShipment, getShipments } from "../services/api.js/shipmentService.js";
import { createAssignment } from "../services/api.js/assignmentService.js";
import { getAllCustomers } from "../services/api.js/customerService.js";
import { assignShipment, getDrivers, getVehicles } from "../services/api.js/fleetService.js";
import { formatDisplayDate } from "../utils/formatters.js";

const STATUS_STYLES = {
  Booked: "bg-orange-50 text-orange-700 border-orange-200",
  "In Transit": "bg-amber-50 text-amber-700 border-amber-200",
  Delivered: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Cancelled: "bg-red-50 text-red-700 border-red-200",
  "Out For Delivery": "bg-purple-50 text-purple-700 border-purple-200",
  "Picked Up": "bg-orange-50 text-orange-700 border-orange-200",
  BOOKED: "bg-orange-50 text-orange-700 border-orange-200",
  PENDING: "bg-amber-50 text-amber-700 border-amber-200",
  UNASSIGNED: "bg-slate-100 text-slate-700 border-slate-200",
  ASSIGNED: "bg-blue-50 text-blue-700 border-blue-200",
  IN_TRANSIT: "bg-amber-50 text-amber-700 border-amber-200",
  OUT_FOR_DELIVERY: "bg-purple-50 text-purple-700 border-purple-200",
  DELIVERED: "bg-emerald-50 text-emerald-700 border-emerald-200",
  POD_UPLOADED: "bg-teal-50 text-teal-700 border-teal-200",
  COMPLETED: "bg-emerald-50 text-emerald-700 border-emerald-200",
  CANCELLED: "bg-red-50 text-red-700 border-red-200",
};

const labelStatus = (value = "") =>
  String(value || "Unknown")
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

const isHexId = (val) => /^[a-f\d]{24}$/i.test(String(val || "").trim());

const fmtDate = (val) => formatDisplayDate(val);

function DetailRow({ label, value }) {
  return (
    <div className="flex flex-col">
      <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">{label}</span>
      <span className="text-sm text-slate-900 mt-0.5 break-all tabular-nums">{value ?? "—"}</span>
    </div>
  );
}

function Section({ title, children }) {
  return (
    <div className="mb-4 last:mb-0">
      <div className="flex items-center gap-2 mb-3">
        <span className="text-xs font-bold uppercase tracking-widest text-[#ef8b1c]">{title}</span>
        <div className="flex-1 h-px bg-orange-200/80" />
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-6 gap-y-4">
        {children}
      </div>
    </div>
  );
}

function ExpandedRow({ s, customerName }) {
  const organizationName =
    (typeof s.organization_id === "object"
      ? s.organization_id?.name || s.organization_id?.company_name
      : !isHexId(s.organization_id)
        ? s.organization_id
        : null) ||
    s.organization_name ||
    s.Organization?.name ||
    null;
  const createdByName =
    (typeof s.created_by === "object"
      ? s.created_by?.name || s.created_by?.email
      : !isHexId(s.created_by)
        ? s.created_by
        : null) ||
    s.created_by_name ||
    null;
  const customerCompany = s.customer_id?.company_name || s.Customer?.company_name || null;
  const customerContact = s.customer_id?.phone || s.customer_id?.email || s.Customer?.phone || s.Customer?.email || null;

  return (
    <tr>
      <td colSpan={10} className="px-0 pb-2">
        <div className="mx-4 mb-2 rounded-2xl border border-orange-200 bg-orange-50/40 p-5 text-slate-800">
          <Section title="Shipment Details">
            <DetailRow label="Shipment Number" value={s.shipment_number} />
            <DetailRow label="Tracking Number" value={s.tracking_number} />
            <DetailRow label="LR Number" value={s.lr_number} />
            <DetailRow label="Order ID" value={s.order_id} />
            <DetailRow label="Ref Number" value={s.ref_number} />
            <DetailRow label="Indent Number" value={s.indent_number} />
            <DetailRow label="Indent Date" value={formatDisplayDate(s.indent_date)} />
            <DetailRow label="Booking Date" value={fmtDate(s.booking_date)} />
            <DetailRow label="Shipment Date" value={fmtDate(s.shipment_date)} />
            <DetailRow label="Shipment Type" value={s.shipment_type} />
            <DetailRow label="Service Type" value={s.service_type} />
            <DetailRow label="Mode" value={s.mode} />
            <DetailRow label="Payment Mode" value={s.payment_mode} />
            <DetailRow label="Current Status" value={s.current_status ? labelStatus(s.current_status) : "—"} />
            <DetailRow label="Current Location" value={s.current_location} />
            <DetailRow label="Remarks" value={s.remarks} />
          </Section>

          <Section title="Route">
            <DetailRow label="Origin" value={s.origin} />
            <DetailRow label="Destination" value={s.destination} />
          </Section>

          <Section title="Customer & Metadata">
            <DetailRow label="Customer" value={customerName} />
            {customerCompany && <DetailRow label="Company" value={customerCompany} />}
            {customerContact && <DetailRow label="Customer Contact" value={customerContact} />}
            {organizationName && <DetailRow label="Organization" value={organizationName} />}
            {createdByName && <DetailRow label="Created By" value={createdByName} />}
            <DetailRow label="Created Date" value={formatDisplayDate(s.created_at)} />
          </Section>
        </div>
      </td>
    </tr>
  );
}

function AssignModal({ shipment, vehicles, drivers, onClose, onAssigned }) {
  const [vehicleId, setVehicleId] = useState("");
  const [driverId, setDriverId] = useState("");
  const [saving, setSaving] = useState(false);
  const approvedRef = useRef(false);

  useEffect(() => {
    approvedRef.current = String(shipment.current_status || "").toUpperCase() === "UNASSIGNED";
  }, [shipment.id, shipment.current_status]);

  const handleClose = useCallback(() => {
    if (saving) return;
    if (approvedRef.current && String(shipment.current_status || "").toUpperCase() === "PENDING") {
      onAssigned();
    }
    onClose();
  }, [onAssigned, onClose, saving, shipment.current_status]);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (event) => {
      if (event.key === "Escape") handleClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [handleClose]);

  const availableVehicles = useMemo(
    () => vehicles.filter((v) => !v.status || ["AVAILABLE", "ACTIVE"].includes(String(v.status).toUpperCase())),
    [vehicles],
  );
  const availableDrivers = useMemo(
    () => drivers.filter((d) => (!d.status || ["AVAILABLE", "ACTIVE"].includes(String(d.status).toUpperCase())) && d.user_id),
    [drivers],
  );

  const handleAssign = async (e) => {
    e.preventDefault();
    if (!vehicleId || !driverId) {
      toast.error("Please select both a vehicle and a driver.");
      return;
    }
    setSaving(true);
    try {
      const normalizedStatus = String(shipment.current_status || "").toUpperCase();
      if (normalizedStatus === "PENDING" && !approvedRef.current) {
        await approveShipment(shipment.id);
        approvedRef.current = true;
      }
      if (normalizedStatus === "PENDING" || normalizedStatus === "UNASSIGNED" || approvedRef.current) {
        await createAssignment({ shipment_id: shipment.id, vehicle_id: vehicleId, driver_id: driverId });
      } else {
        await assignShipment(shipment.id, { vehicle_id: vehicleId, driver_id: driverId });
      }
      toast.success(`Shipment ${shipment.shipment_number} assigned and trip created.`);
      onAssigned();
      onClose();
    } catch (error) {
      toast.error(error.response?.data?.message || "Assignment failed.");
    } finally {
      setSaving(false);
    }
  };

  const vehicleOptions = availableVehicles.length ? availableVehicles : vehicles;
  const driverOptions = availableDrivers.length ? availableDrivers : drivers;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-3 sm:p-5"
      onClick={(event) => {
        if (event.target === event.currentTarget) handleClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="assign-shipment-title"
        className="ui-modal max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-2xl border border-slate-200 bg-white"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-orange-50/40">
          <div>
            <h2 id="assign-shipment-title" className="text-lg font-bold text-slate-900">
              Assign Shipment
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              {shipment.shipment_number} · {shipment.origin || "Origin"} → {shipment.destination || "Destination"}
            </p>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={handleClose}
            aria-label="Close assign modal"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition cursor-pointer disabled:opacity-50"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleAssign} className="p-6 space-y-4">
          <div>
            <label htmlFor="assign-vehicle" className="block text-sm font-semibold text-slate-700 mb-1.5">
              Select Vehicle *
            </label>
            <select
              id="assign-vehicle"
              value={vehicleId}
              onChange={(e) => setVehicleId(e.target.value)}
              required
              className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 outline-none bg-white"
            >
              <option value="">— Select Vehicle —</option>
              {vehicleOptions.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.vehicle_number} ({v.vehicle_type}){v.capacity ? ` · Cap: ${v.capacity}` : ""}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="assign-driver" className="block text-sm font-semibold text-slate-700 mb-1.5">
              Select Driver *
            </label>
            <select
              id="assign-driver"
              value={driverId}
              onChange={(e) => setDriverId(e.target.value)}
              required
              className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 outline-none bg-white"
            >
              <option value="">— Select Driver —</option>
              {driverOptions.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} · {d.mobile}
                </option>
              ))}
            </select>
          </div>

          <div className="rounded-xl bg-blue-50 border border-blue-200 px-4 py-3 text-xs text-blue-800">
            Once assigned, the shipment status updates to <strong>ASSIGNED</strong> and a{" "}
            <strong>trip is created automatically</strong>.
          </div>

          <div className="flex justify-end gap-3 pt-1">
            <button
              type="button"
              disabled={saving}
              onClick={handleClose}
              className="px-5 py-2.5 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100 transition cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 rounded-xl text-sm font-bold text-white bg-[#ef8b1c] hover:bg-[#f66402] transition disabled:opacity-60 cursor-pointer"
            >
              {saving ? "Assigning..." : "Assign Shipment"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function AllShipments() {
  const [shipments, setShipments] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [expandedId, setExpandedId] = useState(null);

  const [assignModalShipment, setAssignModalShipment] = useState(null);
  const [vehicles, setVehicles] = useState([]);
  const [drivers, setDrivers] = useState([]);

  const loadShipments = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getShipments({ limit: 200 });
      if (res && Array.isArray(res.shipments)) {
        setShipments(res.shipments);
      } else if (Array.isArray(res)) {
        setShipments(res);
      } else if (res && Array.isArray(res.data)) {
        setShipments(res.data);
      } else {
        setShipments([]);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to load shipments.");
      setShipments([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadShipments();
    Promise.allSettled([getVehicles(), getDrivers(), getAllCustomers({ limit: 200 })]).then(
      ([vRes, dRes, cRes]) => {
        if (vRes.status === "fulfilled") setVehicles(vRes.value?.data || []);
        if (dRes.status === "fulfilled") setDrivers(dRes.value?.data || []);
        if (cRes.status === "fulfilled") setCustomers(cRes.value?.data || []);
      },
    );
  }, [loadShipments]);

  const customerMap = useMemo(() => {
    const map = new Map();
    customers.forEach((c) => {
      if (c?.id) map.set(String(c.id), c.name || c.company_name || c.customer_code);
    });
    return map;
  }, [customers]);

  const resolveCustomerLabel = useCallback(
    (s) => {
      if (s.customer_id && typeof s.customer_id === "object") {
        return s.customer_id.name || s.customer_id.company_name || "—";
      }
      if (typeof s.customer_id === "string") {
        return customerMap.get(s.customer_id) || (isHexId(s.customer_id) ? "—" : s.customer_id);
      }
      return s.Customer?.name || s.Customer?.company_name || "—";
    },
    [customerMap],
  );

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return shipments.filter((s) => {
      const custLabel = resolveCustomerLabel(s);
      const matchesSearch =
        !q ||
        (s.shipment_number || "").toLowerCase().includes(q) ||
        (s.lr_number || "").toLowerCase().includes(q) ||
        (s.tracking_number || "").toLowerCase().includes(q) ||
        (s.origin || "").toLowerCase().includes(q) ||
        (s.destination || "").toLowerCase().includes(q) ||
        (s.sender_name || "").toLowerCase().includes(q) ||
        (s.receiver_name || "").toLowerCase().includes(q) ||
        String(custLabel).toLowerCase().includes(q);
      const matchesStatus =
        !statusFilter || (s.current_status || "").toLowerCase() === statusFilter.toLowerCase();
      return matchesSearch && matchesStatus;
    });
  }, [shipments, search, statusFilter, resolveCustomerLabel]);

  const allStatuses = useMemo(
    () => [...new Set(shipments.map((s) => s.current_status).filter(Boolean))],
    [shipments],
  );

  const canAssign = (status) =>
    !status || ["BOOKED", "PENDING", "UNASSIGNED"].includes(String(status).toUpperCase());

  return (
    <div className="min-h-screen bg-slate-50 p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-[1600px] space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">All Shipments</h1>
            <p className="text-sm text-slate-500 mt-0.5 tabular-nums">
              {filtered.length} of {shipments.length} shipments — use the expand toggle to view full details
            </p>
          </div>
          <button
            type="button"
            onClick={loadShipments}
            className="self-start sm:self-auto inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:border-orange-200 hover:text-orange-600 transition cursor-pointer"
          >
            <RefreshCw size={15} /> Refresh
          </button>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            placeholder="Search by AWB, LR, tracking, sender, receiver, origin, destination…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="flex-1 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder-slate-400 outline-none focus:border-[#ef8b1c] focus:ring-2 focus:ring-orange-500/20"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none focus:border-[#ef8b1c] focus:ring-2 focus:ring-orange-500/20"
          >
            <option value="">All Statuses</option>
            {allStatuses.map((st) => (
              <option key={st} value={st}>
                {labelStatus(st)}
              </option>
            ))}
          </select>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-3.5 w-10"><span className="sr-only">Expand</span></th>
                  <th className="px-4 py-3.5 whitespace-nowrap">AWB / LR</th>
                  <th className="px-4 py-3.5 whitespace-nowrap">Customer</th>
                  <th className="px-4 py-3.5 whitespace-nowrap">Sender</th>
                  <th className="px-4 py-3.5 whitespace-nowrap">Receiver</th>
                  <th className="px-4 py-3.5 whitespace-nowrap">Route</th>
                  <th className="px-4 py-3.5 whitespace-nowrap">Mode / Type</th>
                  <th className="px-4 py-3.5 whitespace-nowrap">Status</th>
                  <th className="px-4 py-3.5 whitespace-nowrap">Booking Date</th>
                  <th className="px-4 py-3.5 whitespace-nowrap">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={10} className="py-20 text-center text-slate-400 text-sm">
                      <div className="flex flex-col items-center gap-2">
                        <div className="w-8 h-8 border-2 border-[#ef8b1c] border-t-transparent rounded-full animate-spin" />
                        Loading shipments…
                      </div>
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="py-20 text-center text-slate-400 text-sm">
                      No shipments found.
                    </td>
                  </tr>
                ) : (
                  filtered.flatMap((s) => {
                    const isExpanded = expandedId === s.id;
                    const customerLabel = resolveCustomerLabel(s);
                    return [
                      <tr
                        key={s.id}
                        className={`hover:bg-orange-50/40 transition-colors ${isExpanded ? "bg-orange-50/50" : ""}`}
                      >
                        <td className="px-4 py-4">
                          <button
                            type="button"
                            aria-expanded={isExpanded}
                            aria-label={`${isExpanded ? "Collapse" : "Expand"} details for shipment ${s.shipment_number || s.id}`}
                            onClick={() => setExpandedId(isExpanded ? null : s.id)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-orange-100/70 hover:text-orange-600 cursor-pointer"
                          >
                            {isExpanded ? <ChevronDown size={17} /> : <ChevronRight size={17} />}
                          </button>
                        </td>
                        <td className="px-4 py-4">
                          <div className="font-semibold text-slate-900 text-sm tabular-nums">
                            {s.shipment_number || "—"}
                          </div>
                          {s.lr_number && (
                            <div className="text-xs text-slate-500 mt-0.5 tabular-nums">LR: {s.lr_number}</div>
                          )}
                          {s.tracking_number && s.tracking_number !== s.shipment_number && (
                            <div className="text-xs text-slate-500 tabular-nums">TRK: {s.tracking_number}</div>
                          )}
                        </td>
                        <td className="px-4 py-4 text-sm text-slate-700">
                          {customerLabel}
                        </td>
                        <td className="px-4 py-4">
                          <div className="text-sm font-medium text-slate-900">{s.sender_name || "—"}</div>
                          {s.sender_city && <div className="text-xs text-slate-400">{s.sender_city}</div>}
                          {s.sender_mobile && <div className="text-xs text-slate-400 tabular-nums">{s.sender_mobile}</div>}
                        </td>
                        <td className="px-4 py-4">
                          <div className="text-sm font-medium text-slate-900">{s.receiver_name || "—"}</div>
                          {s.receiver_city && <div className="text-xs text-slate-400">{s.receiver_city}</div>}
                          {s.receiver_mobile && <div className="text-xs text-slate-400 tabular-nums">{s.receiver_mobile}</div>}
                        </td>
                        <td className="px-4 py-4 text-sm text-slate-600 whitespace-nowrap">
                          <span className="font-medium text-slate-900">{s.origin || "—"}</span>
                          <span className="mx-1.5 text-[#ef8b1c]">→</span>
                          <span className="font-medium text-slate-900">{s.destination || "—"}</span>
                        </td>
                        <td className="px-4 py-4">
                          <div className="text-sm text-slate-700">{s.mode || "—"}</div>
                          <div className="text-xs text-slate-400">{s.service_type || s.shipment_type || "—"}</div>
                        </td>
                        <td className="px-4 py-4">
                          <span
                            className={`inline-flex items-center whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold border ${
                              STATUS_STYLES[s.current_status] || "bg-slate-100 text-slate-600 border-slate-200"
                            }`}
                          >
                            {s.current_status ? labelStatus(s.current_status) : "Unknown"}
                          </span>
                        </td>
                        <td className="px-4 py-4 text-sm text-slate-600 whitespace-nowrap tabular-nums">
                          {fmtDate(s.booking_date)}
                        </td>
                        <td className="px-4 py-4">
                          {canAssign(s.current_status) ? (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setAssignModalShipment(s);
                              }}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-700 transition whitespace-nowrap cursor-pointer"
                            >
                              Assign →
                            </button>
                          ) : (
                            <span className="text-xs text-slate-400">—</span>
                          )}
                        </td>
                      </tr>,
                      isExpanded ? (
                        <ExpandedRow key={`exp-${s.id}`} s={s} customerName={customerLabel} />
                      ) : null,
                    ].filter(Boolean);
                  })
                )}
              </tbody>
            </table>
          </div>

          {!loading && filtered.length > 0 && (
            <div className="px-6 py-3 border-t border-slate-100 text-xs text-slate-400 tabular-nums">
              Showing {filtered.length} shipment{filtered.length !== 1 ? "s" : ""}
              {search || statusFilter ? ` (filtered from ${shipments.length})` : ""}
            </div>
          )}
        </div>
      </div>

      {assignModalShipment && (
        <AssignModal
          shipment={assignModalShipment}
          vehicles={vehicles}
          drivers={drivers}
          onClose={() => setAssignModalShipment(null)}
          onAssigned={loadShipments}
        />
      )}
    </div>
  );
}
