import { useCallback, useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import toast from "react-hot-toast";
import { getGlobalOperations } from "../services/api.js/globalOperationsService";
import { updateShipmentStatus } from "../services/api.js/shipmentService";
import { formatDisplayDate } from "../utils/formatters.js";

const FILTER_STATUSES = [
  "PENDING",
  "UNASSIGNED",
  "ASSIGNED",
  "IN_TRANSIT",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "POD_UPLOADED",
  "COMPLETED",
];

const ROW_STATUSES = [
  "PENDING",
  "UNASSIGNED",
  "ASSIGNED",
  "IN_TRANSIT",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "POD_UPLOADED",
  "COMPLETED",
  "CANCELLED",
];

const pretty = (s) =>
  String(s || "")
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

const referenceId = (value) => (typeof value === "object" && value !== null ? value.id || value._id || "—" : value || "—");

export default function GlobalOperations() {
  const [data, setData] = useState({ rows: [], organizations: [], summary: {} });
  const [filters, setFilters] = useState({ organization_id: "", status: "", search: "" });
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await getGlobalOperations(filters);
      setData(r.data || { rows: [], organizations: [], summary: {} });
    } catch (e) {
      toast.error(e.response?.data?.message || "Failed to load global operations.");
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    load();
  }, [load]);

  const setStatus = async (id, status) => {
    setUpdatingId(id);
    try {
      await updateShipmentStatus(id, status);
      toast.success("Shipment status updated.");
      await load();
    } catch (e) {
      toast.error(e.response?.data?.message || "Failed to update shipment status.");
    } finally {
      setUpdatingId(null);
    }
  };

  const s = data.summary || {};
  const cards = [
    ["All Shipments", s.total || 0],
    ["Pending", s.pending || 0],
    ["In Transit", s.in_transit || 0],
    ["Delivered", s.delivered || 0],
    ["Out for Delivery", s.out_for_delivery || 0],
  ];

  return (
    <div className="min-h-full bg-slate-50 p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-[1600px] space-y-6">
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-orange-500">Super Admin Control</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">Global Operations</h1>
          <p className="mt-1 text-sm text-slate-500">Monitor and manage shipment operations across all organizations.</p>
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
          placeholder="Search shipment, tracking, or organization..."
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
          {FILTER_STATUSES.map((v) => (
            <option value={v} key={v}>
              {pretty(v)}
            </option>
          ))}
        </select>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="border-b border-slate-100 p-5">
          <h2 className="font-bold text-slate-900">Shipment Control Center</h2>
          <p className="mt-0.5 text-xs text-slate-500">Global shipment statuses, organizations, routes, and assignments.</p>
        </div>
        <div tabIndex={0} role="region" aria-label="Global operations table" className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-sm">
            <thead className="border-b border-slate-200 bg-slate-50/80">
              <tr>
                {["Shipment", "Organization", "Route", "Vehicle / Driver", "Dates", "Status"].map((h) => (
                  <th className="whitespace-nowrap px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wide text-slate-500" key={h}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan="6" className="p-10 text-center text-slate-500">
                    Loading global operations...
                  </td>
                </tr>
              ) : data.rows.length === 0 ? (
                <tr>
                  <td colSpan="6" className="p-10 text-center text-slate-500">
                    No shipments found.
                  </td>
                </tr>
              ) : (
                data.rows.map((r) => (
                  <tr className="transition hover:bg-slate-50/70" key={r.id}>
                    <td className="px-5 py-4">
                      <div className="font-semibold tabular-nums text-slate-900">{r.shipment_number}</div>
                      <div className="text-xs tabular-nums text-slate-500">{r.tracking_number || "No tracking number"}</div>
                    </td>
                    <td className="px-5 py-4">
                      <div className="font-medium text-slate-800">
                        {r.organization_name || r.organization_id?.name || "Unassigned organization"}
                      </div>
                      <div className="text-xs tabular-nums text-slate-400">ID: {referenceId(r.organization_id)}</div>
                    </td>
                    <td className="px-5 py-4">
                      <div>{r.origin || "—"}</div>
                      <div className="text-xs text-slate-500">to {r.destination || "—"}</div>
                    </td>
                    <td className="px-5 py-4">
                      <div className="font-medium text-slate-800">{r.vehicle_number || "Unassigned"}</div>
                      <div className="text-xs text-slate-500">{r.driver_name || "No driver"}</div>
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 tabular-nums">
                      <div>Booked: {formatDisplayDate(r.booking_date)}</div>
                      <div className="text-xs text-slate-500">EDD: {formatDisplayDate(r.expected_delivery_date)}</div>
                    </td>
                    <td className="px-5 py-4">
                      <select
                        disabled={updatingId === r.id}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-700 outline-none focus:border-orange-400 disabled:opacity-50"
                        value={r.current_status || "PENDING"}
                        onChange={(e) => setStatus(r.id, e.target.value)}
                      >
                        {ROW_STATUSES.map((v) => (
                          <option value={v} key={v}>
                            {pretty(v)}
                          </option>
                        ))}
                      </select>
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
  );
}
