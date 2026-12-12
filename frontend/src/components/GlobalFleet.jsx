import { useCallback, useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import toast from "react-hot-toast";
import { updateDriver, updateVehicle } from "../services/api.js/fleetService";
import { getGlobalFleet } from "../services/api.js/globalFleetService";
import { formatDisplayDate } from "../utils/formatters.js";

const FLEET_STATUSES = [
  "AVAILABLE",
  "ASSIGNED",
  "MAINTENANCE",
  "ON_LEAVE",
  "INACTIVE",
  "Booked",
  "Planned",
  "In Progress",
  "In Transit",
  "Completed",
  "Cancelled",
];

const pretty = (s) =>
  String(s || "")
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

export default function GlobalFleet() {
  const [data, setData] = useState({ vehicles: [], drivers: [], trips: [], organizations: [], summary: {} });
  const [tab, setTab] = useState("vehicles");
  const [filters, setFilters] = useState({ organization_id: "", status: "", search: "" });
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await getGlobalFleet(filters);
      setData(r.data || { vehicles: [], drivers: [], trips: [], organizations: [], summary: {} });
    } catch (e) {
      toast.error(e.response?.data?.message || "Failed to load global fleet.");
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    load();
  }, [load]);

  const changeStatus = async (kind, id, status) => {
    setUpdatingId(id);
    try {
      if (kind === "vehicle") await updateVehicle(id, { status });
      else await updateDriver(id, { status });
      toast.success("Fleet status updated.");
      await load();
    } catch (e) {
      toast.error(e.response?.data?.message || "Failed to update fleet status.");
    } finally {
      setUpdatingId(null);
    }
  };

  const s = data.summary || {};
  const cards = [
    ["Vehicles", s.vehicles || 0],
    ["Available Vehicles", s.available_vehicles || 0],
    ["Drivers", s.drivers || 0],
    ["Available Drivers", s.available_drivers || 0],
    ["Active Trips", s.active_trips || 0],
  ];

  return (
    <div className="min-h-full bg-slate-50 p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-[1600px] space-y-6">
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-orange-500">Super Admin Control</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">Global Fleet</h1>
          <p className="mt-1 text-sm text-slate-500">Manage vehicles, drivers, and trips across all organizations.</p>
        </div>
        <button
          type="button"
          onClick={load}
          disabled={loading}
          className="inline-flex items-center gap-2 self-start rounded-xl bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-600 disabled:opacity-60 md:self-auto"
        >
          <RefreshCw size={15} className={loading ? "animate-spin" : ""} /> Refresh
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {cards.map(([label, value]) => (
          <div key={label} className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="text-2xl font-bold tabular-nums text-slate-900">{value}</div>
            <div className="mt-1 text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</div>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 lg:flex-row">
        <input
          className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-2.5 text-sm outline-none focus:border-orange-400 focus:bg-white"
          placeholder="Search vehicle, driver, or trip..."
          value={filters.search}
          onChange={(e) => setFilters({ ...filters, search: e.target.value })}
        />
        <select
          className="w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm lg:w-auto lg:max-w-xs"
          value={filters.organization_id}
          onChange={(e) => setFilters({ ...filters, organization_id: e.target.value })}
        >
          <option value="">All organizations</option>
          {data.organizations.map((o) => (
            <option value={o.id} key={o.id}>
              {o.name} ({o.code})
            </option>
          ))}
        </select>
        <select
          className="w-full min-w-0 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm lg:w-auto"
          value={filters.status}
          onChange={(e) => setFilters({ ...filters, status: e.target.value })}
        >
          <option value="">All statuses</option>
          {FLEET_STATUSES.map((v) => (
            <option value={v} key={v}>
              {pretty(v)}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setTab("vehicles")}
          className={`rounded-xl px-5 py-2.5 text-sm font-semibold tabular-nums transition ${
            tab === "vehicles" ? "bg-slate-900 text-white" : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
          }`}
        >
          Vehicles ({data.vehicles.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("drivers")}
          className={`rounded-xl px-5 py-2.5 text-sm font-semibold tabular-nums transition ${
            tab === "drivers" ? "bg-slate-900 text-white" : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
          }`}
        >
          Drivers ({data.drivers.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("trips")}
          className={`rounded-xl px-5 py-2.5 text-sm font-semibold tabular-nums transition ${
            tab === "trips" ? "bg-slate-900 text-white" : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
          }`}
        >
          Trips ({data.trips.length})
        </button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        {loading ? (
          <div className="p-12 text-center text-sm text-slate-500">Loading fleet...</div>
        ) : tab === "vehicles" ? (
          data.vehicles.length === 0 ? (
            <div className="p-12 text-center text-sm text-slate-500">No vehicles found for the selected filters.</div>
          ) : (
            <div tabIndex={0} role="region" aria-label="Global vehicles table" className="overflow-x-auto">
              <table className="w-full min-w-[780px] whitespace-nowrap text-sm">
                <thead className="border-b border-slate-200 bg-slate-50/80">
                  <tr>
                    {["Vehicle", "Type", "Organization", "Capacity", "Compliance", "Status"].map((h) => (
                      <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-500" key={h}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.vehicles.map((v) => (
                    <tr className="transition hover:bg-slate-50/70" key={v.id}>
                      <td className="px-5 py-4 font-semibold text-slate-900">
                        {v.vehicle_number}
                        <div className="text-xs font-normal text-slate-500">
                          {[v.brand, v.model].filter(Boolean).join(" ") || "—"}
                        </div>
                      </td>
                      <td className="px-5 py-4 capitalize text-slate-700">{v.vehicle_type || "—"}</td>
                      <td className="px-5 py-4 text-slate-700">{v.organization_name || "Unassigned"}</td>
                      <td className="px-5 py-4 tabular-nums text-slate-700">
                        {v.capacity != null && String(v.capacity).trim() !== "" ? `${v.capacity} Tons` : "—"}
                      </td>
                      <td className="px-5 py-4 text-xs tabular-nums text-slate-600">
                        Insurance: {formatDisplayDate(v.insurance_expiry)}
                        <br />
                        Fitness: {formatDisplayDate(v.fitness_expiry)}
                      </td>
                      <td className="px-5 py-4">
                        <select
                          disabled={updatingId === v.id}
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-700 outline-none focus:border-orange-400 disabled:opacity-50"
                          value={v.status}
                          onChange={(e) => changeStatus("vehicle", v.id, e.target.value)}
                        >
                          <option value="AVAILABLE">AVAILABLE</option>
                          <option value="ASSIGNED">ASSIGNED</option>
                          <option value="MAINTENANCE">MAINTENANCE</option>
                          <option value="INACTIVE">INACTIVE</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : tab === "drivers" ? (
          data.drivers.length === 0 ? (
            <div className="p-12 text-center text-sm text-slate-500">No drivers found for the selected filters.</div>
          ) : (
            <div tabIndex={0} role="region" aria-label="Global drivers table" className="overflow-x-auto">
              <table className="w-full min-w-[780px] whitespace-nowrap text-sm">
                <thead className="border-b border-slate-200 bg-slate-50/80">
                  <tr>
                    {["Driver", "Mobile", "License", "Organization", "Expiry", "Status"].map((h) => (
                      <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-500" key={h}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.drivers.map((d) => (
                    <tr className="transition hover:bg-slate-50/70" key={d.id}>
                      <td className="px-5 py-4 font-semibold text-slate-900">{d.name}</td>
                      <td className="px-5 py-4 tabular-nums text-slate-700">{d.mobile}</td>
                      <td className="px-5 py-4 uppercase text-slate-700">{d.license_number}</td>
                      <td className="px-5 py-4 text-slate-700">{d.organization_name || "Unassigned"}</td>
                      <td className="px-5 py-4 tabular-nums text-slate-600">{formatDisplayDate(d.license_expiry)}</td>
                      <td className="px-5 py-4">
                        <select
                          disabled={updatingId === d.id}
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-700 outline-none focus:border-orange-400 disabled:opacity-50"
                          value={d.status}
                          onChange={(e) => changeStatus("driver", d.id, e.target.value)}
                        >
                          <option value="AVAILABLE">AVAILABLE</option>
                          <option value="ASSIGNED">ASSIGNED</option>
                          <option value="ON_LEAVE">ON_LEAVE</option>
                          <option value="INACTIVE">INACTIVE</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : data.trips.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-500">No trips found for the selected filters.</div>
        ) : (
          <div tabIndex={0} role="region" aria-label="Global trips table" className="overflow-x-auto">
            <table className="min-w-full whitespace-nowrap text-sm">
              <thead className="border-b border-slate-200 bg-slate-50/80">
                <tr>
                  {["Trip", "Organization", "Vehicle", "Driver", "Route", "Start Date", "Status"].map((h) => (
                    <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-500" key={h}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.trips.map((t) => (
                  <tr className="transition hover:bg-slate-50/70" key={t.id}>
                    <td className="px-5 py-4 font-semibold tabular-nums text-slate-900">{t.trip_number}</td>
                    <td className="px-5 py-4 text-slate-700">{t.organization_name || "Unassigned"}</td>
                    <td className="px-5 py-4 text-slate-700">{t.vehicle_number || "—"}</td>
                    <td className="px-5 py-4 text-slate-700">{t.driver_name || "—"}</td>
                    <td className="px-5 py-4 text-slate-700">
                      {t.origin || "—"} → {t.destination || "—"}
                    </td>
                    <td className="px-5 py-4 tabular-nums text-slate-600">{formatDisplayDate(t.start_date)}</td>
                    <td className="px-5 py-4">
                      <span className="inline-flex rounded-full border border-orange-200 bg-orange-50 px-2.5 py-0.5 text-xs font-semibold text-orange-700">
                        {pretty(t.status)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      </div>
    </div>
  );
}
