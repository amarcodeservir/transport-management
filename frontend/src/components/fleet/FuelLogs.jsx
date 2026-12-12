import { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, Fuel, Search, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import { createFuelLog, deleteFuelLog, getFuelLogs, getVehicles } from "../../services/api.js/fleetService.js";
import { formatDisplayDate, formatINR, formatLocalDate } from "../../utils/formatters.js";

const initialFuelLog = () => ({
  vehicle_id: "",
  fuel_date: formatLocalDate(new Date()),
  liters: "",
  cost_per_liter: "",
  total_cost: "",
  odometer_reading: "",
});

export default function FuelLogs() {
  const [logs, setLogs] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [query, setQuery] = useState("");
  const [vehicleFilter, setVehicleFilter] = useState("ALL");
  const [pendingDelete, setPendingDelete] = useState(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [form, setForm] = useState(initialFuelLog);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [logsRes, vehiclesRes] = await Promise.all([getFuelLogs(), getVehicles()]);
      setLogs(logsRes.data || []);
      setVehicles(vehiclesRes.data || []);
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to load fuel logs.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const resolveVehicleId = (log) => String(log.vehicle_id?._id || log.vehicle_id?.id || log.vehicle_id || "");

  const resolveVehicleNumber = useCallback(
    (log) => {
      if (log.vehicle_id?.vehicle_number) return log.vehicle_id.vehicle_number;
      if (log.vehicle_number) return log.vehicle_number;
      const targetId = resolveVehicleId(log);
      const matched = vehicles.find((v) => String(v.id || v._id) === targetId);
      return matched?.vehicle_number || "—";
    },
    [vehicles]
  );

  const filteredLogs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return logs.filter((log) => {
      const vehicleNo = resolveVehicleNumber(log);
      const matchesVehicle = vehicleFilter === "ALL" || resolveVehicleId(log) === vehicleFilter;
      const matchesQuery =
        !q ||
        `${vehicleNo} ${formatDisplayDate(log.fuel_date)} ${log.odometer_reading ?? ""} ${log.total_cost ?? ""}`
          .toLowerCase()
          .includes(q);
      return matchesVehicle && matchesQuery;
    });
  }, [logs, query, vehicleFilter, resolveVehicleNumber]);

  const updateCostField = (field, value) => {
    setForm((prev) => {
      const next = { ...prev, [field]: value };
      if (field === "liters" || field === "cost_per_liter") {
        const litersNum = Number(next.liters);
        const rateNum = Number(next.cost_per_liter);
        if (next.liters !== "" && next.cost_per_liter !== "" && Number.isFinite(litersNum) && Number.isFinite(rateNum)) {
          next.total_cost = (litersNum * rateNum).toFixed(2);
        }
      }
      return next;
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!form.vehicle_id || !form.fuel_date || form.liters === "" || form.cost_per_liter === "") {
      toast.error("Vehicle, fuel date, liters, and cost per liter are required.");
      return;
    }

    const litersNum = Number(form.liters);
    const rateNum = Number(form.cost_per_liter);
    if (litersNum <= 0 || rateNum < 0) {
      toast.error("Please enter valid positive fuel quantities and rates.");
      return;
    }

    const totalCostNum = form.total_cost !== "" ? Number(form.total_cost) : Number((litersNum * rateNum).toFixed(2));
    const payload = {
      vehicle_id: form.vehicle_id,
      fuel_date: form.fuel_date,
      liters: litersNum,
      cost_per_liter: rateNum,
      total_cost: totalCostNum,
      ...(form.odometer_reading !== "" ? { odometer_reading: Number(form.odometer_reading) } : {}),
    };

    setSaving(true);
    try {
      await createFuelLog(payload);
      toast.success("Fuel log saved.");
      setForm(initialFuelLog());
      await loadData();
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to create fuel log.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await deleteFuelLog(pendingDelete.id || pendingDelete._id);
      toast.success("Fuel log deleted.");
      setPendingDelete(null);
      await loadData();
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to delete fuel log.");
    } finally {
      setDeleting(false);
    }
  };

  const totalLiters = filteredLogs.reduce((sum, item) => sum + Number(item.liters || 0), 0);
  const totalSpend = filteredLogs.reduce((sum, item) => sum + Number(item.total_cost || 0), 0);

  return (
    <div className="min-h-full bg-slate-50 p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-[1600px] space-y-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-orange-500">Fleet Expenses</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Fuel Logs</h1>
          <p className="mt-1 text-sm text-slate-500">Record fuel fills and track consumption and costs for each vehicle.</p>
        </div>

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,0.95fr)_minmax(0,1.45fr)]">
          <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="text-lg font-bold text-slate-900">Add Fuel Log</h2>
            <p className="mt-0.5 text-xs text-slate-500">Total cost calculates automatically from liters and rate.</p>
            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-1.5 text-sm font-medium text-slate-700">
                  <span>Vehicle *</span>
                  <select
                    required
                    value={form.vehicle_id}
                    onChange={(e) => setForm((prev) => ({ ...prev, vehicle_id: e.target.value }))}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-orange-500"
                  >
                    <option value="">Select vehicle</option>
                    {vehicles.map((vehicle) => (
                      <option key={vehicle.id || vehicle._id} value={vehicle.id || vehicle._id}>
                        {vehicle.vehicle_number}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1.5 text-sm font-medium text-slate-700">
                  <span>Fuel Date *</span>
                  <input
                    required
                    type="date"
                    value={form.fuel_date}
                    onChange={(e) => setForm((prev) => ({ ...prev, fuel_date: e.target.value }))}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm tabular-nums text-slate-900 outline-none focus:border-orange-500"
                  />
                </label>
                <label className="space-y-1.5 text-sm font-medium text-slate-700">
                  <span>Liters *</span>
                  <input
                    required
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={form.liters}
                    onChange={(e) => updateCostField("liters", e.target.value)}
                    placeholder="0.00"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm tabular-nums text-slate-900 outline-none focus:border-orange-500"
                  />
                </label>
                <label className="space-y-1.5 text-sm font-medium text-slate-700">
                  <span>Cost per Liter (₹) *</span>
                  <input
                    required
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.cost_per_liter}
                    onChange={(e) => updateCostField("cost_per_liter", e.target.value)}
                    placeholder="0.00"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm tabular-nums text-slate-900 outline-none focus:border-orange-500"
                  />
                </label>
                <label className="space-y-1.5 text-sm font-medium text-slate-700">
                  <span>Total Cost (₹)</span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.total_cost}
                    onChange={(e) => setForm((prev) => ({ ...prev, total_cost: e.target.value }))}
                    placeholder="0.00"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm tabular-nums text-slate-900 outline-none focus:border-orange-500"
                  />
                </label>
                <label className="space-y-1.5 text-sm font-medium text-slate-700">
                  <span>Odometer Reading (km)</span>
                  <input
                    type="number"
                    min="0"
                    value={form.odometer_reading}
                    onChange={(e) => setForm((prev) => ({ ...prev, odometer_reading: e.target.value }))}
                    placeholder="km"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm tabular-nums text-slate-900 outline-none focus:border-orange-500"
                  />
                </label>
              </div>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex h-11 w-full items-center justify-center rounded-xl bg-[#F7941D] px-6 text-sm font-semibold text-white transition hover:bg-[#d87a03] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
              >
                {saving ? "Saving..." : "Add Fuel Log"}
              </button>
            </form>
          </div>

          <div className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Fuel Log History</h2>
                <p className="mt-0.5 text-xs tabular-nums text-slate-500">
                  {filteredLogs.length} entries · {totalLiters.toFixed(1)} L · {formatINR(totalSpend)}
                </p>
              </div>
            </div>

            <div className="mt-4 flex flex-col gap-3 sm:flex-row">
              <label className="relative flex-1">
                <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search vehicle, date, or odometer..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-10 pr-3 text-sm text-slate-800 outline-none focus:border-orange-400 focus:bg-white"
                />
              </label>
              <select
                value={vehicleFilter}
                onChange={(e) => setVehicleFilter(e.target.value)}
                aria-label="Filter fuel logs by vehicle"
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-orange-400 sm:w-auto sm:min-w-44"
              >
                <option value="ALL">All Vehicles</option>
                {vehicles.map((v) => (
                  <option key={v.id || v._id} value={v.id || v._id}>
                    {v.vehicle_number}
                  </option>
                ))}
              </select>
            </div>

            <div tabIndex={0} role="region" aria-label="Fuel log history table" className="mt-5 overflow-x-auto">
              <table className="min-w-full whitespace-nowrap text-left text-sm text-slate-700">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <th className="px-4 py-3">Vehicle</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3 text-right">Liters</th>
                    <th className="px-4 py-3 text-right">Cost/L</th>
                    <th className="px-4 py-3 text-right">Total Cost</th>
                    <th className="px-4 py-3 text-right">Odometer</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-10 text-center text-slate-400">
                        Loading fuel logs...
                      </td>
                    </tr>
                  ) : filteredLogs.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-12 text-center">
                        <div className="flex flex-col items-center">
                          <Fuel size={22} className="text-slate-300" />
                          <p className="mt-2 text-sm font-medium text-slate-600">
                            {logs.length ? "No fuel logs match your filters." : "No fuel logs found."}
                          </p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filteredLogs.map((log) => (
                      <tr key={log.id || log._id} className="transition-colors hover:bg-slate-50/70">
                        <td className="px-4 py-3.5 font-semibold text-slate-900">{resolveVehicleNumber(log)}</td>
                        <td className="px-4 py-3.5 tabular-nums text-slate-600">{formatDisplayDate(log.fuel_date)}</td>
                        <td className="px-4 py-3.5 text-right tabular-nums">{log.liters != null ? Number(log.liters).toFixed(2) : "—"}</td>
                        <td className="px-4 py-3.5 text-right tabular-nums">
                          {log.cost_per_liter != null ? formatINR(log.cost_per_liter) : "—"}
                        </td>
                        <td className="px-4 py-3.5 text-right font-semibold tabular-nums text-slate-900">
                          {log.total_cost != null ? formatINR(log.total_cost) : "—"}
                        </td>
                        <td className="px-4 py-3.5 text-right tabular-nums text-slate-600">
                          {log.odometer_reading != null ? `${Number(log.odometer_reading).toLocaleString("en-IN")} km` : "—"}
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => setPendingDelete(log)}
                            className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-100"
                          >
                            <Trash2 size={12} /> Delete
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {pendingDelete &&
        createPortal(
          <div className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-slate-900/50 p-3 sm:p-5 backdrop-blur-[1px]">
            <div className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 text-center">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-red-200 bg-red-50 text-red-600">
                <AlertTriangle size={22} />
              </span>
              <h2 className="mt-4 text-lg font-bold text-slate-900">Delete fuel log?</h2>
              <p className="mt-2 text-sm text-slate-500">
                This fuel entry for <strong className="text-slate-700">{resolveVehicleNumber(pendingDelete)}</strong> will be permanently deleted.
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
                  <Trash2 size={14} /> {deleting ? "Deleting..." : "Delete Log"}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
