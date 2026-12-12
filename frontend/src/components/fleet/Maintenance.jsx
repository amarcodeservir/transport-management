import { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, Plus, Search, Trash2, Wrench, X } from "lucide-react";
import toast from "react-hot-toast";
import {
  createMaintenanceRecord,
  deleteMaintenanceRecord,
  getMaintenanceRecords,
  getVehicles,
} from "../../services/api.js/fleetService.js";
import { formatDisplayDate, formatINR, formatLocalDate } from "../../utils/formatters.js";

const initialFormState = () => ({
  vehicle_id: "",
  service_date: formatLocalDate(new Date()),
  service_type: "",
  cost: "",
  performed_by: "",
  description: "",
  next_service: "",
  notes: "",
});

export default function Maintenance() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [records, setRecords] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [query, setQuery] = useState("");
  const [vehicleFilter, setVehicleFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [form, setForm] = useState(initialFormState);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [maintenanceRes, vehiclesRes] = await Promise.all([getMaintenanceRecords(), getVehicles()]);
      setRecords(maintenanceRes.data || []);
      setVehicles(vehiclesRes.data || []);
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to load maintenance records.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const resolveVehicleId = (id) => String(id?._id || id?.id || id || "");

  const getVehicleName = useCallback(
    (id) => {
      if (!id) return "Unknown";
      if (typeof id === "object" && id.vehicle_number) return id.vehicle_number;
      const targetId = resolveVehicleId(id);
      const v = vehicles.find((item) => String(item.id || item._id) === targetId);
      return v ? v.vehicle_number : "Unknown";
    },
    [vehicles]
  );

  const filteredRecords = useMemo(() => {
    const q = query.trim().toLowerCase();
    return records.filter((r) => {
      const vehicleNo = getVehicleName(r.vehicle_id);
      const matchesVehicle = vehicleFilter === "ALL" || resolveVehicleId(r.vehicle_id) === vehicleFilter;
      const matchesQuery =
        !q ||
        `${vehicleNo} ${r.service_type || ""} ${r.performed_by || ""} ${r.description || ""} ${r.notes || ""}`
          .toLowerCase()
          .includes(q);
      return matchesVehicle && matchesQuery;
    });
  }, [records, query, vehicleFilter, getVehicleName]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.vehicle_id || !form.service_date || !form.service_type) {
      toast.error("Vehicle, service date, and service type are required.");
      return;
    }

    const numericCost = Number(form.cost);
    if (form.cost === "" || !Number.isFinite(numericCost) || numericCost < 0) {
      toast.error("Please enter a valid non-negative service cost.");
      return;
    }

    const descriptionText = [form.description.trim(), form.notes.trim()].filter(Boolean).join(" — ");

    setSaving(true);
    try {
      await createMaintenanceRecord({
        vehicle_id: form.vehicle_id,
        service_type: form.service_type,
        service_date: form.service_date,
        cost: String(numericCost),
        performed_by: form.performed_by.trim() || null,
        description: descriptionText || null,
        ...(form.next_service ? { next_service: form.next_service } : {}),
        ...(form.notes.trim() ? { notes: form.notes.trim() } : {}),
      });
      toast.success("Maintenance record created successfully.");
      setForm(initialFormState());
      setIsModalOpen(false);
      await fetchData();
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to create maintenance record.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await deleteMaintenanceRecord(pendingDelete.id || pendingDelete._id);
      toast.success("Maintenance record deleted.");
      setPendingDelete(null);
      await fetchData();
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to delete maintenance record.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="min-h-full bg-slate-50 p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-[1600px] space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-orange-500">Fleet Care</p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Maintenance</h1>
            <p className="mt-0.5 text-sm text-slate-500">Log and track vehicle maintenance services, workshops, and repair costs.</p>
          </div>
          <button
            type="button"
            onClick={() => {
              setForm(initialFormState());
              setIsModalOpen(true);
            }}
            className="inline-flex items-center gap-2 self-start rounded-xl bg-[#ef8b1c] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#d97706] sm:self-auto"
          >
            <Plus size={16} /> Add Maintenance Log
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
                placeholder="Search by vehicle, service type, workshop, or description..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pl-10 pr-4 text-sm text-slate-800 outline-none focus:border-orange-400 focus:bg-white"
              />
            </label>
            <select
              value={vehicleFilter}
              onChange={(e) => setVehicleFilter(e.target.value)}
              aria-label="Filter maintenance logs by vehicle"
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 outline-none focus:border-orange-400 md:w-auto md:min-w-44"
            >
              <option value="ALL">All Vehicles</option>
              {vehicles.map((v) => (
                <option key={v.id || v._id} value={v.id || v._id}>
                  {v.vehicle_number}
                </option>
              ))}
            </select>
          </div>
          <div className="mt-3 flex items-center justify-between px-1 text-xs text-slate-500">
            <span className="tabular-nums">
              Showing {filteredRecords.length} of {records.length} maintenance logs
            </span>
            {(query || vehicleFilter !== "ALL") && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setVehicleFilter("ALL");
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
            <div className="p-16 text-center text-sm text-slate-400">Loading maintenance records...</div>
          ) : filteredRecords.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-16 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-400">
                <Wrench size={22} />
              </span>
              <p className="mt-3 text-sm font-semibold text-slate-700">
                {records.length ? "No maintenance records match your filters" : "No maintenance logs found"}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {records.length ? "Adjust your search or vehicle filter." : "Add a maintenance record to track service history."}
              </p>
            </div>
          ) : (
            <div tabIndex={0} role="region" aria-label="Maintenance logs table" className="overflow-x-auto">
              <table className="w-full whitespace-nowrap text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5">Vehicle</th>
                    <th className="px-5 py-3.5">Service Date</th>
                    <th className="px-5 py-3.5">Service Type</th>
                    <th className="px-5 py-3.5">Performed By</th>
                    <th className="px-5 py-3.5 text-right">Cost</th>
                    <th className="px-5 py-3.5">Next Service</th>
                    <th className="px-5 py-3.5">Description / Notes</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredRecords.map((r) => (
                    <tr key={r.id || r._id} className="transition-colors hover:bg-slate-50/70">
                      <td className="px-5 py-4 font-semibold text-slate-900">{getVehicleName(r.vehicle_id)}</td>
                      <td className="px-5 py-4 tabular-nums text-slate-600">{formatDisplayDate(r.service_date)}</td>
                      <td className="px-5 py-4 capitalize text-slate-700">{r.service_type || "—"}</td>
                      <td className="px-5 py-4 text-slate-600">{r.performed_by || "—"}</td>
                      <td className="px-5 py-4 text-right font-semibold tabular-nums text-slate-900">
                        {r.cost != null ? formatINR(r.cost) : "—"}
                      </td>
                      <td className="px-5 py-4 tabular-nums text-slate-600">{formatDisplayDate(r.next_service)}</td>
                      <td className="max-w-[240px] truncate px-5 py-4 text-slate-600" title={r.description || r.notes || ""}>
                        {r.description || r.notes || "—"}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => setPendingDelete(r)}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
                        >
                          <Trash2 size={13} /> Delete
                        </button>
                      </td>
                    </tr>
                  ))}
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
                  <h2 className="text-lg font-bold text-slate-900">Add Maintenance Log</h2>
                  <p className="text-xs text-slate-500">Record service details, provider, and expense.</p>
                </div>
                <button
                  type="button"
                  onClick={() => !saving && setIsModalOpen(false)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-6">
                <form id="maintenanceForm" onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-sm font-medium text-slate-700">Vehicle *</label>
                    <select
                      name="vehicle_id"
                      value={form.vehicle_id}
                      onChange={handleChange}
                      required
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-orange-500"
                    >
                      <option value="">Select Vehicle</option>
                      {vehicles.map((v) => (
                        <option key={v.id || v._id} value={v.id || v._id}>
                          {v.vehicle_number}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-slate-700">Service Type *</label>
                    <select
                      name="service_type"
                      value={form.service_type}
                      onChange={handleChange}
                      required
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-orange-500"
                    >
                      <option value="">Select Type</option>
                      <option value="Routine Service">Routine Service</option>
                      <option value="Repair">Repair</option>
                      <option value="Part Replacement">Part Replacement</option>
                      <option value="Tyre Change">Tyre Change</option>
                      <option value="Oil Change">Oil Change</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-slate-700">Service Date *</label>
                    <input
                      type="date"
                      name="service_date"
                      value={form.service_date}
                      onChange={handleChange}
                      required
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm tabular-nums outline-none focus:border-orange-500"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-slate-700">Next Service Date</label>
                    <input
                      type="date"
                      name="next_service"
                      value={form.next_service}
                      onChange={handleChange}
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm tabular-nums outline-none focus:border-orange-500"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-slate-700">Cost (₹) *</label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      required
                      name="cost"
                      value={form.cost}
                      onChange={handleChange}
                      placeholder="e.g. 5000"
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm tabular-nums outline-none focus:border-orange-500"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-slate-700">Performed By</label>
                    <input
                      type="text"
                      name="performed_by"
                      value={form.performed_by}
                      onChange={handleChange}
                      placeholder="Workshop or mechanic name"
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-orange-500"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-sm font-medium text-slate-700">Description</label>
                    <input
                      type="text"
                      name="description"
                      value={form.description}
                      onChange={handleChange}
                      placeholder="Parts replaced or work completed"
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-orange-500"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-sm font-medium text-slate-700">Notes</label>
                    <textarea
                      name="notes"
                      value={form.notes}
                      onChange={handleChange}
                      rows="2"
                      placeholder="Additional maintenance remarks..."
                      className="w-full resize-none rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-orange-500"
                    />
                  </div>
                </form>
              </div>

              <div className="flex justify-end gap-3 border-t border-slate-100 bg-slate-50 px-6 py-4">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  disabled={saving}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  form="maintenanceForm"
                  disabled={saving}
                  className="rounded-xl bg-[#ef8b1c] px-5 py-2 text-sm font-semibold text-white hover:bg-[#d97706] disabled:opacity-60"
                >
                  {saving ? "Saving..." : "Save Log"}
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
              <h2 className="mt-4 text-lg font-bold text-slate-900">Delete maintenance record?</h2>
              <p className="mt-2 text-sm text-slate-500">
                The <strong className="text-slate-700">{pendingDelete.service_type}</strong> log for{" "}
                <strong className="text-slate-700">{getVehicleName(pendingDelete.vehicle_id)}</strong> will be removed permanently.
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
                  <Trash2 size={14} /> {deleting ? "Deleting..." : "Delete Record"}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
