import { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  Download,
  ExternalLink,
  FileCheck2,
  Info,
  Navigation,
  RefreshCw,
  Search,
  Truck,
  Upload,
  X,
} from "lucide-react";
import toast from "react-hot-toast";
import { getDeliveries, getPodFile, submitPod, updateDeliveryStatus } from "../services/api.js/podService";
import { getShipments } from "../services/api.js/shipmentService";
import { formatDisplayDate } from "../utils/formatters.js";
import { normalizeRole } from "../utils/roleAccess.js";

const pretty = (status) =>
  String(status || "")
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

const podFilePrefix = "/api/pod/files/";
const podStatuses = new Set(["OUT_FOR_DELIVERY", "DELIVERED", "POD_UPLOADED", "COMPLETED"]);

const getPodFilename = (value) => {
  const reference = String(value || "");
  if (!reference.startsWith(podFilePrefix)) return null;
  try {
    return decodeURIComponent(reference.slice(podFilePrefix.length));
  } catch {
    return null;
  }
};

const isValidExternalPodUrl = (value) => {
  try {
    const parsed = new URL(String(value || "").trim());
    return ["http:", "https:"].includes(parsed.protocol);
  } catch {
    return false;
  }
};

const isViewablePod = (value) => Boolean(getPodFilename(value) || isValidExternalPodUrl(value));
const allowedPodTypes = ["application/pdf", "image/jpeg", "image/png", "image/webp"];

const statusTone = {
  OUT_FOR_DELIVERY: "border-purple-200 bg-purple-50 text-purple-700",
  DELIVERED: "border-blue-200 bg-blue-50 text-blue-700",
  POD_UPLOADED: "border-teal-200 bg-teal-50 text-teal-700",
  COMPLETED: "border-emerald-200 bg-emerald-50 text-emerald-700",
};

export default function PodDeliveries() {
  const navigate = useNavigate();
  const role = useMemo(() => {
    try {
      return normalizeRole(JSON.parse(localStorage.getItem("user") || "null")?.role || "");
    } catch {
      return "";
    }
  }, []);
  const isDriver = role === "driver";
  const isCustomer = role === "customer";
  const isSuperAdmin = role === "super_admin";

  const [rows, setRows] = useState([]);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("ALL");
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState({ pod_file: null, remarks: "" });
  const [loading, setLoading] = useState(true);
  const [actionId, setActionId] = useState(null);
  const [viewingId, setViewingId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      if (isCustomer) {
        const res = await getShipments({ limit: 200 });
        const list = res.data || res.shipments || [];
        const mapped = list
          .filter((s) => podStatuses.has(String(s.current_status || "").toUpperCase()))
          .map((s) => ({
            shipment_id: s.id || s._id,
            id: s.id || s._id,
            shipment_number: s.shipment_number,
            tracking_number: s.tracking_number,
            origin: s.origin,
            destination: s.destination,
            current_status: s.current_status,
            expected_delivery_date: s.expected_delivery_date,
            pod_url: s.pod_url,
            pod_uploaded_at: s.pod_uploaded_at,
            vehicle_number: s.Vehicle?.vehicle_number || s.vehicle_number || null,
            driver_name: s.Driver?.name || s.driver_name || null,
          }));
        setRows(mapped);
        return;
      }

      const result = await getDeliveries();
      setRows(result.data || []);
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to load deliveries.");
    } finally {
      setLoading(false);
    }
  }, [isCustomer]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (isCustomer || !selected) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (event) => {
      if (event.key === "Escape" && actionId !== selected.shipment_id) {
        setSelected(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [actionId, isCustomer, selected]);

  const visible = useMemo(
    () =>
      rows.filter((row) => {
        const text = `${row.shipment_number || ""} ${row.tracking_number || ""} ${row.vehicle_number || ""} ${row.driver_name || ""} ${row.destination || ""}`.toLowerCase();
        const matchesFilter =
          filter === "ALL"
            ? true
            : filter === "PENDING_POD"
              ? row.current_status === "DELIVERED" && !isViewablePod(row.pod_url)
              : row.current_status === filter;
        return text.includes(query.toLowerCase()) && matchesFilter;
      }),
    [rows, query, filter]
  );

  const openPod = (row) => {
    if (isCustomer) return;
    setSelected(row);
    setForm({ pod_file: null, remarks: "" });
  };

  const savePod = async (event) => {
    event.preventDefault();
    if (isCustomer) return;
    if (!form.pod_file) return toast.error("Please select a POD image or PDF file.");
    if (!allowedPodTypes.includes(form.pod_file.type)) {
      return toast.error("Only PDF, JPG, PNG, or WEBP files are allowed.");
    }
    if (form.pod_file.size > 10 * 1024 * 1024) {
      return toast.error("POD file must be 10 MB or smaller.");
    }

    setActionId(selected.shipment_id);
    try {
      await submitPod(selected.shipment_id, form);
      toast.success("POD uploaded. You can now mark the shipment as complete.");
      setSelected(null);
      await load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to submit POD.");
    } finally {
      setActionId(null);
    }
  };

  const viewPod = async (row, downloadOnly = false) => {
    if (isValidExternalPodUrl(row.pod_url)) {
      if (downloadOnly) {
        const anchor = document.createElement("a");
        anchor.href = row.pod_url;
        anchor.download = `POD-${row.shipment_number || row.shipment_id}`;
        anchor.target = "_blank";
        anchor.rel = "noopener noreferrer";
        anchor.click();
      } else {
        window.open(row.pod_url, "_blank", "noopener,noreferrer");
      }
      return;
    }

    const filename = getPodFilename(row.pod_url);
    if (!filename) return toast.error("No valid POD file is available.");
    const viewer = !downloadOnly ? window.open("", "_blank") : null;
    setViewingId(row.shipment_id);
    try {
      const blob = await getPodFile(filename);
      const objectUrl = URL.createObjectURL(blob);
      if (downloadOnly || !viewer) {
        const anchor = document.createElement("a");
        anchor.href = objectUrl;
        anchor.download = `POD-${row.shipment_number || filename}`;
        if (!downloadOnly) {
          anchor.target = "_blank";
          anchor.rel = "noopener noreferrer";
        }
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();
      } else {
        viewer.opener = null;
        viewer.location.replace(objectUrl);
      }
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60000);
    } catch (error) {
      viewer?.close();
      toast.error(error.response?.data?.message || "Failed to open POD file.");
    } finally {
      setViewingId(null);
    }
  };

  const moveNext = async (row, status) => {
    if (isCustomer) return;
    setActionId(row.shipment_id);
    try {
      await updateDeliveryStatus(row.shipment_id, { status });
      toast.success(
        status === "COMPLETED"
          ? "Delivery completed and fleet released."
          : "Shipment marked as delivered. Upload POD next."
      );
      await load();
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to update delivery status.");
    } finally {
      setActionId(null);
    }
  };

  const cards = [
    {
      label: isCustomer ? "Out for Delivery" : "Mark Delivered",
      description: "Deliveries arriving at destination",
      value: rows.filter((row) => row.current_status === "OUT_FOR_DELIVERY").length,
      filter: "OUT_FOR_DELIVERY",
      icon: Truck,
      tone: "bg-violet-50 text-violet-600",
    },
    {
      label: isCustomer ? "Delivered" : "Upload POD",
      description: "Pending proof of delivery upload",
      value: rows.filter((row) => row.current_status === "DELIVERED" && !isViewablePod(row.pod_url)).length,
      filter: isCustomer ? "DELIVERED" : "PENDING_POD",
      icon: Upload,
      tone: "bg-orange-50 text-orange-600",
    },
    {
      label: isCustomer ? "POD Uploaded" : "Ready to Complete",
      description: "POD uploaded, closure pending",
      value: rows.filter((row) => row.current_status === "POD_UPLOADED").length,
      filter: "POD_UPLOADED",
      icon: FileCheck2,
      tone: "bg-teal-50 text-teal-600",
    },
    {
      label: "Completed",
      description: "Trip closed and delivery finalized",
      value: rows.filter((row) => row.current_status === "COMPLETED").length,
      filter: "COMPLETED",
      icon: CheckCircle2,
      tone: "bg-emerald-50 text-emerald-600",
    },
  ];

  const workflow = [
    { number: 1, title: "Out for Delivery", description: "The driver marks the shipment Out for Delivery from Live Tracking." },
    { number: 2, title: "Mark Delivered", description: "Confirm delivery once the parcel is handed over at destination." },
    { number: 3, title: "Upload POD", description: "Upload the signed receipt, delivery photo, or PDF document." },
    { number: 4, title: "Complete", description: "Closes the trip, releases the fleet, and enables invoicing." },
  ];

  const actionFor = (row) => {
    if (isCustomer) {
      if (row.current_status === "COMPLETED") {
        return (
          <span className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-semibold text-emerald-600">
            <CheckCircle2 size={14} /> Completed
          </span>
        );
      }
      return <span className="whitespace-nowrap text-xs font-medium text-slate-400">Read-only</span>;
    }

    const busy = actionId === row.shipment_id;
    if (row.current_status === "OUT_FOR_DELIVERY") {
      return (
        <button
          disabled={busy}
          onClick={() => moveNext(row, "DELIVERED")}
          className="whitespace-nowrap rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {busy ? "Updating..." : "Mark Delivered"}
        </button>
      );
    }
    if (row.current_status === "DELIVERED") {
      return (
        <button
          disabled={busy}
          onClick={() => openPod(row)}
          className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg bg-orange-500 px-3 py-2 text-xs font-semibold text-white hover:bg-orange-600 disabled:opacity-50"
        >
          <Upload size={13} /> Upload POD
        </button>
      );
    }
    if (row.current_status === "POD_UPLOADED" && !isViewablePod(row.pod_url)) {
      return (
        <button
          disabled={busy}
          onClick={() => openPod(row)}
          className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
        >
          <Upload size={13} /> Upload POD File
        </button>
      );
    }
    if (row.current_status === "POD_UPLOADED") {
      return (
        <button
          disabled={busy}
          onClick={() => moveNext(row, "COMPLETED")}
          className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
        >
          <CheckCircle2 size={13} /> {busy ? "Completing..." : "Complete"}
        </button>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-semibold text-emerald-600">
        <CheckCircle2 size={14} /> Closed
      </span>
    );
  };

  return (
    <div className="min-h-full bg-slate-50 p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-[1600px] space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-orange-500">
            {isCustomer ? "Delivery Records" : "Step 5 · Final Delivery"}
          </p>
          <h1 className="mt-1.5 text-3xl font-bold tracking-tight text-slate-900">
            {isCustomer ? "Proof of Delivery (POD)" : "Delivery Closure & POD"}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {isCustomer
              ? "View and download signed proof of delivery documents for your shipments."
              : "Confirm deliveries, store proof of delivery, and close trips."}
          </p>
        </div>
        <button
          type="button"
          onClick={load}
          className="inline-flex items-center gap-2 self-start rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-600 focus:outline-none focus:ring-4 focus:ring-orange-100"
        >
          <RefreshCw size={15} /> Refresh
        </button>
      </div>

      {!isCustomer ? (
        <section className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="mb-4">
            <h2 className="font-semibold text-slate-900">How this workflow works</h2>
            <p className="mt-0.5 text-sm text-slate-500">
              Each shipment progresses left-to-right through these four stages to closure.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
            {workflow.map((step, index) => (
              <div key={step.number} className="relative rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <div className="mb-3 flex items-center justify-between">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-500 text-sm font-bold tabular-nums text-white">
                    {step.number}
                  </span>
                  {index < workflow.length - 1 && <ArrowRight size={17} className="hidden text-slate-300 md:block" />}
                </div>
                <h3 className="text-sm font-semibold text-slate-800">{step.title}</h3>
                <p className="mt-1 text-xs leading-5 text-slate-500">{step.description}</p>
              </div>
            ))}
          </div>
          <div className="mt-4 flex flex-col gap-3 rounded-xl border border-blue-200 bg-blue-50/80 px-4 py-3.5 text-sm text-blue-800 sm:flex-row sm:items-center sm:justify-between">
            <span className="flex items-start gap-2.5">
              <Info className="mt-0.5 shrink-0 text-blue-600" size={16} />
              <span>
                Shipments appear here once marked <strong>Out for Delivery</strong> in Live Tracking.
              </span>
            </span>
            <button
              type="button"
              onClick={() => navigate("/dashboard/operations/live-tracking")}
              className="inline-flex shrink-0 items-center gap-2 self-start rounded-lg bg-blue-700 px-3 py-2 text-xs font-semibold text-white transition hover:bg-blue-800"
            >
              Open Live Tracking <ArrowRight size={13} />
            </button>
          </div>
        </section>
      ) : (
        <div className="flex flex-col gap-3 rounded-2xl border border-blue-200 bg-blue-50/80 px-4 py-3.5 text-sm text-blue-800 sm:flex-row sm:items-center sm:justify-between">
          <span className="flex items-start gap-2.5">
            <Info className="mt-0.5 shrink-0 text-blue-600" size={16} />
            <span>
              Proof of Delivery documents become available to view and download as soon as your delivery is signed and uploaded.
            </span>
          </span>
          <button
            type="button"
            onClick={() => navigate("/dashboard/tracking")}
            className="inline-flex shrink-0 items-center gap-2 self-start rounded-lg bg-blue-700 px-3 py-2 text-xs font-semibold text-white transition hover:bg-blue-800"
          >
            Track Shipments <ArrowRight size={13} />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              type="button"
              aria-pressed={filter === card.filter}
              onClick={() => setFilter((current) => (current === card.filter ? "ALL" : card.filter))}
              className={`rounded-2xl border bg-white p-4 text-left transition ${
                filter === card.filter ? "border-orange-400 ring-2 ring-orange-100" : "border-slate-200 hover:border-slate-300"
              }`}
              key={card.label}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-2xl font-bold tabular-nums tracking-tight text-slate-900">{card.value}</div>
                  <div className="mt-1 text-xs font-semibold uppercase tracking-wide text-slate-600">{card.label}</div>
                  <p className="mt-1 text-xs leading-5 text-slate-500">{card.description}</p>
                </div>
                <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${card.tone}`}>
                  <Icon size={19} />
                </span>
              </div>
            </button>
          );
        })}
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-3 md:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={17} />
          <input
            className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pl-10 pr-4 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-orange-300 focus:bg-white"
            placeholder="Search shipment, vehicle, or driver..."
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
        <select
          className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 outline-none transition focus:border-orange-300 md:w-auto md:min-w-44"
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
        >
          <option value="ALL">All deliveries</option>
          <option value="OUT_FOR_DELIVERY">Out for Delivery</option>
          {!isCustomer && <option value="PENDING_POD">Pending POD Upload</option>}
          <option value="DELIVERED">Delivered</option>
          <option value="POD_UPLOADED">POD Uploaded</option>
          <option value="COMPLETED">Completed</option>
        </select>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div tabIndex={0} role="region" aria-label="Deliveries and proof of delivery table" className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-sm">
            <thead className="border-b border-slate-200 bg-slate-50/80">
              <tr>
                {["Shipment", "Route", "Vehicle / Driver", "Expected", "Status", "POD", ...(isCustomer ? [] : ["Next Action"])].map(
                  (heading) => (
                    <th
                      className="whitespace-nowrap px-5 py-4 text-left text-xs font-semibold uppercase tracking-wide text-slate-500"
                      key={heading}
                    >
                      {heading}
                    </th>
                  )
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={isCustomer ? 6 : 7} className="px-5 py-16 text-center">
                    <span className="inline-flex items-center gap-2 text-sm font-medium text-slate-500">
                      <RefreshCw className="animate-spin text-orange-500" size={17} /> Loading deliveries...
                    </span>
                  </td>
                </tr>
              ) : visible.length === 0 ? (
                <tr>
                  <td colSpan={isCustomer ? 6 : 7} className="p-8">
                    <div className="mx-auto flex max-w-lg flex-col items-center py-6 text-center">
                      <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-orange-200 bg-orange-50 text-orange-500">
                        <Truck size={26} />
                      </span>
                      <h3 className="mt-4 text-lg font-semibold text-slate-800">
                        {rows.length ? "No deliveries match this filter" : "No shipments pending delivery closure"}
                      </h3>
                      <p className="mt-2 text-sm leading-6 text-slate-500">
                        {rows.length
                          ? "Select All Deliveries or choose another status card to view records."
                          : isCustomer
                            ? "Shipments that are Out for Delivery or Delivered will appear here with their POD documents."
                            : "Once a shipment is assigned, accepted by the driver, and marked Out for Delivery in Live Tracking, it will appear here automatically."}
                      </p>
                      <div className="mt-5 flex flex-wrap justify-center gap-3">
                        <button
                          type="button"
                          onClick={() => navigate(isCustomer ? "/dashboard/tracking" : "/dashboard/operations/live-tracking")}
                          className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-orange-600"
                        >
                          <Navigation size={15} /> {isCustomer ? "Track Shipments" : "Live Tracking"}
                        </button>
                        {!isCustomer && (
                          <button
                            type="button"
                            onClick={() => navigate(isDriver ? "/dashboard/operations/assignments" : isSuperAdmin ? "/dashboard/admin-shipments" : "/dashboard/organization/shipments/all")}
                            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-100 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-200"
                          >
                            {isDriver ? "My Assignments" : "View Shipments"} <ArrowRight size={14} />
                          </button>
                        )}
                        {rows.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setFilter("ALL")}
                            className="rounded-lg px-4 py-2.5 text-sm font-semibold text-blue-600 hover:bg-blue-50"
                          >
                            Clear Filter
                          </button>
                        )}
                      </div>
                    </div>
                  </td>
                </tr>
              ) : (
                visible.map((row) => {
                  const hasValidPod = isViewablePod(row.pod_url);
                  return (
                    <tr className="text-slate-700 transition hover:bg-slate-50/70" key={row.shipment_id}>
                      <td className="px-5 py-4">
                        <div className="font-semibold tabular-nums text-slate-900">{row.shipment_number}</div>
                        <div className="mt-0.5 text-xs tabular-nums text-slate-500">
                          {row.tracking_number || "No tracking number"}
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <div>{row.origin || "—"}</div>
                        <div className="mt-0.5 text-xs text-slate-500">to {row.destination || "—"}</div>
                      </td>
                      <td className="px-5 py-4">
                        <div className="font-medium text-slate-800">{row.vehicle_number || "Unassigned"}</div>
                        <div className="mt-0.5 text-xs text-slate-500">{row.driver_name || "No driver"}</div>
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 tabular-nums">{formatDisplayDate(row.expected_delivery_date)}</td>
                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${statusTone[row.current_status] || "border-slate-200 bg-slate-100 text-slate-700"}`}
                        >
                          {pretty(row.current_status)}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        {hasValidPod ? (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={viewingId === row.shipment_id}
                              onClick={() => viewPod(row, false)}
                              className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100 disabled:opacity-50"
                            >
                              {viewingId === row.shipment_id ? "Opening..." : "View POD"} <ExternalLink size={12} />
                            </button>
                            <button
                              type="button"
                              disabled={viewingId === row.shipment_id}
                              onClick={() => viewPod(row, true)}
                              title="Download POD"
                              className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                            >
                              <Download size={12} /> Download
                            </button>
                          </div>
                        ) : !isCustomer && row.current_status === "POD_UPLOADED" ? (
                          <button type="button" onClick={() => openPod(row)} className="whitespace-nowrap text-xs font-semibold text-red-600 hover:underline">
                            Upload valid file
                          </button>
                        ) : (
                          <span className="whitespace-nowrap text-slate-400">Not uploaded</span>
                        )}
                      </td>
                      {!isCustomer && <td className="px-5 py-4">{actionFor(row)}</td>}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
      </div>

      {!isCustomer &&
        selected &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-900/50 p-3 sm:p-5 backdrop-blur-[1px]"
            onClick={(event) => {
              if (event.target === event.currentTarget && actionId !== selected.shipment_id) {
                setSelected(null);
              }
            }}
          >
            <form
              role="dialog"
              aria-modal="true"
              aria-labelledby="upload-pod-title"
              onSubmit={savePod}
              className="max-h-[90dvh] w-full max-w-md space-y-4 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-orange-500">Proof of Delivery</p>
                  <h2 id="upload-pod-title" className="text-xl font-semibold text-slate-900">{selected.shipment_number}</h2>
                </div>
                <button
                  type="button"
                  disabled={actionId === selected.shipment_id}
                  onClick={() => setSelected(null)}
                  aria-label="Close upload POD modal"
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 disabled:opacity-50"
                >
                  <X size={20} />
                </button>
              </div>
              <label className="block text-sm font-medium text-slate-700">
                POD Photo / PDF *
                <input
                  required
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp"
                  className="mt-1 block w-full cursor-pointer rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 py-3 text-sm file:mr-3 file:rounded-md file:border-0 file:bg-orange-500 file:px-3 file:py-2 file:font-semibold file:text-white"
                  onChange={(event) => setForm((previous) => ({ ...previous, pod_file: event.target.files?.[0] || null }))}
                />
                <span className="mt-2 block text-xs font-normal text-slate-500">PDF, JPG, PNG, or WEBP — maximum 10 MB.</span>
                {form.pod_file && (
                  <span className="mt-2 block rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">
                    Selected: {form.pod_file.name} ({(form.pod_file.size / 1024 / 1024).toFixed(2)} MB)
                  </span>
                )}
              </label>
              <label className="block text-sm font-medium text-slate-700">
                Delivery remarks
                <textarea
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-orange-400"
                  rows="3"
                  value={form.remarks}
                  onChange={(event) => setForm((previous) => ({ ...previous, remarks: event.target.value }))}
                />
              </label>
              <p className="flex items-center gap-2 rounded-lg border border-teal-200 bg-teal-50 p-3 text-xs text-teal-700">
                <FileCheck2 size={15} /> Submitting automatically updates the status to POD Uploaded.
              </p>
              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  disabled={actionId === selected.shipment_id}
                  onClick={() => setSelected(null)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  disabled={!form.pod_file || actionId === selected.shipment_id}
                  className="rounded-lg bg-orange-500 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {actionId === selected.shipment_id ? "Uploading..." : "Upload POD"}
                </button>
              </div>
            </form>
          </div>,
          document.body
        )}
    </div>
  );
}
