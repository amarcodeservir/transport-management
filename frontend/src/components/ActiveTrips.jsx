import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { CalendarDays, MapPin, RefreshCw, Search, Truck, UserRound } from "lucide-react";
import { getTrips, updateTrip } from "../services/api.js/fleetService.js";

const TRIP_STATUS_ENUMS = [
  "ASSIGNED",
  "ACCEPTED",
  "PICKED_UP",
  "IN_TRANSIT",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "COMPLETED",
  "CANCELLED",
];

const ACTIVE_TRIP_FILTER_STATUSES = [
  "ASSIGNED",
  "ACCEPTED",
  "PICKED_UP",
  "IN_TRANSIT",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
];

const normalizeTripStatus = (value = "") => {
  const upper = String(value || "")
    .trim()
    .toUpperCase()
    .replace(/[\s-]+/g, "_");
  if (!upper || upper === "BOOKED" || upper === "PLANNED") return "ASSIGNED";
  if (upper === "IN_PROGRESS") return "IN_TRANSIT";
  return upper;
};

const statusLabel = (s) =>
  String(s || "")
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

const statusClass = (s) => {
  const norm = normalizeTripStatus(s);
  if (norm === "IN_TRANSIT") return "bg-amber-50 text-amber-700 border-amber-200";
  if (norm === "OUT_FOR_DELIVERY") return "bg-purple-50 text-purple-700 border-purple-200";
  if (norm === "DELIVERED" || norm === "COMPLETED") return "bg-emerald-50 text-emerald-700 border-emerald-200";
  if (norm === "CANCELLED") return "bg-red-50 text-red-700 border-red-200";
  return "bg-blue-50 text-blue-700 border-blue-200";
};

export default function ActiveTrips() {
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [updating, setUpdating] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const result = await getTrips({ active: true });
      setTrips(result?.data || []);
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to load active trips.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(
    () =>
      trips.filter((t) => {
        const q = search.toLowerCase().trim();
        const text = [
          t.trip_number,
          t.origin,
          t.destination,
          t.Vehicle?.vehicle_number,
          t.Driver?.name,
          t.Shipment?.shipment_number,
        ]
          .join(" ")
          .toLowerCase();
        const normalized = normalizeTripStatus(t.status);
        return (!q || text.includes(q)) && (!status || normalized === status);
      }),
    [trips, search, status],
  );

  const changeStatus = async (trip, nextStatus) => {
    setUpdating(trip.id);
    try {
      await updateTrip(trip.id, { status: nextStatus });
      toast.success(`Trip updated to ${statusLabel(nextStatus)}`);
      await load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to update trip.");
    } finally {
      setUpdating(null);
    }
  };

  const counts = {
    total: trips.length,
    assigned: trips.filter((t) => ["ASSIGNED", "ACCEPTED", "PICKED_UP"].includes(normalizeTripStatus(t.status))).length,
    transit: trips.filter((t) => normalizeTripStatus(t.status) === "IN_TRANSIT").length,
    delivery: trips.filter((t) => normalizeTripStatus(t.status) === "OUT_FOR_DELIVERY").length,
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 sm:p-6 lg:p-8">
      <div className="max-w-[1600px] mx-auto space-y-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Active Trips</h1>
            <p className="text-sm text-slate-500 mt-1">
              Monitor assigned vehicles, drivers, and live trip progress.
            </p>
          </div>
          <button
            type="button"
            onClick={load}
            className="self-start inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-sm font-semibold text-slate-600 hover:border-orange-200 hover:text-orange-600 cursor-pointer"
          >
            <RefreshCw size={16} /> Refresh
          </button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            ["All Active", counts.total],
            ["Assigned / Accepted", counts.assigned],
            ["In Transit", counts.transit],
            ["Out for Delivery", counts.delivery],
          ].map(([name, value]) => (
            <div key={name} className="rounded-2xl border border-slate-200 bg-white p-4">
              <p className="text-2xl font-bold text-slate-900 tabular-nums">{value}</p>
              <p className="text-xs uppercase tracking-wider text-slate-500 mt-1">{name}</p>
            </div>
          ))}
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search trip, shipment, vehicle, driver, or route..."
              className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:border-orange-400"
            />
          </div>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            aria-label="Filter trips by status"
            className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm bg-white"
          >
            <option value="">All active statuses</option>
            {ACTIVE_TRIP_FILTER_STATUSES.map((s) => (
              <option key={s} value={s}>
                {statusLabel(s)}
              </option>
            ))}
          </select>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  {["Trip / Shipment", "Vehicle", "Driver", "Route", "Start Date", "Status", "Action"].map((h) => (
                    <th key={h} className="px-5 py-3.5 text-xs uppercase tracking-wider text-slate-500">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan="7" className="py-16 text-center text-sm text-slate-500">
                      Loading active trips...
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="py-16 text-center text-sm text-slate-500">
                      No active trips found.
                    </td>
                  </tr>
                ) : (
                  filtered.map((t) => {
                    const currentEnumStatus = normalizeTripStatus(t.status);
                    return (
                      <tr key={t.id} className="hover:bg-slate-50">
                        <td className="px-5 py-4">
                          <p className="font-semibold text-sm text-slate-800 tabular-nums">{t.trip_number}</p>
                          <p className="text-xs text-slate-500 tabular-nums">
                            {t.Shipment?.shipment_number || (t.shipment_id ? `Shipment #${t.shipment_id}` : "Unlinked trip")}
                          </p>
                        </td>
                        <td className="px-5 py-4">
                          <p className="text-sm font-medium flex items-center gap-1.5 text-slate-900">
                            <Truck size={14} className="text-orange-500" />
                            {t.Vehicle?.vehicle_number || t.vehicle_id}
                          </p>
                        </td>
                        <td className="px-5 py-4">
                          <p className="text-sm font-medium flex items-center gap-1.5 text-slate-900">
                            <UserRound size={14} className="text-blue-500" />
                            {t.Driver?.name || t.driver_id}
                          </p>
                          <p className="text-xs text-slate-500 tabular-nums">{t.Driver?.mobile || ""}</p>
                        </td>
                        <td className="px-5 py-4">
                          <p className="text-sm text-slate-700 flex items-center gap-1">
                            <MapPin size={13} className="text-slate-400" />
                            {t.origin || "-"} → {t.destination || "-"}
                          </p>
                        </td>
                        <td className="px-5 py-4 text-sm text-slate-600 tabular-nums">
                          <span className="flex items-center gap-1">
                            <CalendarDays size={13} />
                            {t.start_date ? new Date(t.start_date).toLocaleDateString("en-IN") : "-"}
                          </span>
                        </td>
                        <td className="px-5 py-4">
                          <span className={`px-2.5 py-1 rounded-full border text-xs font-semibold ${statusClass(t.status)}`}>
                            {statusLabel(currentEnumStatus)}
                          </span>
                        </td>
                        <td className="px-5 py-4">
                          <select
                            disabled={updating === t.id}
                            aria-label={`Update status for trip ${t.trip_number}`}
                            value={currentEnumStatus}
                            onChange={(e) => changeStatus(t, e.target.value)}
                            className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium bg-white text-slate-800"
                          >
                            {TRIP_STATUS_ENUMS.map((enumVal) => (
                              <option key={enumVal} value={enumVal}>
                                {statusLabel(enumVal)}
                              </option>
                            ))}
                          </select>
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
    </div>
  );
}
