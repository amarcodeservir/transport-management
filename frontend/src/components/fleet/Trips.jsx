import { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, Pencil, Plus, Route, Search, Trash2, X } from "lucide-react";
import toast from "react-hot-toast";
import {
  createTrip,
  deleteTrip,
  getDrivers,
  getTrips,
  getVehicles,
  updateTrip,
} from "../../services/api.js/fleetService.js";
import { getShipments } from "../../services/api.js/shipmentService.js";
import { formatDisplayDate, formatLocalDate, toInputDate } from "../../utils/formatters.js";

const TRIP_STATUSES = ["Booked", "Planned", "In Progress", "In Transit", "Completed", "Cancelled"];

const initialFormState = {
  vehicle_id: "",
  driver_id: "",
  origin: "",
  destination: "",
  start_date: formatLocalDate(new Date()),
  end_date: "",
  status: "Planned",
  shipment_id: "",
};

const tripStatusBadge = (status) => {
  const s = String(status || "").toLowerCase();
  if (s === "completed") return "border-emerald-200 bg-emerald-50 text-emerald-700";
  if (s === "in progress" || s === "in transit") return "border-blue-200 bg-blue-50 text-blue-700";
  if (s === "cancelled") return "border-red-200 bg-red-50 text-red-700";
  return "border-orange-200 bg-orange-50 text-orange-700";
};

export default function Trips() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTrip, setEditingTrip] = useState(null);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [trips, setTrips] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [shipments, setShipments] = useState([]);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [form, setForm] = useState(initialFormState);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [tripsRes, vehiclesRes, driversRes, shipmentsRes] = await Promise.all([
        getTrips(),
        getVehicles(),
        getDrivers(),
        getShipments({ limit: 200 }).catch(() => ({ data: [] })),
      ]);
      setTrips(tripsRes.data || []);
      setVehicles(vehiclesRes.data || []);
      setDrivers(driversRes.data || []);
      setShipments(shipmentsRes.data || shipmentsRes.shipments || []);
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to load trips.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const getVehicleName = useCallback(
    (id) => {
      if (!id) return "Unassigned";
      if (typeof id === "object" && id.vehicle_number) return id.vehicle_number;
      const v = vehicles.find((item) => String(item.id || item._id) === String(id?._id || id?.id || id));
      return v ? v.vehicle_number : "Unknown";
    },
    [vehicles]
  );

  const getDriverName = useCallback(
    (id) => {
      if (!id) return "Unassigned";
      if (typeof id === "object" && id.name) return id.name;
      const d = drivers.find((item) => String(item.id || item._id) === String(id?._id || id?.id || id));
      return d ? d.name : "Unknown";
    },
    [drivers]
  );

  const getShipmentLabel = useCallback(
    (trip) => {
      const ship = trip.Shipment || trip.shipment_id;
      if (!ship) return null;
      if (typeof ship === "object" && ship.shipment_number) return ship.shipment_number;
      const found = shipments.find((item) => String(item.id || item._id) === String(ship));
      return found?.shipment_number || null;
    },
    [shipments]
  );

  const filteredTrips = useMemo(() => {
    const q = query.trim().toLowerCase();
    return trips.filter((t) => {
      const vehicleNumber = getVehicleName(t.Vehicle || t.vehicle_id);
      const driverName = getDriverName(t.Driver || t.driver_id);
      const shipmentNo = getShipmentLabel(t) || "";
      const matchesQuery =
        !q ||
        `${t.trip_number || ""} ${vehicleNumber} ${driverName} ${t.origin || ""} ${t.destination || ""} ${shipmentNo}`
          .toLowerCase()
          .includes(q);
      const matchesStatus =
        statusFilter === "ALL" || String(t.status || "").toLowerCase() === statusFilter.toLowerCase();
      return matchesQuery && matchesStatus;
    });
  }, [trips, query, statusFilter, getVehicleName, getDriverName, getShipmentLabel]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const openCreateModal = () => {
    setEditingTrip(null);
    setForm({ ...initialFormState, start_date: formatLocalDate(new Date()) });
    setIsModalOpen(true);
  };

  const openEditModal = (trip) => {
    setEditingTrip(trip);
    setForm({
      vehicle_id: String(trip.vehicle_id?._id || trip.vehicle_id?.id || trip.vehicle_id || ""),
      driver_id: String(trip.driver_id?._id || trip.driver_id?.id || trip.driver_id || ""),
      origin: trip.origin || "",
      destination: trip.destination || "",
      start_date: toInputDate(trip.start_date),
      end_date: toInputDate(trip.end_date),
      status: trip.status || "Booked",
      shipment_id: String(trip.shipment_id?._id || trip.shipment_id?.id || trip.shipment_id || ""),
    });
    setIsModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;
    setIsModalOpen(false);
    setEditingTrip(null);
    setForm(initialFormState);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!editingTrip && (!form.vehicle_id || !form.driver_id)) {
      toast.error("Vehicle and driver are required.");
      return;
    }
    if (!form.origin.trim() || !form.destination.trim()) {
      toast.error("Origin and destination are required.");
      return;
    }

    setSaving(true);
    try {
      if (editingTrip) {
        await updateTrip(editingTrip.id || editingTrip._id, {
          origin: form.origin.trim(),
          destination: form.destination.trim(),
          start_date: form.start_date || null,
          end_date: form.end_date || null,
          status: form.status,
        });
        toast.success("Trip updated successfully.");
      } else {
        await createTrip({
          vehicle_id: form.vehicle_id,
          driver_id: form.driver_id,
          origin: form.origin.trim(),
          destination: form.destination.trim(),
          start_date: form.start_date || null,
          status: form.status || "Planned",
          shipment_id: form.shipment_id || null,
        });
        toast.success("Trip created successfully.");
      }
      setForm(initialFormState);
      setEditingTrip(null);
      setIsModalOpen(false);
      await fetchData();
    } catch (error) {
      toast.error(error.response?.data?.message || `Failed to ${editingTrip ? "update" : "create"} trip.`);
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (trip, nextStatus) => {
    const tripId = trip.id || trip._id;
    setUpdatingId(tripId);
    try {
      await updateTrip(tripId, { status: nextStatus });
      toast.success("Trip status updated.");
      await fetchData();
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to update trip status.");
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await deleteTrip(pendingDelete.id || pendingDelete._id);
      toast.success("Trip deleted successfully.");
      setPendingDelete(null);
      await fetchData();
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to delete trip.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="min-h-full bg-slate-50 p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-[1600px] space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-orange-500">Fleet Dispatch</p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Trips</h1>
            <p className="mt-0.5 text-sm text-slate-500">Create, schedule, and monitor vehicle trips across routes.</p>
          </div>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 self-start rounded-xl bg-[#ef8b1c] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#d97706] sm:self-auto"
          >
            <Plus size={16} /> Create Trip
          </button>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex flex-col gap-3 md:flex-row md:items-center">
            <label className="relative flex-1">
              <Search size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by trip number, vehicle, driver, route, or shipment..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pl-10 pr-4 text-sm text-slate-800 outline-none transition focus:border-orange-400 focus:bg-white"
              />
            </label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by trip status"
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 outline-none focus:border-orange-400 md:w-auto md:min-w-44"
            >
              <option value="ALL">All Statuses</option>
              {TRIP_STATUSES.map((statusOption) => (
                <option key={statusOption} value={statusOption}>
                  {statusOption}
                </option>
              ))}
            </select>
          </div>
          <div className="mt-3 flex items-center justify-between px-1 text-xs text-slate-500">
            <span className="tabular-nums">
              Showing {filteredTrips.length} of {trips.length} trips
            </span>
            {(query || statusFilter !== "ALL") && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setStatusFilter("ALL");
                }}
                className="font-semibold text-orange-600 hover:text-orange-700"
              >
                Clear filters
              </button>
            )}
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          {loading ? (
            <div className="p-16 text-center text-sm text-slate-400">Loading trips...</div>
          ) : filteredTrips.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-16 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-400">
                <Route size={22} />
              </span>
              <p className="mt-3 text-sm font-semibold text-slate-700">
                {trips.length ? "No trips match your filters" : "No trips found"}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {trips.length ? "Try clearing the search or status filter." : "Create your first trip to begin tracking routes."}
              </p>
            </div>
          ) : (
            <div tabIndex={0} role="region" aria-label="Trips table" className="overflow-x-auto">
              <table className="w-full whitespace-nowrap text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5">Trip</th>
                    <th className="px-5 py-3.5">Vehicle</th>
                    <th className="px-5 py-3.5">Driver</th>
                    <th className="px-5 py-3.5">Route</th>
                    <th className="px-5 py-3.5">Schedule</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredTrips.map((t) => {
                    const tripId = t.id || t._id;
                    const shipmentNo = getShipmentLabel(t);
                    const statusOptions = TRIP_STATUSES.includes(t.status) ? TRIP_STATUSES : [t.status, ...TRIP_STATUSES].filter(Boolean);
                    return (
                      <tr key={tripId} className="transition-colors hover:bg-slate-50/70">
                        <td className="px-5 py-4">
                          <div className="font-semibold tabular-nums text-slate-900">{t.trip_number}</div>
                          {shipmentNo && <div className="mt-0.5 text-xs text-slate-500">Shipment #{shipmentNo}</div>}
                        </td>
                        <td className="px-5 py-4 text-slate-700">{getVehicleName(t.Vehicle || t.vehicle_id)}</td>
                        <td className="px-5 py-4 text-slate-700">{getDriverName(t.Driver || t.driver_id)}</td>
                        <td className="px-5 py-4 text-slate-700">
                          {t.origin || "—"} → {t.destination || "—"}
                        </td>
                        <td className="px-5 py-4 tabular-nums text-slate-600">
                          <div>Start: {formatDisplayDate(t.start_date)}</div>
                          {t.end_date && <div className="mt-0.5 text-xs text-slate-400">End: {formatDisplayDate(t.end_date)}</div>}
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-2">
                            <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${tripStatusBadge(t.status)}`}>
                              {t.status || "Booked"}
                            </span>
                            <select
                              aria-label={`Update status for trip ${t.trip_number}`}
                              disabled={updatingId === tripId}
                              value={t.status || "Booked"}
                              onChange={(e) => handleStatusChange(t, e.target.value)}
                              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 outline-none focus:border-orange-400 disabled:opacity-50"
                            >
                              {statusOptions.map((option) => (
                                <option key={option} value={option}>
                                  {option}
                                </option>
                              ))}
                            </select>
                          </div>
                        </td>
                        <td className="px-5 py-4 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditModal(t)}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                            >
                              <Pencil size={13} /> Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => setPendingDelete(t)}
                              className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
                            >
                              <Trash2 size={13} /> Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {isModalOpen &&
        createPortal(
          <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/50 p-3 sm:p-5 backdrop-blur-[1px]">
            <div className="flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white">
              <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">{editingTrip ? `Edit Trip · ${editingTrip.trip_number}` : "Create New Trip"}</h2>
                  <p className="text-xs text-slate-500">
                    {editingTrip ? "Update route, schedule dates, or trip status." : "Trip number is generated automatically when saved."}
                  </p>
                </div>
                <button type="button" onClick={closeModal} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
                  <X size={20} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-6">
                <form id="tripForm" onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-sm font-medium text-slate-700">Vehicle *</label>
                    <select
                      name="vehicle_id"
                      value={form.vehicle_id}
                      onChange={handleChange}
                      required
                      disabled={Boolean(editingTrip)}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-orange-500 disabled:bg-slate-100 disabled:text-slate-500"
                    >
                      <option value="">Select Vehicle</option>
                      {vehicles.map((v) => (
                        <option key={v.id || v._id} value={v.id || v._id}>
                          {v.vehicle_number} {v.vehicle_type ? `(${v.vehicle_type})` : ""}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-slate-700">Driver *</label>
                    <select
                      name="driver_id"
                      value={form.driver_id}
                      onChange={handleChange}
                      required
                      disabled={Boolean(editingTrip)}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-orange-500 disabled:bg-slate-100 disabled:text-slate-500"
                    >
                      <option value="">Select Driver</option>
                      {drivers.map((d) => (
                        <option key={d.id || d._id} value={d.id || d._id}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-slate-700">Origin *</label>
                    <input
                      type="text"
                      name="origin"
                      value={form.origin}
                      onChange={handleChange}
                      placeholder="e.g. Mumbai"
                      required
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-orange-500"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-slate-700">Destination *</label>
                    <input
                      type="text"
                      name="destination"
                      value={form.destination}
                      onChange={handleChange}
                      placeholder="e.g. Pune"
                      required
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-orange-500"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-slate-700">Start Date</label>
                    <input
                      type="date"
                      name="start_date"
                      value={form.start_date}
                      onChange={handleChange}
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm tabular-nums outline-none focus:border-orange-500"
                    />
                  </div>
                  {editingTrip ? (
                    <div>
                      <label className="mb-1 block text-sm font-medium text-slate-700">End Date</label>
                      <input
                        type="date"
                        name="end_date"
                        value={form.end_date}
                        onChange={handleChange}
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm tabular-nums outline-none focus:border-orange-500"
                      />
                    </div>
                  ) : null}
                  <div>
                    <label className="mb-1 block text-sm font-medium text-slate-700">Status</label>
                    <select
                      name="status"
                      value={form.status}
                      onChange={handleChange}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-orange-500"
                    >
                      {TRIP_STATUSES.map((statusOption) => (
                        <option key={statusOption} value={statusOption}>
                          {statusOption}
                        </option>
                      ))}
                    </select>
                  </div>
                  {!editingTrip && (
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-sm font-medium text-slate-700">Linked Shipment (Optional)</label>
                      <select
                        name="shipment_id"
                        value={form.shipment_id}
                        onChange={handleChange}
                        className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-orange-500"
                      >
                        <option value="">None (Standalone Trip)</option>
                        {shipments.map((s) => (
                          <option key={s.id || s._id} value={s.id || s._id}>
                            {s.shipment_number || s.tracking_number} — {s.origin || "Origin"} to {s.destination || "Destination"}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </form>
              </div>

              <div className="flex justify-end gap-3 border-t border-slate-100 bg-slate-50 px-6 py-4">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={saving}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  form="tripForm"
                  disabled={saving}
                  className="rounded-xl bg-[#ef8b1c] px-5 py-2 text-sm font-semibold text-white hover:bg-[#d97706] disabled:opacity-60"
                >
                  {saving ? "Saving..." : editingTrip ? "Update Trip" : "Save Trip"}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {pendingDelete &&
        createPortal(
          <div className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-slate-900/50 p-3 sm:p-5 backdrop-blur-[1px]">
            <div className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 text-center">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-red-200 bg-red-50 text-red-600">
                <AlertTriangle size={22} />
              </span>
              <h2 className="mt-4 text-lg font-bold text-slate-900">Delete trip?</h2>
              <p className="mt-2 text-sm text-slate-500">
                Trip <strong className="text-slate-700">{pendingDelete.trip_number}</strong> will be permanently removed.
              </p>
              <div className="mt-6 flex justify-center gap-3">
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => setPendingDelete(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={handleDelete}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                >
                  <Trash2 size={14} /> {deleting ? "Deleting..." : "Delete Trip"}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
