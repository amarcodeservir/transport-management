import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Edit3, KeyRound, PlusCircle, UserCog, X } from "lucide-react";
import {
  createOrganizationAdmin,
  getAllOrganizations,
  getOrganizationAdmins,
  resetOrganizationAdminPassword,
  updateOrganizationAdmin,
} from "../../services/api.js/organizationService";

const defaultForm = {
  name: "",
  email: "",
  password: "",
  phone: "",
  organization_id: "",
  status: "ACTIVE",
};

export default function OrganizationAdmins() {
  const [admins, setAdmins] = useState([]);
  const [organizations, setOrganizations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [form, setForm] = useState(defaultForm);
  const [submitting, setSubmitting] = useState(false);
  const [editingAdmin, setEditingAdmin] = useState(null);
  const [resettingAdmin, setResettingAdmin] = useState(null);
  const [resetForm, setResetForm] = useState({ password: "", confirmPassword: "" });

  const fetchData = async () => {
    try {
      setLoading(true);
      const [adminsRes, orgsRes] = await Promise.all([getOrganizationAdmins(), getAllOrganizations()]);

      if (adminsRes?.success) setAdmins(adminsRes.data || []);
      if (orgsRes?.success) setOrganizations(orgsRes.data || []);
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to fetch organization admins.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const openModal = () => {
    setEditingAdmin(null);
    setForm(defaultForm);
    setIsModalOpen(true);
  };

  const openEdit = (admin) => {
    setEditingAdmin(admin);
    setForm({
      name: admin.name || "",
      email: admin.email || "",
      password: "",
      phone: admin.phone || "",
      organization_id: String(admin.organization_id?._id || admin.organization_id?.id || admin.organization_id || ""),
      status: String(admin.status || "ACTIVE").toUpperCase(),
    });
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingAdmin(null);
    setForm(defaultForm);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.email || (!editingAdmin && !form.password) || !form.organization_id) {
      toast.error("Name, email, organization, and password (for new admins) are required.");
      return;
    }
    if (!editingAdmin && form.password.length < 6) {
      toast.error("Password must be at least 6 characters.");
      return;
    }

    try {
      setSubmitting(true);
      const res = editingAdmin
        ? await updateOrganizationAdmin(editingAdmin.id, form)
        : await createOrganizationAdmin(form);
      if (res.success) {
        toast.success(
          editingAdmin ? "Organization admin updated successfully." : "Organization admin created successfully."
        );
        fetchData();
        closeModal();
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || "Operation failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async (event) => {
    event.preventDefault();
    if (resetForm.password.length < 6) {
      return toast.error("Password must be at least 6 characters.");
    }
    if (resetForm.password !== resetForm.confirmPassword) {
      return toast.error("Password and confirmation do not match.");
    }
    setSubmitting(true);
    try {
      await resetOrganizationAdminPassword(resettingAdmin.id, resetForm.password);
      toast.success("Organization admin password has been reset.");
      setResettingAdmin(null);
      setResetForm({ password: "", confirmPassword: "" });
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to reset password.");
    } finally {
      setSubmitting(false);
    }
  };

  const getOrgName = (orgId) => {
    if (!orgId) return "Unknown Org";
    if (typeof orgId === "object" && orgId.name) return orgId.name;
    const targetId = String(orgId?._id || orgId?.id || orgId);
    const org = organizations.find((o) => String(o.id || o._id) === targetId);
    return org ? org.name : "Unknown Org";
  };

  return (
    <div className="mx-auto max-w-[1600px] space-y-6 p-4 sm:p-6 lg:p-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Organization Admins</h1>
          <p className="mt-1 text-sm text-slate-500">Manage administrators for registered organizations.</p>
        </div>
        <button
          type="button"
          onClick={openModal}
          className="inline-flex items-center gap-2 self-start rounded-xl bg-[#F7941D] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#e08619] sm:self-auto"
        >
          <PlusCircle size={18} />
          <span>Add Admin</span>
        </button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        {loading ? (
          <div className="flex items-center justify-center p-12">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-[#F7941D]" />
          </div>
        ) : admins.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-16 text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full border border-slate-200 bg-slate-50">
              <UserCog className="text-slate-400" size={32} />
            </div>
            <h3 className="text-lg font-semibold text-slate-700">No Admins Found</h3>
            <p className="mb-6 mt-1 max-w-sm text-sm text-slate-500">There are no organization admins registered yet.</p>
            <button
              type="button"
              onClick={openModal}
              className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-slate-800"
            >
              Add First Admin
            </button>
          </div>
        ) : (
          <div tabIndex={0} role="region" aria-label="Organization admins table" className="overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50">
                  <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-slate-500">Admin Name</th>
                  <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-slate-500">Contact</th>
                  <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-slate-500">Organization</th>
                  <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-slate-500">Status</th>
                  <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-slate-500">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {admins.map((admin) => {
                  const initial = (admin.name || "A").trim().charAt(0).toUpperCase() || "A";
                  return (
                    <tr key={admin.id || admin._id} className="transition-colors hover:bg-slate-50">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-orange-200 bg-orange-50 font-bold text-[#F7941D]">
                            {initial}
                          </div>
                          <div>
                            <p className="font-semibold text-slate-800">{admin.name || "Unnamed Admin"}</p>
                            <p className="text-xs text-slate-500">Role: Org Admin</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <p className="text-sm text-slate-700">{admin.email}</p>
                        <p className="text-xs tabular-nums text-slate-500">{admin.phone || "N/A"}</p>
                      </td>
                      <td className="px-6 py-4">
                        <p className="inline-block rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-sm font-medium text-slate-700">
                          {getOrgName(admin.organization_id)}
                        </p>
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${
                            String(admin.status).toUpperCase() === "ACTIVE"
                              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                              : "border-red-200 bg-red-50 text-red-700"
                          }`}
                        >
                          {admin.status}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEdit(admin)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            <Edit3 size={13} /> Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setResettingAdmin(admin);
                              setResetForm({ password: "", confirmPassword: "" });
                            }}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-orange-200 bg-orange-50 px-3 py-2 text-xs font-semibold text-orange-700 hover:bg-orange-100"
                          >
                            <KeyRound size={13} /> Reset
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

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/40 p-3 sm:p-5 backdrop-blur-sm">
          <div className="max-h-[90dvh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white">
            <div className="flex items-center justify-between border-b border-slate-100 p-6">
              <h2 className="text-xl font-bold text-slate-800">
                {editingAdmin ? "Edit Organization Admin" : "Create Organization Admin"}
              </h2>
              <button type="button" onClick={closeModal} className="text-slate-400 hover:text-slate-600">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6">
              <div className="space-y-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-medium text-slate-700">Admin Name *</label>
                  <input
                    required
                    name="name"
                    value={form.name}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-slate-300 px-4 py-2.5 outline-none focus:border-[#F7941D]"
                    placeholder="Full Name"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-medium text-slate-700">Email Address *</label>
                  <input
                    required
                    type="email"
                    name="email"
                    value={form.email}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-slate-300 px-4 py-2.5 outline-none focus:border-[#F7941D]"
                    placeholder="admin@company.com"
                  />
                </div>

                {!editingAdmin && (
                  <div className="flex flex-col gap-1.5">
                    <label className="text-sm font-medium text-slate-700">Temporary Password *</label>
                    <input
                      required
                      minLength={6}
                      type="password"
                      name="password"
                      value={form.password}
                      onChange={handleChange}
                      className="w-full rounded-xl border border-slate-300 px-4 py-2.5 outline-none focus:border-[#F7941D]"
                      placeholder="Minimum 6 characters"
                    />
                  </div>
                )}

                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-medium text-slate-700">Phone Number</label>
                  <input
                    name="phone"
                    value={form.phone}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-slate-300 px-4 py-2.5 tabular-nums outline-none focus:border-[#F7941D]"
                    placeholder="+91 98765 43210"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-medium text-slate-700">Select Organization *</label>
                  <select
                    required
                    name="organization_id"
                    value={form.organization_id}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 outline-none focus:border-[#F7941D]"
                  >
                    <option value="" disabled>
                      Select an organization
                    </option>
                    {organizations.map((org) => (
                      <option key={org.id || org._id} value={String(org.id || org._id)}>
                        {org.name} ({org.code})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-medium text-slate-700">Account Status *</label>
                  <select
                    required
                    name="status"
                    value={form.status}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 outline-none focus:border-[#F7941D]"
                  >
                    <option value="ACTIVE">Active</option>
                    <option value="INACTIVE">Inactive</option>
                  </select>
                </div>
              </div>

              <div className="mt-8 flex justify-end gap-3 border-t border-slate-100 pt-6">
                <button
                  type="button"
                  onClick={closeModal}
                  className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-[#F7941D] px-6 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#e08619] disabled:opacity-70"
                >
                  {submitting ? "Saving..." : editingAdmin ? "Save Changes" : "Create Admin"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {resettingAdmin && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-900/50 p-3 sm:p-5 backdrop-blur-sm">
          <form onSubmit={handleResetPassword} className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-orange-500">Reset Password</p>
                <h2 className="mt-1 text-xl font-bold text-slate-900">{resettingAdmin.name}</h2>
                <p className="mt-1 text-xs text-slate-500">Share the new temporary password securely with the admin.</p>
              </div>
              <button
                type="button"
                disabled={submitting}
                onClick={() => setResettingAdmin(null)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
              >
                <X size={19} />
              </button>
            </div>
            <div className="mt-5 space-y-4">
              <label className="block text-sm font-medium text-slate-700">
                New temporary password
                <input
                  required
                  minLength={6}
                  type="password"
                  value={resetForm.password}
                  onChange={(event) => setResetForm((previous) => ({ ...previous, password: event.target.value }))}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 outline-none focus:border-orange-400"
                />
              </label>
              <label className="block text-sm font-medium text-slate-700">
                Confirm password
                <input
                  required
                  minLength={6}
                  type="password"
                  value={resetForm.confirmPassword}
                  onChange={(event) => setResetForm((previous) => ({ ...previous, confirmPassword: event.target.value }))}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 outline-none focus:border-orange-400"
                />
              </label>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                disabled={submitting}
                onClick={() => setResettingAdmin(null)}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600"
              >
                Cancel
              </button>
              <button
                disabled={submitting}
                className="rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
              >
                {submitting ? "Resetting..." : "Reset Password"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
