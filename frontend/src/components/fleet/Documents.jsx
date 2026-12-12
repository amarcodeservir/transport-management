import { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, FileCheck2, Search, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import {
  createVehicleDocument,
  deleteDocument,
  getVehicleDocuments,
  getVehicles,
} from "../../services/api.js/fleetService.js";
import { formatDisplayDate, getExpiryStatus } from "../../utils/formatters.js";

const initialDoc = {
  vehicle_id: "",
  document_type: "",
  document_number: "",
  issue_date: "",
  expiry_date: "",
  document_url: "",
};

const statusMeta = {
  EXPIRED: { label: "Expired", cls: "border-red-200 bg-red-50 text-red-700" },
  EXPIRING_SOON: { label: "Expiring Soon", cls: "border-amber-200 bg-amber-50 text-amber-700" },
  VALID: { label: "Valid", cls: "border-emerald-200 bg-emerald-50 text-emerald-700" },
  NONE: { label: "No Expiry", cls: "border-slate-200 bg-slate-50 text-slate-600" },
};

export default function Documents() {
  const [documents, setDocuments] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [pendingDelete, setPendingDelete] = useState(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [form, setForm] = useState(initialDoc);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [docsRes, vehiclesRes] = await Promise.all([getVehicleDocuments(), getVehicles()]);
      setDocuments(docsRes.data || []);
      setVehicles(vehiclesRes.data || []);
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to load vehicle documents.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const resolveVehicleNumber = useCallback(
    (doc) => {
      if (doc.vehicle_id?.vehicle_number) return doc.vehicle_id.vehicle_number;
      if (doc.vehicle_number) return doc.vehicle_number;
      const targetId = String(doc.vehicle_id?._id || doc.vehicle_id?.id || doc.vehicle_id || "");
      const matched = vehicles.find((v) => String(v.id || v._id) === targetId);
      return matched?.vehicle_number || "—";
    },
    [vehicles]
  );

  const filteredDocuments = useMemo(() => {
    const q = query.trim().toLowerCase();
    return documents.filter((doc) => {
      const vehicleNo = resolveVehicleNumber(doc);
      const docStatus = getExpiryStatus(doc.expiry_date);
      const matchesStatus = statusFilter === "ALL" || docStatus === statusFilter;
      const matchesQuery =
        !q ||
        `${vehicleNo} ${doc.document_type || ""} ${doc.document_number || ""}`.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [documents, query, statusFilter, resolveVehicleNumber]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!form.vehicle_id || !form.document_type.trim() || !form.document_number.trim() || !form.expiry_date) {
      toast.error("Vehicle, document type, document number, and expiry date are required.");
      return;
    }
    if (form.issue_date && form.expiry_date < form.issue_date) {
      toast.error("Expiry date cannot be earlier than issue date.");
      return;
    }

    setSaving(true);
    try {
      await createVehicleDocument({
        vehicle_id: form.vehicle_id,
        document_type: form.document_type.trim(),
        document_number: form.document_number.trim(),
        issue_date: form.issue_date || null,
        expiry_date: form.expiry_date,
        document_url: form.document_url.trim() || null,
      });
      toast.success("Document added successfully.");
      setForm(initialDoc);
      await loadData();
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to add vehicle document.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await deleteDocument(pendingDelete.id || pendingDelete._id);
      toast.success("Document deleted.");
      setPendingDelete(null);
      await loadData();
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to delete document.");
    } finally {
      setDeleting(false);
    }
  };

  const previewStatus = form.expiry_date ? statusMeta[getExpiryStatus(form.expiry_date)] : null;

  return (
    <div className="min-h-full bg-slate-50 p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-[1600px] space-y-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-orange-500">Compliance</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Vehicle Documents</h1>
          <p className="mt-1 text-sm text-slate-500">
            Store and monitor vehicle documents including permits, insurance, and fitness certificates.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,0.95fr)_minmax(0,1.45fr)]">
          <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="text-lg font-bold text-slate-900">Add Document</h2>
            <p className="mt-0.5 text-xs text-slate-500">Status is computed automatically from the expiry date.</p>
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
                  <span>Document Type *</span>
                  <input
                    required
                    list="vehicle-doc-types"
                    value={form.document_type}
                    onChange={(e) => setForm((prev) => ({ ...prev, document_type: e.target.value }))}
                    placeholder="Permit / Insurance / Fitness"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-orange-500"
                  />
                  <datalist id="vehicle-doc-types">
                    <option value="Insurance" />
                    <option value="National Permit" />
                    <option value="Fitness Certificate" />
                    <option value="PUC" />
                    <option value="Registration Certificate" />
                  </datalist>
                </label>
                <label className="space-y-1.5 text-sm font-medium text-slate-700">
                  <span>Document Number *</span>
                  <input
                    required
                    value={form.document_number}
                    onChange={(e) => setForm((prev) => ({ ...prev, document_number: e.target.value }))}
                    placeholder="DOC-2345"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-orange-500"
                  />
                </label>
                <label className="space-y-1.5 text-sm font-medium text-slate-700">
                  <span>Issue Date</span>
                  <input
                    type="date"
                    value={form.issue_date}
                    onChange={(e) => setForm((prev) => ({ ...prev, issue_date: e.target.value }))}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm tabular-nums text-slate-900 outline-none focus:border-orange-500"
                  />
                </label>
                <label className="space-y-1.5 text-sm font-medium text-slate-700">
                  <span>Expiry Date *</span>
                  <input
                    required
                    type="date"
                    value={form.expiry_date}
                    onChange={(e) => setForm((prev) => ({ ...prev, expiry_date: e.target.value }))}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm tabular-nums text-slate-900 outline-none focus:border-orange-500"
                  />
                </label>
                <div className="space-y-1.5 text-sm font-medium text-slate-700">
                  <span>Computed Status</span>
                  <div className="flex h-[42px] items-center rounded-xl border border-slate-200 bg-slate-50 px-3.5">
                    {previewStatus ? (
                      <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${previewStatus.cls}`}>
                        {previewStatus.label}
                      </span>
                    ) : (
                      <span className="text-xs text-slate-400">Select an expiry date</span>
                    )}
                  </div>
                </div>
                <label className="space-y-1.5 text-sm font-medium text-slate-700 sm:col-span-2">
                  <span>Document URL (Optional)</span>
                  <input
                    type="url"
                    value={form.document_url}
                    onChange={(e) => setForm((prev) => ({ ...prev, document_url: e.target.value }))}
                    placeholder="https://..."
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-orange-500"
                  />
                </label>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="inline-flex h-11 w-full items-center justify-center rounded-xl bg-[#F7941D] px-6 text-sm font-semibold text-white transition hover:bg-[#d87a03] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
              >
                {saving ? "Saving..." : "Add Document"}
              </button>
            </form>
          </div>

          <div className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Document Register</h2>
                <p className="mt-0.5 text-xs tabular-nums text-slate-500">
                  Showing {filteredDocuments.length} of {documents.length} records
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
                  placeholder="Search vehicle, document type, or number..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-10 pr-3 text-sm text-slate-800 outline-none focus:border-orange-400 focus:bg-white"
                />
              </label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label="Filter documents by status"
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-orange-400 sm:w-auto sm:min-w-44"
              >
                <option value="ALL">All Statuses</option>
                <option value="VALID">Valid</option>
                <option value="EXPIRING_SOON">Expiring Soon</option>
                <option value="EXPIRED">Expired</option>
              </select>
            </div>

            <div tabIndex={0} role="region" aria-label="Vehicle documents table" className="mt-5 overflow-x-auto">
              <table className="min-w-full whitespace-nowrap text-left text-sm text-slate-700">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <th className="px-4 py-3">Vehicle</th>
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3">Number</th>
                    <th className="px-4 py-3">Expiry</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-10 text-center text-slate-400">
                        Loading documents...
                      </td>
                    </tr>
                  ) : filteredDocuments.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-12 text-center">
                        <div className="flex flex-col items-center">
                          <FileCheck2 size={22} className="text-slate-300" />
                          <p className="mt-2 text-sm font-medium text-slate-600">
                            {documents.length ? "No documents match your filters." : "No vehicle documents found."}
                          </p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filteredDocuments.map((doc) => {
                      const expiryKey = getExpiryStatus(doc.expiry_date);
                      const badge = statusMeta[expiryKey] || statusMeta.NONE;
                      return (
                        <tr key={doc.id || doc._id} className="transition-colors hover:bg-slate-50/70">
                          <td className="px-4 py-3.5 font-semibold text-slate-900">{resolveVehicleNumber(doc)}</td>
                          <td className="px-4 py-3.5 text-slate-700">{doc.document_type}</td>
                          <td className="px-4 py-3.5 tabular-nums text-slate-600">{doc.document_number || "—"}</td>
                          <td className="px-4 py-3.5 tabular-nums text-slate-600">{formatDisplayDate(doc.expiry_date)}</td>
                          <td className="px-4 py-3.5">
                            <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${badge.cls}`}>
                              {badge.label}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 text-right">
                            <button
                              type="button"
                              onClick={() => setPendingDelete(doc)}
                              className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-100"
                            >
                              <Trash2 size={12} /> Delete
                            </button>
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

      {pendingDelete &&
        createPortal(
          <div className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-slate-900/50 p-3 sm:p-5 backdrop-blur-[1px]">
            <div className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 text-center">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-red-200 bg-red-50 text-red-600">
                <AlertTriangle size={22} />
              </span>
              <h2 className="mt-4 text-lg font-bold text-slate-900">Delete document?</h2>
              <p className="mt-2 text-sm text-slate-500">
                <strong className="text-slate-700">{pendingDelete.document_type}</strong> ({pendingDelete.document_number || "No number"}) for{" "}
                <strong className="text-slate-700">{resolveVehicleNumber(pendingDelete)}</strong> will be permanently removed.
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
                  <Trash2 size={14} /> {deleting ? "Deleting..." : "Delete Document"}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
