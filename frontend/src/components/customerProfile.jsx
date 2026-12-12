import { useMemo } from "react";
import { Building2, Globe, Hash, Mail, MapPin, Phone, Route, User } from "lucide-react";

/* eslint-disable react/prop-types */
const Row = ({ icon: Icon, label, value, tabular = false }) => (
  <div className="rounded-2xl border border-slate-200 bg-white p-4">
    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
      <Icon className="h-3.5 w-3.5 text-slate-400" />
      {label}
    </div>
    <p className={`mt-2 text-sm font-medium text-slate-900 break-all ${tabular ? "tabular-nums" : ""}`}>
      {value || "—"}
    </p>
  </div>
);

export default function CustomerProfile() {
  const user = useMemo(() => JSON.parse(localStorage.getItem("user") || "null"), []);

  return (
    <div className="min-h-full bg-slate-50 p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-5xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">My Profile</h1>
          <p className="text-sm text-slate-500 mt-1">
            Your customer identity, business registration, and contact details.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Row icon={User} label="Full Name" value={user?.name} />
          <Row icon={Hash} label="Customer Code" value={user?.customer_code || user?.id} tabular />
          <Row icon={Mail} label="Email" value={user?.email} />
          <Row icon={Phone} label="Phone" value={user?.phone} tabular />
          <Row icon={Building2} label="Company Name" value={user?.company_name} />
          <Row icon={Hash} label="GST Number" value={user?.gst_number} tabular />
          <Row icon={Globe} label="Customer Type" value={user?.customer_type} />
          <Row icon={Route} label="Role" value={user?.role} />
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-6">
          <h2 className="text-base font-semibold text-slate-900">Address &amp; Account Status</h2>
          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
            <Row icon={MapPin} label="Address" value={user?.address} />
            <Row icon={Route} label="City" value={user?.city} />
            <Row icon={Route} label="State" value={user?.state} />
            <Row icon={Globe} label="Country" value={user?.country} />
            <Row icon={Hash} label="Pincode" value={user?.pincode} tabular />
            <Row icon={Route} label="Status" value={user?.status} />
          </div>
        </div>
      </div>
    </div>
  );
}
