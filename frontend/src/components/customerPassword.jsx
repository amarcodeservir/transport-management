import { useState } from "react";
import toast from "react-hot-toast";
import { Eye, EyeOff, Lock, ShieldCheck } from "lucide-react";
import { changePassword } from "../services/api.js/authService.js";

const fieldClass =
  "w-full pl-10 pr-12 py-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#F7941D]/30 focus:border-[#F7941D] focus:bg-white transition-colors";

/* eslint-disable react/prop-types */
function PasswordField({ id, label, value, onChange, show, toggle, autoComplete, placeholder }) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-slate-700 mb-1.5">
        {label}
      </label>
      <div className="relative">
        <Lock className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
        <input
          id={id}
          type={show ? "text" : "password"}
          value={value}
          onChange={onChange}
          autoComplete={autoComplete}
          placeholder={placeholder}
          required
          className={fieldClass}
        />
        <button
          type="button"
          onClick={toggle}
          aria-pressed={show}
          aria-label={show ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
          className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
        >
          {show ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
    </div>
  );
}

export default function CustomerPassword() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!currentPassword || !newPassword || !confirmPassword) {
      toast.error("Please fill in all password fields.");
      return;
    }
    if (newPassword.length < 6) {
      toast.error("New password must be at least 6 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("New password and confirmation password do not match.");
      return;
    }

    try {
      setSubmitting(true);
      const data = await changePassword(currentPassword, newPassword);
      toast.success(data.message || "Password changed successfully.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to change password.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-full bg-slate-50 p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-2xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Change Password</h1>
          <p className="text-sm text-slate-500 mt-1">
            Update your account login password securely.
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-6">
          <div className="mb-5 flex items-center gap-3 rounded-xl bg-orange-50 border border-orange-200/80 p-4 text-[#c97315]">
            <ShieldCheck className="h-5 w-5 shrink-0" />
            <p className="text-sm font-medium">
              Your password stays encrypted and is updated only for your account.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <PasswordField
              id="current-password"
              label="Current Password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              show={showCurrent}
              toggle={() => setShowCurrent((v) => !v)}
              autoComplete="current-password"
              placeholder="Enter current password"
            />
            <PasswordField
              id="new-password"
              label="New Password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              show={showNew}
              toggle={() => setShowNew((v) => !v)}
              autoComplete="new-password"
              placeholder="Minimum 6 characters"
            />
            <PasswordField
              id="confirm-password"
              label="Confirm New Password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              show={showConfirm}
              toggle={() => setShowConfirm((v) => !v)}
              autoComplete="new-password"
              placeholder="Re-enter new password"
            />

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={submitting}
                className="rounded-xl bg-[#F7941D] px-5 py-3 text-white text-sm font-semibold hover:bg-[#e8831a] transition-colors disabled:opacity-70 cursor-pointer"
              >
                {submitting ? "Updating..." : "Update Password"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
