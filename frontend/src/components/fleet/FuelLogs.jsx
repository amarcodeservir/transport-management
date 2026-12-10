import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { getFuelLogs, createFuelLog, getVehicles } from "../../services/api.js/fleetService.js";

const initialFuelLog = {
  vehicle_id: "",
  fuel_date: "",
  liters: "",
  cost_per_liter: "",
  total_cost: "",
  odometer_reading: "",
};

export default function FuelLogs() {
  const [logs, setLogs] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(initialFuelLog);

  const loadData = async () => {
    setLoading(true);
    try {
      const [logsRes, vehiclesRes] = await Promise.all([getFuelLogs(), getVehicles()]);
      setLogs(logsRes.data || []);
      setVehicles(vehiclesRes.data || []);
    } catch (error) {
      toast.error(error.response?.data?.message || "Fuel log data load nahi ho paya.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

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
    if (!form.vehicle_id || !form.fuel_date || !form.liters || !form.cost_per_liter) {
      toast.error("Vehicle, fuel date, liters aur cost per liter required hain.");
      return;
    }

    const litersNum = Number(form.liters);
    const rateNum = Number(form.cost_per_liter);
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
      toast.success("Fuel log saved");
      setForm(initialFuelLog);
      await loadData();
    } catch (error) {
      toast.error(error.response?.data?.message || "Fuel log create karne mein error aaya.");
    } finally {
      setSaving(false);
    }
  };

  const resolveVehicleNumber = (log) => {
    if (log.vehicle_id?.vehicle_number) return log.vehicle_id.vehicle_number;
    if (log.vehicle_number) return log.vehicle_number;
    const matched = vehicles.find((v) => String(v.id || v._id) === String(log.vehicle_id?._id || log.vehicle_id?.id || log.vehicle_id));
    return matched?.vehicle_number || "—";
  };

  return (
    <div className="min-h-screen bg-orange-50/30 p-4 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="rounded-3xl bg-white border border-orange-100 p-6 shadow-sm">
          <h1 className="text-2xl font-semibold text-slate-900">Fuel Logs</h1>
          <p className="mt-2 text-sm text-slate-500">
            Record fuel fills and track consumption for each vehicle.
          </p>
        </div>

        <div className="grid gap-6 xl:grid-cols-[1.2fr_1fr]">
          <div className="rounded-3xl bg-white border border-slate-200 p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900">Add Fuel Log</h2>
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-2 text-sm text-slate-700">
                  Vehicle
                  <select
                    value={form.vehicle_id}
                    onChange={(e) => setForm((prev) => ({ ...prev, vehicle_id: e.target.value }))}
                    className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500/30"
                  >
                    <option value="">Select vehicle</option>
                    {vehicles.map((vehicle) => (
                      <option key={vehicle.id} value={vehicle.id}>
                        {vehicle.vehicle_number}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-2 text-sm text-slate-700">
                  Fuel Date
                  <input
                    type="date"
                    value={form.fuel_date}
                    onChange={(e) => setForm((prev) => ({ ...prev, fuel_date: e.target.value }))}
                    className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500/30"
                  />
                </label>
                <label className="space-y-2 text-sm text-slate-700">
                  Liters
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.liters}
                    onChange={(e) => updateCostField("liters", e.target.value)}
                    placeholder="Liters"
                    className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500/30"
                  />
                </label>
                <label className="space-y-2 text-sm text-slate-700">
                  Cost per Liter (₹)
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.cost_per_liter}
                    onChange={(e) => updateCostField("cost_per_liter", e.target.value)}
                    placeholder="₹ / L"
                    className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500/30"
                  />
                </label>
                <label className="space-y-2 text-sm text-slate-700">
                  Total Cost (₹)
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.total_cost}
                    onChange={(e) => setForm((prev) => ({ ...prev, total_cost: e.target.value }))}
                    placeholder="₹"
                    className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500/30"
                  />
                </label>
                <label className="space-y-2 text-sm text-slate-700">
                  Odometer Reading (km)
                  <input
                    type="number"
                    min="0"
                    value={form.odometer_reading}
                    onChange={(e) => setForm((prev) => ({ ...prev, odometer_reading: e.target.value }))}
                    placeholder="km"
                    className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500/30"
                  />
                </label>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 items-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex h-12 items-center justify-center rounded-2xl bg-[#F7941D] px-6 text-sm font-semibold text-white transition hover:bg-[#d87a03] disabled:cursor-not-allowed disabled:bg-orange-200"
                >
                  {saving ? "Saving..." : "Add Fuel Log"}
                </button>
              </div>
            </form>
          </div>

          <div className="rounded-3xl bg-white border border-slate-200 p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900">Fuel Log History</h2>
            <div className="mt-6 overflow-x-auto">
              <table className="min-w-full text-left text-sm text-slate-700">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="px-4 py-3">Vehicle</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Liters</th>
                    <th className="px-4 py-3">Cost/L</th>
                    <th className="px-4 py-3">Total Cost</th>
                    <th className="px-4 py-3">Odometer</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                        Loading fuel logs...
                      </td>
                    </tr>
                  ) : logs.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                        Koi fuel log nahi mila.
                      </td>
                    </tr>
                  ) : (
                    logs.map((log) => (
                      <tr key={log.id} className="hover:bg-slate-50 transition-colors">
                        <td className="px-4 py-4">{resolveVehicleNumber(log)}</td>
                        <td className="px-4 py-4">{log.fuel_date ? new Date(log.fuel_date).toLocaleDateString("en-IN") : "—"}</td>
                        <td className="px-4 py-4">{log.liters ?? "—"}</td>
                        <td className="px-4 py-4">{log.cost_per_liter != null ? `₹${log.cost_per_liter}` : "—"}</td>
                        <td className="px-4 py-4">{log.total_cost != null ? `₹${log.total_cost}` : "—"}</td>
                        <td className="px-4 py-4">{log.odometer_reading ?? "—"}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
