import { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, Pencil, Plus, Search, Trash2, Truck, X } from "lucide-react";
import toast from "react-hot-toast";
import { createVehicle, deleteVehicle, getVehicles, updateVehicle } from "../../services/api.js/fleetService.js";
import { formatDisplayDate, getExpiryStatus, toInputDate } from "../../utils/formatters.js";

const initialFormState = {
  vehicle_number: "",
  vehicle_type: "",
  brand: "",
  model: "",
  capacity: "",
  fuel_type: "",
  insurance_expiry: "",
  fitness_expiry: "",
  permit_expiry: "",
  status: "AVAILABLE",
};

const vehicleTypeOptions = [
  { value: "truck", label: "Truck" },
  { value: "van", label: "Van" },
  { value: "trailer", label: "Trailer" },
  { value: "container", label: "Container" },
  { value: "pickup", label: "Pickup" },
];

const vehicleStatusClass = (status) => {
  const normalized = String(status || "").toUpperCase();
  if (normalized === "AVAILABLE" || normalized === "ACTIVE") return "border-emerald-200 bg-emerald-50 text-emerald-700";
  if (normalized === "ASSIGNED") return "border-blue-200 bg-blue-50 text-blue-700";
  if (normalized === "MAINTENANCE") return "border-amber-200 bg-amber-50 text-amber-700";
  return "border-red-200 bg-red-50 text-red-700";
};

const complianceBadge = (dateValue) => {
  const status = getExpiryStatus(dateValue);
  if (status === "EXPIRED") return { label: "Expired", cls: "border-red-200 bg-red-50 text-red-700" };
  if (status === "EXPIRING_SOON") return { label: "Expiring Soon", cls: "border-amber-200 bg-amber-50 text-amber-700" };
  if (status === "VALID") return { label: "Valid", cls: "border-emerald-200 bg-emerald-50 text-emerald-700" };
  return null;
};

export default function Vehicles() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState(null);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [vehicles, setVehicles] = useState([]);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [form, setForm] = useState(initialFormState);

  const fetchVehicles = useCallback(async () => {
    setLoading(true);
    try {
      const response = await getVehicles();
      setVehicles(response.data || []);
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to load vehicles.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchVehicles();
  }, [fetchVehicles]);

  const filteredVehicles = useMemo(() => {
    const q = query.trim().toLowerCase();
    return vehicles.filter((v) => {
      const matchesQuery =
        !q ||
        `${v.vehicle_number || ""} ${v.vehicle_type || ""} ${v.brand || ""} ${v.model || ""} ${v.fuel_type || ""}`
          .toLowerCase()
          .includes(q);
      const normalizedStatus = String(v.status || "AVAILABLE").toUpperCase();
      const matchesStatus = statusFilter === "ALL" || normalizedStatus === statusFilter;
      return matchesQuery && matchesStatus;
    });
  }, [vehicles, query, statusFilter]);

  const openCreateModal = () => {
    setEditingVehicle(null);
    setForm(initialFormState);
    setIsModalOpen(true);
  };

  const openEditModal = (vehicle) => {
    setEditingVehicle(vehicle);
    setForm({
      vehicle_number: vehicle.vehicle_number || "",
      vehicle_type: vehicle.vehicle_type || "",
      brand: vehicle.brand || "",
      model: vehicle.model || "",
      capacity: vehicle.capacity != null ? String(vehicle.capacity) : "",
      fuel_type: vehicle.fuel_type || "",
      insurance_expiry: toInputDate(vehicle.insurance_expiry),
      fitness_expiry: toInputDate(vehicle.fitness_expiry),
      permit_expiry: toInputDate(vehicle.permit_expiry),
      status: String(vehicle.status || "AVAILABLE").toUpperCase(),
    });
    setIsModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;
    setIsModalOpen(false);
    setEditingVehicle(null);
    setForm(initialFormState);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.vehicle_number.trim() || !form.vehicle_type) {
      toast.error("Vehicle number and type are required.");
      return;
    }

    const payload = {
      vehicle_number: form.vehicle_number.trim().toUpperCase(),
      vehicle_type: form.vehicle_type,
      brand: form.brand.trim() || null,
      model: form.model.trim() || null,
      capacity: form.capacity !== "" ? String(form.capacity).trim() : null,
      fuel_type: form.fuel_type || null,
      insurance_expiry: form.insurance_expiry || null,
      fitness_expiry: form.fitness_expiry || null,
      permit_expiry: form.permit_expiry || null,
      status: form.status || "AVAILABLE",
    };

    setSaving(true);
    try {
      if (editingVehicle) {
        await updateVehicle(editingVehicle.id || editingVehicle._id, payload);
        toast.success("Vehicle updated successfully.");
      } else {
        await createVehicle(payload);
        toast.success("Vehicle created successfully.");
      }
      setForm(initialFormState);
      setEditingVehicle(null);
      setIsModalOpen(false);
      await fetchVehicles();
    } catch (error) {
      toast.error(error.response?.data?.message || `Failed to ${editingVehicle ? "update" : "create"} vehicle.`);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await deleteVehicle(pendingDelete.id || pendingDelete._id);
      toast.success("Vehicle deleted successfully.");
      setPendingDelete(null);
      await fetchVehicles();
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to delete vehicle.");
    } finally {
      setDeleting(false);
    }
  };

  const hasCustomType =
    form.vehicle_type && !vehicleTypeOptions.some((opt) => opt.value.toLowerCase() === form.vehicle_type.toLowerCase());

  const renderComplianceCell = (vehicle) => {
    const dates = [
      { key: "Insurance", value: vehicle.insurance_expiry },
      { key: "Fitness", value: vehicle.fitness_expiry },
      { key: "Permit", value: vehicle.permit_expiry },
    ];
    const hasAny = dates.some((item) => Boolean(item.value));
    if (!hasAny) {
      return <span className="text-xs text-slate-400">No dates recorded</span>;
    }

    return (
      <div className="space-y-1 text-xs">
        {dates.map(({ key, value }) => {
          const badge = complianceBadge(value);
          return (
            <div key={key} className="flex items-center gap-2">
              <span className="w-16 text-slate-500">{key}:</span>
              <span className="tabular-nums text-slate-700">{formatDisplayDate(value)}</span>
              {badge && badge.label !== "Valid" && (
                <span className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold ${badge.cls}`}>
                  {badge.label}
                </span>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="min-h-full bg-slate-50 p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-[1600px] space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-orange-500">Fleet Management</p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Vehicles</h1>
            <p className="mt-0.5 text-sm text-slate-500">Manage fleet vehicles, capacities, and compliance expiry dates.</p>
          </div>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 self-start rounded-xl bg-[#ef8b1c] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#d97706] sm:self-auto"
          >
            <Plus size={16} /> Add Vehicle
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
                placeholder="Search by vehicle number, type, brand, model, or fuel..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pl-10 pr-4 text-sm text-slate-800 outline-none transition focus:border-orange-400 focus:bg-white"
              />
            </label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by vehicle status"
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 outline-none focus:border-orange-400 md:w-auto md:min-w-44"
            >
              <option value="ALL">All Statuses</option>
              <option value="AVAILABLE">Available</option>
              <option value="ASSIGNED">Assigned</option>
              <option value="MAINTENANCE">Maintenance</option>
              <option value="INACTIVE">Inactive</option>
            </select>
          </div>
          <div className="mt-3 flex items-center justify-between px-1 text-xs text-slate-500">
            <span className="tabular-nums">
              Showing {filteredVehicles.length} of {vehicles.length} vehicles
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
            <div className="p-16 text-center text-sm text-slate-400">Loading vehicles...</div>
          ) : filteredVehicles.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-16 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-400">
                <Truck size={22} />
              </span>
              <p className="mt-3 text-sm font-semibold text-slate-700">
                {vehicles.length ? "No vehicles match your filters" : "No vehicles found"}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {vehicles.length ? "Adjust your search query or status filter." : "Add your first vehicle to start managing fleet operations."}
              </p>
            </div>
          ) : (
            <div tabIndex={0} role="region" aria-label="Vehicles table" className="overflow-x-auto">
              <table className="w-full whitespace-nowrap text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5">Vehicle</th>
                    <th className="px-5 py-3.5">Type & Fuel</th>
                    <th className="px-5 py-3.5">Brand / Model</th>
                    <th className="px-5 py-3.5">Capacity</th>
                    <th className="px-5 py-3.5">Compliance Dates</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredVehicles.map((v) => (
                    <tr key={v.id || v._id} className="transition-colors hover:bg-slate-50/70">
                      <td className="px-5 py-4 font-semibold text-slate-900">{v.vehicle_number}</td>
                      <td className="px-5 py-4 text-slate-600">
                        <span className="capitalize">{v.vehicle_type || "—"}</span>
                        {v.fuel_type && <span className="ml-1.5 text-xs text-slate-400">· {v.fuel_type}</span>}
                      </td>
                      <td className="px-5 py-4 text-slate-600">
                        {[v.brand, v.model].filter(Boolean).join(" ") || "—"}
                      </td>
                      <td className="px-5 py-4 tabular-nums text-slate-600">
                        {v.capacity != null && String(v.capacity).trim() !== "" ? `${v.capacity} Tons` : "—"}
                      </td>
                      <td className="px-5 py-4">{renderComplianceCell(v)}</td>
                      <td className="px-5 py-4">
                        <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${vehicleStatusClass(v.status)}`}>
                          {String(v.status || "AVAILABLE").replaceAll("_", " ")}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(v)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            <Pencil size={13} /> Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => setPendingDelete(v)}
                            className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
                          >
                            <Trash2 size={13} /> Delete
                          </button>
                        </div>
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
                  <h2 className="text-lg font-bold text-slate-900">{editingVehicle ? "Edit Vehicle" : "Add New Vehicle"}</h2>
                  <p className="text-xs text-slate-500">Enter vehicle specifications and compliance expiry dates.</p>
                </div>
                <button type="button" onClick={closeModal} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
                  <X size={20} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-6">
                <form id="vehicleForm" onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-sm font-medium text-slate-700">Vehicle Number *</label>
                    <input
                      type="text"
                      name="vehicle_number"
                      value={form.vehicle_number}
                      onChange={handleChange}
                      placeholder="e.g. MH 12 AB 1234"
                      required
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm uppercase outline-none focus:border-orange-500"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-slate-700">Vehicle Type *</label>
                    <select
                      name="vehicle_type"
                      value={form.vehicle_type}
                      onChange={handleChange}
                      required
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-orange-500"
                    >
                      <option value="">Select Type</option>
                      {hasCustomType && <option value={form.vehicle_type}>{form.vehicle_type}</option>}
                      {vehicleTypeOptions.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-slate-700">Brand</label>
                    <input
                      type="text"
                      name="brand"
                      value={form.brand}
                      onChange={handleChange}
                      placeholder="e.g. Tata"
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-orange-500"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-slate-700">Model</label>
                    <input
                      type="text"
                      name="model"
                      value={form.model}
                      onChange={handleChange}
                      placeholder="e.g. Signa"
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-orange-500"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-slate-700">Capacity (Tons)</label>
                    <input
                      type="number"
                      min="0"
                      step="0.1"
                      name="capacity"
                      value={form.capacity}
                      onChange={handleChange}
                      placeholder="e.g. 10"
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm tabular-nums outline-none focus:border-orange-500"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-slate-700">Fuel Type</label>
                    <select
                      name="fuel_type"
                      value={form.fuel_type}
                      onChange={handleChange}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-orange-500"
                    >
                      <option value="">Select Fuel</option>
                      <option value="Diesel">Diesel</option>
                      <option value="Petrol">Petrol</option>
                      <option value="CNG">CNG</option>
                      <option value="EV">EV</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-slate-700">Insurance Expiry</label>
                    <input
                      type="date"
                      name="insurance_expiry"
                      value={form.insurance_expiry}
                      onChange={handleChange}
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm tabular-nums outline-none focus:border-orange-500"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-slate-700">Fitness Expiry</label>
                    <input
                      type="date"
                      name="fitness_expiry"
                      value={form.fitness_expiry}
                      onChange={handleChange}
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm tabular-nums outline-none focus:border-orange-500"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-slate-700">Permit Expiry</label>
                    <input
                      type="date"
                      name="permit_expiry"
                      value={form.permit_expiry}
                      onChange={handleChange}
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm tabular-nums outline-none focus:border-orange-500"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-slate-700">Status</label>
                    <select
                      name="status"
                      value={form.status}
                      onChange={handleChange}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-orange-500"
                    >
                      <option value="AVAILABLE">Available</option>
                      <option value="ASSIGNED">Assigned</option>
                      <option value="MAINTENANCE">Maintenance</option>
                      <option value="INACTIVE">Inactive</option>
                    </select>
                  </div>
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
                  form="vehicleForm"
                  disabled={saving}
                  className="rounded-xl bg-[#ef8b1c] px-5 py-2 text-sm font-semibold text-white transition hover:bg-[#d97706] disabled:opacity-60"
                >
                  {saving ? "Saving..." : editingVehicle ? "Update Vehicle" : "Save Vehicle"}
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
              <h2 className="mt-4 text-lg font-bold text-slate-900">Delete vehicle?</h2>
              <p className="mt-2 text-sm text-slate-500">
                Vehicle <strong className="text-slate-700">{pendingDelete.vehicle_number}</strong> will be permanently removed from your fleet.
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
                  <Trash2 size={14} /> {deleting ? "Deleting..." : "Delete Vehicle"}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
