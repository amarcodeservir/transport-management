import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Building2, Edit, PlusCircle } from "lucide-react";
import {
  createOrganization,
  getAllOrganizations,
  updateOrganization,
} from "../../services/api.js/organizationService";

const defaultForm = {
  name: "",
  code: "",
  email: "",
  phone: "",
  gst_number: "",
  address: "",
  city: "",
  state: "",
  country: "",
  status: "ACTIVE",
};

export default function Organizations() {
  const [organizations, setOrganizations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [form, setForm] = useState(defaultForm);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editId, setEditId] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const fetchOrganizations = async () => {
    try {
      setLoading(true);
      const res = await getAllOrganizations();
      if (res?.success) {
        setOrganizations(res.data || []);
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || "Failed to fetch organizations.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrganizations();
  }, []);

  const openModal = (org = null) => {
    if (org) {
      setIsEditMode(true);
      setEditId(org.id || org._id);
      setForm({
        name: org.name || "",
        code: org.code || "",
        email: org.email || "",
        phone: org.phone || "",
        gst_number: org.gst_number || "",
        address: org.address || "",
        city: org.city || "",
        state: org.state || "",
        country: org.country || "",
        status: org.status || "ACTIVE",
      });
    } else {
      setIsEditMode(false);
      setEditId(null);
      setForm(defaultForm);
    }
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setForm(defaultForm);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.code || !form.email) {
      toast.error("Name, code, and email are required.");
      return;
    }

    try {
      setSubmitting(true);
      if (isEditMode) {
        const res = await updateOrganization(editId, form);
        if (res.success) {
          toast.success("Organization updated successfully.");
          fetchOrganizations();
          closeModal();
        }
      } else {
        const res = await createOrganization(form);
        if (res.success) {
          toast.success("Organization created successfully.");
          fetchOrganizations();
          closeModal();
        }
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || "Operation failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1600px] space-y-6 p-4 sm:p-6 lg:p-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Organizations</h1>
          <p className="mt-1 text-sm text-slate-500">Manage all registered companies and their statuses.</p>
        </div>
        <button
          type="button"
          onClick={() => openModal()}
          className="inline-flex items-center gap-2 self-start rounded-xl bg-[#F7941D] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#e08619] sm:self-auto"
        >
          <PlusCircle size={18} />
          <span>Add Organization</span>
        </button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        {loading ? (
          <div className="flex items-center justify-center p-12">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-[#F7941D]" />
          </div>
        ) : organizations.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-16 text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full border border-slate-200 bg-slate-50">
              <Building2 className="text-slate-400" size={32} />
            </div>
            <h3 className="text-lg font-semibold text-slate-700">No Organizations Found</h3>
            <p className="mb-6 mt-1 max-w-sm text-sm text-slate-500">
              You have not added any organizations yet. Click below to get started.
            </p>
            <button
              type="button"
              onClick={() => openModal()}
              className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-slate-800"
            >
              Add First Organization
            </button>
          </div>
        ) : (
          <div tabIndex={0} role="region" aria-label="Organizations table" className="overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50">
                  <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-slate-500">Company</th>
                  <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-slate-500">Contact</th>
                  <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-slate-500">Location</th>
                  <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-slate-500">Status</th>
                  <th className="px-6 py-4 text-right text-xs font-semibold uppercase tracking-wider text-slate-500">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {organizations.map((org) => {
                  const initial = (org.name || "O").trim().charAt(0).toUpperCase() || "O";
                  return (
                    <tr key={org.id || org._id} className="transition-colors hover:bg-slate-50">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-orange-200 bg-orange-50 font-bold text-[#F7941D]">
                            {initial}
                          </div>
                          <div>
                            <p className="font-semibold text-slate-800">{org.name || "Unnamed Organization"}</p>
                            <p className="text-xs tabular-nums text-slate-500">Code: {org.code || "—"}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <p className="text-sm text-slate-700">{org.email}</p>
                        <p className="text-xs tabular-nums text-slate-500">{org.phone || "N/A"}</p>
                      </td>
                      <td className="px-6 py-4">
                        <p className="text-sm text-slate-700">
                          {org.city || "Unknown"}, {org.state || "Unknown"}
                        </p>
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${
                            org.status === "ACTIVE"
                              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                              : "border-red-200 bg-red-50 text-red-700"
                          }`}
                        >
                          {org.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => openModal(org)}
                          className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-orange-50 hover:text-[#F7941D]"
                          title="Edit Organization"
                        >
                          <Edit size={18} />
                        </button>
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
          <div className="max-h-[90dvh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white">
            <div className="flex items-center justify-between border-b border-slate-100 p-6">
              <h2 className="text-xl font-bold text-slate-800">
                {isEditMode ? "Edit Organization" : "Create New Organization"}
              </h2>
              <button type="button" onClick={closeModal} className="text-slate-400 hover:text-slate-600">
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6">
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                <div className="flex flex-col gap-1.5 md:col-span-2">
                  <label className="text-sm font-medium text-slate-700">Company Name *</label>
                  <input
                    required
                    name="name"
                    value={form.name}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-slate-300 px-4 py-2.5 outline-none focus:border-[#F7941D]"
                    placeholder="Enter company name"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-medium text-slate-700">Organization Code *</label>
                  <input
                    required
                    name="code"
                    value={form.code}
                    onChange={handleChange}
                    disabled={isEditMode}
                    className="w-full rounded-xl border border-slate-300 px-4 py-2.5 outline-none focus:border-[#F7941D] disabled:bg-slate-100 disabled:text-slate-500"
                    placeholder="e.g. ORG-001"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-medium text-slate-700">GST Number</label>
                  <input
                    name="gst_number"
                    value={form.gst_number}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-slate-300 px-4 py-2.5 outline-none focus:border-[#F7941D]"
                    placeholder="Optional GSTIN"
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
                    placeholder="contact@company.com"
                  />
                </div>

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

                <div className="mt-2 flex flex-col gap-1.5 md:col-span-2">
                  <h3 className="border-b pb-2 text-sm font-bold text-slate-800">Location Details</h3>
                </div>

                <div className="flex flex-col gap-1.5 md:col-span-2">
                  <label className="text-sm font-medium text-slate-700">Full Address</label>
                  <input
                    name="address"
                    value={form.address}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-slate-300 px-4 py-2.5 outline-none focus:border-[#F7941D]"
                    placeholder="Street, building, area..."
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-medium text-slate-700">City</label>
                  <input
                    name="city"
                    value={form.city}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-slate-300 px-4 py-2.5 outline-none focus:border-[#F7941D]"
                    placeholder="City"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-medium text-slate-700">State</label>
                  <input
                    name="state"
                    value={form.state}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-slate-300 px-4 py-2.5 outline-none focus:border-[#F7941D]"
                    placeholder="State"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-medium text-slate-700">Country</label>
                  <input
                    name="country"
                    value={form.country}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-slate-300 px-4 py-2.5 outline-none focus:border-[#F7941D]"
                    placeholder="Country"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-medium text-slate-700">Status</label>
                  <select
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
                  {submitting ? "Saving..." : isEditMode ? "Save Changes" : "Create Organization"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
