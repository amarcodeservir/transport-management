import { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, KeyRound, Pencil, Plus, Search, Trash2, Users, X } from "lucide-react";
import toast from "react-hot-toast";
import {
  createDriver,
  deleteDriver,
  getDrivers,
  linkDriverLogin,
  resetDriverPassword,
  updateDriver,
} from "../../services/api.js/fleetService.js";
import { formatDisplayDate, getExpiryStatus, toInputDate } from "../../utils/formatters.js";

const initialFormState = {
  name: "",
  mobile: "",
  email: "",
  password: "",
  license_number: "",
  license_expiry: "",
  address: "",
  joining_date: "",
  status: "AVAILABLE",
};

const statusClass = (status) => {
  const normalized = String(status || "").toUpperCase();
  if (normalized === "AVAILABLE") return "border-emerald-200 bg-emerald-50 text-emerald-700";
  if (normalized === "ASSIGNED") return "border-blue-200 bg-blue-50 text-blue-700";
  if (normalized === "ON_LEAVE") return "border-amber-200 bg-amber-50 text-amber-700";
  return "border-red-200 bg-red-50 text-red-700";
};

export default function Drivers() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingDriver, setEditingDriver] = useState(null);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [drivers, setDrivers] = useState([]);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [form, setForm] = useState(initialFormState);
  const [linkingDriver, setLinkingDriver] = useState(null);
  const [loginForm, setLoginForm] = useState({ email: "", password: "" });
  const [resettingDriver, setResettingDriver] = useState(null);
  const [resetForm, setResetForm] = useState({ password: "", confirmPassword: "" });

  const fetchDrivers = useCallback(async () => {
    setLoading(true);
    try {
      const response = await getDrivers();
      setDrivers(response.data || []);
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to load drivers.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDrivers();
  }, [fetchDrivers]);

  const filteredDrivers = useMemo(() => {
    const q = query.trim().toLowerCase();
    return drivers.filter((driver) => {
      const matchesQuery =
        !q ||
        `${driver.name || ""} ${driver.mobile || ""} ${driver.email || ""} ${driver.license_number || ""}`
          .toLowerCase()
          .includes(q);
      const normalizedStatus = String(driver.status || "AVAILABLE").toUpperCase();
      const matchesStatus = statusFilter === "ALL" || normalizedStatus === statusFilter;
      return matchesQuery && matchesStatus;
    });
  }, [drivers, query, statusFilter]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  };

  const openCreateModal = () => {
    setEditingDriver(null);
    setForm(initialFormState);
    setIsModalOpen(true);
  };

  const openEditModal = (driver) => {
    setEditingDriver(driver);
    setForm({
      name: driver.name || "",
      mobile: driver.mobile || "",
      email: driver.email || "",
      password: "",
      license_number: driver.license_number || "",
      license_expiry: toInputDate(driver.license_expiry),
      address: driver.address || "",
      joining_date: toInputDate(driver.joining_date),
      status: String(driver.status || "AVAILABLE").toUpperCase(),
    });
    setIsModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;
    setIsModalOpen(false);
    setEditingDriver(null);
    setForm(initialFormState);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!form.name.trim() || !form.mobile.trim() || !form.license_number.trim()) {
      toast.error("Name, contact number, and license number are required.");
      return;
    }

    if (!editingDriver) {
      if (!form.email.trim() || !form.password) {
        toast.error("Login email and temporary password are required for a new driver.");
        return;
      }
      if (form.password.length < 6) {
        toast.error("Password must be at least 6 characters.");
        return;
      }
    }

    setSaving(true);
    try {
      if (editingDriver) {
        await updateDriver(editingDriver.id || editingDriver._id, {
          name: form.name.trim(),
          mobile: form.mobile.trim(),
          license_number: form.license_number.trim().toUpperCase(),
          license_expiry: form.license_expiry || null,
          joining_date: form.joining_date || null,
          address: form.address.trim() || null,
          status: form.status,
        });
        toast.success("Driver updated successfully.");
      } else {
        await createDriver({
          ...form,
          name: form.name.trim(),
          mobile: form.mobile.trim(),
          email: form.email.trim(),
          license_number: form.license_number.trim().toUpperCase(),
          license_expiry: form.license_expiry || null,
          joining_date: form.joining_date || null,
          address: form.address.trim() || null,
        });
        toast.success("Driver and portal login created successfully.");
      }
      setForm(initialFormState);
      setEditingDriver(null);
      setIsModalOpen(false);
      await fetchDrivers();
    } catch (error) {
      toast.error(error.response?.data?.message || `Failed to ${editingDriver ? "update" : "create"} driver.`);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await deleteDriver(pendingDelete.id || pendingDelete._id);
      toast.success("Driver deleted successfully.");
      setPendingDelete(null);
      await fetchDrivers();
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to delete driver.");
    } finally {
      setDeleting(false);
    }
  };

  const handleLinkLogin = async (event) => {
    event.preventDefault();
    if (!loginForm.email || loginForm.password.length < 6) {
      toast.error("A valid email and a password of at least 6 characters are required.");
      return;
    }
    setSaving(true);
    try {
      await linkDriverLogin(linkingDriver.id || linkingDriver._id, loginForm);
      toast.success("Portal login linked to driver.");
      setLinkingDriver(null);
      setLoginForm({ email: "", password: "" });
      await fetchDrivers();
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to link driver login.");
    } finally {
      setSaving(false);
    }
  };

  const handleResetPassword = async (event) => {
    event.preventDefault();
    if (resetForm.password.length < 6) {
      toast.error("Password must be at least 6 characters.");
      return;
    }
    if (resetForm.password !== resetForm.confirmPassword) {
      toast.error("New password and confirm password do not match.");
      return;
    }

    setSaving(true);
    try {
      await resetDriverPassword(resettingDriver.id || resettingDriver._id, resetForm.password);
      toast.success("Driver temporary password has been reset.");
      setResettingDriver(null);
      setResetForm({ password: "", confirmPassword: "" });
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to reset driver password.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-full bg-slate-50 p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-[1600px] space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-orange-500">Step 1 · Fleet Setup</p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Drivers</h1>
            <p className="mt-0.5 text-sm text-slate-500">A secure portal login is created automatically for each driver.</p>
          </div>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 self-start rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-600 sm:self-auto"
          >
            <Plus size={16} /> Add Driver & Login
          </button>
        </div>

        <div className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800">
          Create a driver login here before assigning shipments. This account restricts the driver to their own assigned deliveries, live tracking, and POD actions.
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex flex-col gap-3 md:flex-row md:items-center">
            <label className="relative flex-1">
              <Search size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by driver name, mobile, email, or license number..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pl-10 pr-4 text-sm text-slate-800 outline-none transition focus:border-orange-400 focus:bg-white"
              />
            </label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by driver status"
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 outline-none focus:border-orange-400 md:w-auto md:min-w-44"
            >
              <option value="ALL">All Statuses</option>
              <option value="AVAILABLE">Available</option>
              <option value="ASSIGNED">Assigned</option>
              <option value="ON_LEAVE">On Leave</option>
              <option value="INACTIVE">Inactive</option>
            </select>
          </div>
          <div className="mt-3 flex items-center justify-between px-1 text-xs text-slate-500">
            <span className="tabular-nums">
              Showing {filteredDrivers.length} of {drivers.length} drivers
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
            <div className="p-16 text-center text-sm text-slate-400">Loading drivers...</div>
          ) : filteredDrivers.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-16 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-400">
                <Users size={22} />
              </span>
              <p className="mt-3 text-sm font-semibold text-slate-700">
                {drivers.length ? "No drivers match your filters" : "No drivers found"}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {drivers.length ? "Try clearing the search query or changing the status filter." : "Add your first driver to get started."}
              </p>
            </div>
          ) : (
            <div tabIndex={0} role="region" aria-label="Drivers table" className="overflow-x-auto">
              <table className="w-full min-w-[780px] whitespace-nowrap text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5">Driver</th>
                    <th className="px-5 py-3.5">Contact</th>
                    <th className="px-5 py-3.5">Login Email</th>
                    <th className="px-5 py-3.5">License</th>
                    <th className="px-5 py-3.5">Expiry</th>
                    <th className="px-5 py-3.5">Portal Login</th>
                    <th className="px-5 py-3.5">Availability</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredDrivers.map((driver) => {
                    const expiryStatus = getExpiryStatus(driver.license_expiry);
                    return (
                      <tr key={driver.id || driver._id} className="transition-colors hover:bg-slate-50/70">
                        <td className="px-5 py-4 font-semibold text-slate-900">{driver.name}</td>
                        <td className="px-5 py-4 tabular-nums text-slate-600">{driver.mobile}</td>
                        <td className="px-5 py-4 text-slate-600">
                          {driver.email || driver.login_email || (
                            <span className="text-slate-400">{driver.user_id ? "Email unavailable" : "Not created"}</span>
                          )}
                        </td>
                        <td className="px-5 py-4 font-medium uppercase text-slate-700">{driver.license_number}</td>
                        <td className="px-5 py-4 text-slate-600">
                          <div className="flex items-center gap-2">
                            <span className="tabular-nums">{formatDisplayDate(driver.license_expiry)}</span>
                            {expiryStatus === "EXPIRED" && (
                              <span className="rounded-full border border-red-200 bg-red-50 px-2 py-0.5 text-[11px] font-semibold text-red-700">
                                Expired
                              </span>
                            )}
                            {expiryStatus === "EXPIRING_SOON" && (
                              <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700">
                                Expiring Soon
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-5 py-4">
                          {driver.user_id ? (
                            <div className="flex items-center gap-2">
                              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                                <KeyRound size={12} /> Linked
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  setResettingDriver(driver);
                                  setResetForm({ password: "", confirmPassword: "" });
                                }}
                                className="rounded-lg border border-orange-200 bg-orange-50 px-2.5 py-1 text-xs font-semibold text-orange-700 hover:bg-orange-100"
                              >
                                Reset Password
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setLinkingDriver(driver);
                                setLoginForm({ email: "", password: "" });
                              }}
                              className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-100"
                            >
                              <KeyRound size={12} /> Create Login
                            </button>
                          )}
                        </td>
                        <td className="px-5 py-4">
                          <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusClass(driver.status)}`}>
                            {String(driver.status || "UNKNOWN").replaceAll("_", " ")}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditModal(driver)}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                            >
                              <Pencil size={13} /> Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => setPendingDelete(driver)}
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
                  <h2 className="text-lg font-bold text-slate-900">
                    {editingDriver ? "Edit Driver" : "Add Driver & Portal Login"}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {editingDriver ? "Update driver profile, license details, and availability." : "Share portal login credentials securely with the driver."}
                  </p>
                </div>
                <button type="button" onClick={closeModal} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
                  <X size={20} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-6">
                <form id="driverForm" onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <label className="text-sm font-medium text-slate-700">
                    Driver Name *
                    <input
                      name="name"
                      value={form.name}
                      onChange={handleChange}
                      required
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-orange-500"
                      placeholder="Ramesh Singh"
                    />
                  </label>
                  <label className="text-sm font-medium text-slate-700">
                    Contact Number *
                    <input
                      name="mobile"
                      value={form.mobile}
                      onChange={handleChange}
                      required
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm tabular-nums outline-none focus:border-orange-500"
                      placeholder="9876543210"
                    />
                  </label>
                  {!editingDriver && (
                    <>
                      <label className="text-sm font-medium text-slate-700">
                        Driver Login Email *
                        <input
                          type="email"
                          name="email"
                          value={form.email}
                          onChange={handleChange}
                          required
                          className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-orange-500"
                          placeholder="driver@company.com"
                        />
                      </label>
                      <label className="text-sm font-medium text-slate-700">
                        Temporary Password *
                        <input
                          type="password"
                          name="password"
                          value={form.password}
                          onChange={handleChange}
                          minLength={6}
                          required
                          className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-orange-500"
                          placeholder="Minimum 6 characters"
                        />
                      </label>
                    </>
                  )}
                  <label className="text-sm font-medium text-slate-700">
                    License Number *
                    <input
                      name="license_number"
                      value={form.license_number}
                      onChange={handleChange}
                      required
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm uppercase outline-none focus:border-orange-500"
                      placeholder="MH1220110001234"
                    />
                  </label>
                  <label className="text-sm font-medium text-slate-700">
                    License Expiry
                    <input
                      type="date"
                      name="license_expiry"
                      value={form.license_expiry}
                      onChange={handleChange}
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm tabular-nums outline-none focus:border-orange-500"
                    />
                  </label>
                  <label className="text-sm font-medium text-slate-700">
                    Joining Date
                    <input
                      type="date"
                      name="joining_date"
                      value={form.joining_date}
                      onChange={handleChange}
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm tabular-nums outline-none focus:border-orange-500"
                    />
                  </label>
                  <label className="text-sm font-medium text-slate-700">
                    Availability
                    <select
                      name="status"
                      value={form.status}
                      onChange={handleChange}
                      className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-orange-500"
                    >
                      <option value="AVAILABLE">Available</option>
                      <option value="ASSIGNED">Assigned</option>
                      <option value="ON_LEAVE">On Leave</option>
                      <option value="INACTIVE">Inactive</option>
                    </select>
                  </label>
                  <label className="text-sm font-medium text-slate-700 sm:col-span-2">
                    Address
                    <textarea
                      name="address"
                      value={form.address}
                      onChange={handleChange}
                      rows="3"
                      className="mt-1 w-full resize-none rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-orange-500"
                      placeholder="Full residential address"
                    />
                  </label>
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
                  form="driverForm"
                  disabled={saving}
                  className="rounded-xl bg-orange-500 px-5 py-2 text-sm font-semibold text-white hover:bg-orange-600 disabled:opacity-60"
                >
                  {saving ? "Saving..." : editingDriver ? "Save Changes" : "Create Driver Login"}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {linkingDriver &&
        createPortal(
          <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/50 p-3 sm:p-5 backdrop-blur-[1px]">
            <form onSubmit={handleLinkLogin} className="max-h-[90dvh] w-full max-w-md space-y-4 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-orange-500">Link Existing Driver</p>
                  <h2 className="mt-1 text-xl font-bold text-slate-900">{linkingDriver.name}</h2>
                  <p className="text-xs text-slate-500">Portal login credentials will be created for this driver.</p>
                </div>
                <button type="button" onClick={() => setLinkingDriver(null)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
                  <X size={20} />
                </button>
              </div>
              <label className="block text-sm font-medium text-slate-700">
                Login Email *
                <input
                  required
                  type="email"
                  value={loginForm.email}
                  onChange={(event) => setLoginForm((previous) => ({ ...previous, email: event.target.value }))}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-orange-500"
                  placeholder="driver@company.com"
                />
              </label>
              <label className="block text-sm font-medium text-slate-700">
                Temporary Password *
                <input
                  required
                  minLength={6}
                  type="password"
                  value={loginForm.password}
                  onChange={(event) => setLoginForm((previous) => ({ ...previous, password: event.target.value }))}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-orange-500"
                  placeholder="Minimum 6 characters"
                />
              </label>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setLinkingDriver(null)} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600">
                  Cancel
                </button>
                <button disabled={saving} className="rounded-xl bg-orange-500 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
                  {saving ? "Linking..." : "Create & Link Login"}
                </button>
              </div>
            </form>
          </div>,
          document.body
        )}

      {resettingDriver &&
        createPortal(
          <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/50 p-3 sm:p-5 backdrop-blur-[1px]">
            <form onSubmit={handleResetPassword} className="max-h-[90dvh] w-full max-w-md space-y-4 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-orange-500">Reset Driver Password</p>
                  <h2 className="mt-1 text-xl font-bold text-slate-900">{resettingDriver.name}</h2>
                  <p className="mt-1 text-xs text-slate-500">Share the new temporary password securely with the driver.</p>
                </div>
                <button type="button" disabled={saving} onClick={() => setResettingDriver(null)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 disabled:opacity-50">
                  <X size={20} />
                </button>
              </div>
              <label className="block text-sm font-medium text-slate-700">
                New Temporary Password *
                <input
                  required
                  minLength={6}
                  type="password"
                  value={resetForm.password}
                  onChange={(event) => setResetForm((previous) => ({ ...previous, password: event.target.value }))}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-orange-500"
                  placeholder="Minimum 6 characters"
                />
              </label>
              <label className="block text-sm font-medium text-slate-700">
                Confirm New Password *
                <input
                  required
                  minLength={6}
                  type="password"
                  value={resetForm.confirmPassword}
                  onChange={(event) => setResetForm((previous) => ({ ...previous, confirmPassword: event.target.value }))}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-orange-500"
                  placeholder="Re-enter password"
                />
              </label>
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                The previous password will stop working immediately after the reset.
              </div>
              <div className="flex justify-end gap-3">
                <button type="button" disabled={saving} onClick={() => setResettingDriver(null)} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 disabled:opacity-50">
                  Cancel
                </button>
                <button disabled={saving} className="rounded-xl bg-orange-500 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
                  {saving ? "Resetting..." : "Reset Password"}
                </button>
              </div>
            </form>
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
              <h2 className="mt-4 text-lg font-bold text-slate-900">Delete driver?</h2>
              <p className="mt-2 text-sm text-slate-500">
                Driver <strong className="text-slate-700">{pendingDelete.name}</strong> and any linked portal login will be removed permanently.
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
                  <Trash2 size={14} /> {deleting ? "Deleting..." : "Delete Driver"}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
