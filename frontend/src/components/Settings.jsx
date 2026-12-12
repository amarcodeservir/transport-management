import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Building2, Check, Globe, Image, Monitor, Palette, RotateCcw, Save, Upload } from "lucide-react";
import {
  getMyOrganization,
  updateMyOrganization,
  uploadMyBrandingAssets,
} from "../services/api.js/settingsService.js";
import {
  BRANDING_UPDATED_EVENT,
  DEFAULT_BRANDING,
  THEME_PRESETS,
  extractThemeFromImage,
  resolveBrandingAssetUrl,
} from "../utils/branding.js";

const defaults = {
  name: "",
  code: "",
  logo: "",
  browser_title: "",
  favicon: "",
  primary_color: DEFAULT_BRANDING.primary_color,
  secondary_color: DEFAULT_BRANDING.secondary_color,
  accent_color: DEFAULT_BRANDING.accent_color,
  sidebar_color: DEFAULT_BRANDING.sidebar_color,
  gst_number: "",
  pan_number: "",
  cin_number: "",
  email: "",
  phone: "",
  website: "",
  address: "",
  city: "",
  state: "",
  country: "India",
  pincode: "",
  timezone: "Asia/Kolkata",
  currency: "INR",
  date_format: "DD/MM/YYYY",
  invoice_prefix: "INV",
  support_email: "",
  billing_email: "",
  bank_name: "",
  bank_account_number: "",
  bank_ifsc: "",
  bank_branch: "",
  payment_terms: "Due on Receipt",
  owner_name: "",
  whatsapp: "",
  opening_hours: "",
  latitude: "",
  longitude: "",
};

const fields = {
  identity: [
    ["name", "Organization Name"],
    ["code", "Organization Code"],
    ["owner_name", "Owner Name"],
    ["email", "Primary Email"],
    ["phone", "Phone"],
    ["whatsapp", "WhatsApp"],
    ["website", "Website"],
    ["support_email", "Support Email"],
    ["opening_hours", "Opening Hours"],
  ],
  legal: [
    ["gst_number", "GST Number"],
    ["pan_number", "PAN Number"],
    ["cin_number", "CIN Number"],
  ],
  address: [
    ["address", "Address"],
    ["city", "City"],
    ["state", "State"],
    ["country", "Country"],
    ["pincode", "Pincode"],
  ],
  finance: [
    ["invoice_prefix", "Invoice Prefix"],
    ["bank_name", "Bank Name"],
    ["bank_account_number", "Bank Account Number"],
    ["bank_ifsc", "Bank IFSC"],
    ["bank_branch", "Bank Branch"],
    ["billing_email", "Billing Email"],
    ["payment_terms", "Payment Terms"],
  ],
};

const TIMEZONE_OPTIONS = [
  { value: "Asia/Kolkata", label: "Asia/Kolkata (IST · UTC+05:30)" },
  { value: "UTC", label: "UTC (Coordinated Universal Time)" },
  { value: "Asia/Dubai", label: "Asia/Dubai (GST · UTC+04:00)" },
  { value: "Asia/Singapore", label: "Asia/Singapore (SGT · UTC+08:00)" },
  { value: "Europe/London", label: "Europe/London (GMT/BST)" },
  { value: "America/New_York", label: "America/New_York (EST/EDT)" },
  { value: "America/Los_Angeles", label: "America/Los_Angeles (PST/PDT)" },
];

const CURRENCY_OPTIONS = [
  { value: "INR", label: "INR — ₹ Indian Rupee" },
  { value: "USD", label: "USD — $ US Dollar" },
  { value: "EUR", label: "EUR — € Euro" },
  { value: "GBP", label: "GBP — £ British Pound" },
  { value: "AED", label: "AED — UAE Dirham" },
  { value: "SGD", label: "SGD — S$ Singapore Dollar" },
];

const DATE_FORMAT_OPTIONS = [
  { value: "DD/MM/YYYY", label: "DD/MM/YYYY (31/12/2026)" },
  { value: "MM/DD/YYYY", label: "MM/DD/YYYY (12/31/2026)" },
  { value: "YYYY-MM-DD", label: "YYYY-MM-DD (2026-12-31)" },
  { value: "DD-MMM-YYYY", label: "DD-MMM-YYYY (31-Dec-2026)" },
];

const allowedImageTypes = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/x-icon",
  "image/vnd.microsoft.icon",
];

const useImagePreview = (file, reference) => {
  const [preview, setPreview] = useState("");
  useEffect(() => {
    if (!file) {
      setPreview(resolveBrandingAssetUrl(reference));
      return undefined;
    }
    const objectUrl = URL.createObjectURL(file);
    setPreview(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [file, reference]);
  return preview;
};

export default function Settings() {
  const [form, setForm] = useState(defaults);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [, setDetectingColors] = useState(false);
  const [logoFile, setLogoFile] = useState(null);
  const [faviconFile, setFaviconFile] = useState(null);
  const [fileInputKey, setFileInputKey] = useState(0);

  const logoPreview = useImagePreview(logoFile, form.logo);
  const faviconPreview = useImagePreview(faviconFile, form.favicon);

  useEffect(() => {
    getMyOrganization()
      .then((response) => {
        const org = response.data || {};
        const [lng, lat] = Array.isArray(org.location?.coordinates) ? org.location.coordinates : [];
        setForm({
          ...defaults,
          ...org,
          latitude: lat !== undefined && lat !== null ? String(lat) : "",
          longitude: lng !== undefined && lng !== null ? String(lng) : "",
        });
      })
      .catch((error) => toast.error(error.response?.data?.message || "Unable to load organization settings."))
      .finally(() => setLoading(false));
  }, []);

  const change = (event) =>
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));

  const applyDetectedTheme = async (source) => {
    if (!source) return toast.error("Please select a logo image or enter a logo URL first.");
    setDetectingColors(true);
    try {
      const detectedTheme = await extractThemeFromImage(source);
      setForm((current) => ({ ...current, ...detectedTheme }));
      toast.success("Theme colors extracted from logo.");
    } catch (error) {
      toast.error(error.message || "Unable to extract colors from logo; please select colors manually.");
    } finally {
      setDetectingColors(false);
    }
  };

  const applyPresetTheme = (preset) => {
    setForm((current) => ({
      ...current,
      primary_color: preset.primary_color,
      secondary_color: preset.secondary_color,
      accent_color: preset.accent_color,
    }));
    toast.success(`Theme switched to ${preset.name}`);
  };

  const selectImage = (setter, label, autoDetect = false) => async (event) => {
    const file = event.target.files?.[0] || null;
    if (!file) return setter(null);
    if (!allowedImageTypes.includes(file.type)) {
      event.target.value = "";
      return toast.error(`Please select a JPG, PNG, WEBP, or ICO file for ${label}.`);
    }
    if (file.size > 2 * 1024 * 1024) {
      event.target.value = "";
      return toast.error(`${label} file size must be under 2 MB.`);
    }
    setter(file);
    if (autoDetect) {
      await applyDetectedTheme(file);
    }
  };

  const resetTheme = () => {
    setForm((current) => ({
      ...current,
      primary_color: DEFAULT_BRANDING.primary_color,
      secondary_color: DEFAULT_BRANDING.secondary_color,
      accent_color: DEFAULT_BRANDING.accent_color,
      sidebar_color: DEFAULT_BRANDING.sidebar_color,
    }));
    toast.success("Default theme restored.");
  };

  const save = async (event) => {
    event.preventDefault();
    const { latitude, longitude, ...rest } = form;
    const hasLat = String(latitude ?? "").trim() !== "";
    const hasLng = String(longitude ?? "").trim() !== "";
    if (hasLat !== hasLng) {
      toast.error("Please enter both latitude and longitude.");
      return;
    }

    const payload = { ...rest };
    if (hasLat && hasLng) {
      const latNum = Number(latitude);
      const lngNum = Number(longitude);
      if (!Number.isFinite(latNum) || latNum < -90 || latNum > 90) {
        toast.error("Latitude must be between -90 and 90.");
        return;
      }
      if (!Number.isFinite(lngNum) || lngNum < -180 || lngNum > 180) {
        toast.error("Longitude must be between -180 and 180.");
        return;
      }
      payload.location = { type: "Point", coordinates: [lngNum, latNum] };
    } else {
      delete payload.location;
    }

    setSaving(true);
    try {
      let uploadedAssets = {};
      if (logoFile || faviconFile) {
        const uploadResponse = await uploadMyBrandingAssets({ logoFile, faviconFile });
        uploadedAssets = uploadResponse?.data || {};
        if (logoFile) {
          if (uploadedAssets.logo) payload.logo = uploadedAssets.logo;
          else delete payload.logo;
        }
        if (faviconFile) {
          if (uploadedAssets.favicon) payload.favicon = uploadedAssets.favicon;
          else delete payload.favicon;
        }
      }

      const response = await updateMyOrganization(payload);
      const updatedData = {
        ...(response.data || payload),
        ...(logoFile && uploadedAssets.logo ? { logo: uploadedAssets.logo } : {}),
        ...(faviconFile && uploadedAssets.favicon ? { favicon: uploadedAssets.favicon } : {}),
        sidebar_color: payload.sidebar_color || response.data?.sidebar_color || DEFAULT_BRANDING.sidebar_color,
      };
      const [lng, lat] = Array.isArray(updatedData.location?.coordinates) ? updatedData.location.coordinates : [];
      setForm((current) => ({
        ...current,
        ...updatedData,
        latitude: lat !== undefined && lat !== null ? String(lat) : current.latitude,
        longitude: lng !== undefined && lng !== null ? String(lng) : current.longitude,
      }));
      setLogoFile(null);
      setFaviconFile(null);
      setFileInputKey((current) => current + 1);
      window.dispatchEvent(new CustomEvent(BRANDING_UPDATED_EVENT, { detail: updatedData }));
      toast.success("Organization settings and theme updated.");
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to save settings.");
    } finally {
      setSaving(false);
    }
  };

  const input = (name, label, options = {}) => (
    <label key={name} className="block">
      <span className="mb-1.5 block text-sm font-medium text-slate-700">{label}</span>
      <input
        name={name}
        type={options.type || "text"}
        step={options.step}
        maxLength={options.maxLength}
        value={form[name] ?? ""}
        onChange={change}
        className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition focus:border-orange-400 focus:ring-2 focus:ring-orange-100"
        placeholder={options.placeholder || label}
      />
      {options.help && <span className="mt-1 block text-xs text-slate-500">{options.help}</span>}
    </label>
  );

  const selectControl = (name, label, optionList) => {
    const currentValue = form[name] || "";
    const hasCurrent = optionList.some((opt) => opt.value === currentValue);
    const items = hasCurrent || !currentValue
      ? optionList
      : [{ value: currentValue, label: currentValue }, ...optionList];
    return (
      <label key={name} className="block">
        <span className="mb-1.5 block text-sm font-medium text-slate-700">{label}</span>
        <select
          name={name}
          value={currentValue}
          onChange={change}
          className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition focus:border-orange-400 focus:ring-2 focus:ring-orange-100"
        >
          {items.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </label>
    );
  };

  const sectionClass = "rounded-2xl border border-slate-200 bg-white p-5 md:p-6";

  const colorControl = (name, label, help) => {
    const validColor = /^#[0-9A-F]{6}$/i.test(form[name] || "") ? form[name] : DEFAULT_BRANDING[name];
    return (
      <label key={name} className="rounded-xl border border-slate-200 bg-white p-3.5">
        <span className="block text-sm font-semibold text-slate-700">{label}</span>
        <span className="mt-0.5 block text-xs text-slate-500">{help}</span>
        <span className="mt-3 flex items-center gap-2">
          <input
            type="color"
            name={name}
            value={validColor}
            onChange={change}
            className="h-10 w-12 cursor-pointer rounded-lg border border-slate-200 bg-white p-1"
          />
          <input
            name={name}
            value={form[name] || ""}
            onChange={change}
            maxLength={7}
            className="min-w-0 flex-1 rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm uppercase outline-none focus:border-orange-400"
          />
        </span>
      </label>
    );
  };

  return (
    <div className="min-h-full bg-slate-50 p-4 sm:p-6 lg:p-8">
      <form onSubmit={save} className="mx-auto max-w-[1600px] space-y-6">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="mb-1 text-xs font-semibold uppercase tracking-[0.18em] text-orange-500">
              Organization Control
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              Organization &amp; Theme Settings
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Manage your company profile, brand theme palette, logos, and localization preferences.
            </p>
          </div>
          <button
            type="submit"
            disabled={loading || saving}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-orange-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
          >
            <Save size={17} /> {saving ? "Saving..." : "Save Changes"}
          </button>
        </div>

        {loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
            Loading organization profile...
          </div>
        ) : (
          <>
            {/* Theme Presets & Palette */}
            <section className={sectionClass}>
              <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                  <span className="rounded-xl bg-purple-50 p-2.5 text-purple-600">
                    <Palette size={20} />
                  </span>
                  <div>
                    <h2 className="text-lg font-semibold text-slate-800">Theme Color Presets</h2>
                    <p className="text-sm text-slate-500">
                      Choose a curated color theme or fine-tune custom brand colors.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={resetTheme}
                  className="inline-flex items-center gap-1.5 self-start rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 cursor-pointer"
                >
                  <RotateCcw size={14} /> Reset Theme
                </button>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {THEME_PRESETS.map((preset) => {
                  const isSelected =
                    form.primary_color?.toUpperCase() === preset.primary_color.toUpperCase() &&
                    form.secondary_color?.toUpperCase() === preset.secondary_color.toUpperCase();
                  return (
                    <button
                      type="button"
                      key={preset.name}
                      onClick={() => applyPresetTheme(preset)}
                      className={`group relative flex items-center justify-between rounded-xl border p-3.5 text-left transition cursor-pointer ${
                        isSelected
                          ? "border-orange-500 bg-orange-50/30 ring-2 ring-orange-400/30"
                          : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-14 overflow-hidden rounded-lg border border-slate-200">
                          <span className="h-full w-1/3" style={{ backgroundColor: preset.primary_color }} />
                          <span className="h-full w-1/3" style={{ backgroundColor: preset.secondary_color }} />
                          <span className="h-full w-1/3" style={{ backgroundColor: preset.accent_color }} />
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-slate-800">{preset.name}</p>
                          <p className="font-mono text-[11px] text-slate-400">{preset.primary_color}</p>
                        </div>
                      </div>
                      {isSelected && (
                        <span className="rounded-full bg-orange-500 p-1 text-white">
                          <Check size={14} />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="mt-6 border-t border-slate-100 pt-5">
                <p className="mb-3 text-sm font-semibold text-slate-700">Custom Color Palette</p>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {colorControl("primary_color", "Primary Color", "Buttons, active menu & highlights")}
                  {colorControl("secondary_color", "Secondary Color", "Headings & dark surfaces")}
                  {colorControl("accent_color", "Accent Color", "Action badges & focus links")}
                  {colorControl("sidebar_color", "Sidebar Color", "Navigation sidebar surface")}
                </div>
              </div>
            </section>

            {/* Dashboard Branding */}
            <section className={sectionClass}>
              <div className="mb-5 flex items-center gap-3">
                <span className="rounded-xl bg-orange-50 p-2.5 text-orange-500">
                  <Monitor size={20} />
                </span>
                <div>
                  <h2 className="text-lg font-semibold text-slate-800">Dashboard Branding</h2>
                  <p className="text-sm text-slate-500">
                    This branding is displayed across your organization&apos;s admin, driver, and customer dashboards.
                  </p>
                </div>
              </div>

              <div className="grid gap-5 lg:grid-cols-2">
                <div className="space-y-4 rounded-2xl border border-slate-200/80 bg-slate-50 p-4">
                  <div className="flex flex-wrap items-center gap-4">
                    <div className="flex h-24 w-40 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white p-3">
                      {logoPreview ? (
                        <img src={logoPreview} alt="Organization logo preview" className="h-full w-full object-contain" />
                      ) : (
                        <Image className="text-slate-300" size={30} />
                      )}
                    </div>
                    <div>
                      <p className="font-semibold text-slate-800">Dashboard Logo</p>
                      <p className="text-xs text-slate-500">PNG, JPG, WEBP (Max 2 MB)</p>
                      <label className="mt-2 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                        <Upload size={14} /> Upload Logo
                        <input
                          key={`logo-${fileInputKey}`}
                          type="file"
                          accept={allowedImageTypes.join(",")}
                          onChange={selectImage(setLogoFile, "Logo", true)}
                          className="hidden"
                        />
                      </label>
                    </div>
                  </div>
                  {input("browser_title", "Browser Title / Tab Name", { placeholder: "e.g. Difmo Logistics Portal" })}
                </div>

                <div className="space-y-4 rounded-2xl border border-slate-200/80 bg-slate-50 p-4">
                  <div className="flex flex-wrap items-center gap-4">
                    <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white p-2">
                      {faviconPreview ? (
                        <img src={faviconPreview} alt="Favicon preview" className="h-full w-full object-contain" />
                      ) : (
                        <Image className="text-slate-300" size={24} />
                      )}
                    </div>
                    <div>
                      <p className="font-semibold text-slate-800">Browser Favicon</p>
                      <p className="text-xs text-slate-500">Square PNG, ICO (Max 2 MB)</p>
                      <label className="mt-2 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                        <Upload size={14} /> Upload Favicon
                        <input
                          key={`favicon-${fileInputKey}`}
                          type="file"
                          accept={allowedImageTypes.join(",")}
                          onChange={selectImage(setFaviconFile, "Favicon")}
                          className="hidden"
                        />
                      </label>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Localization & Regional Settings */}
            <section className={sectionClass}>
              <div className="mb-4 flex items-center gap-3">
                <span className="rounded-xl bg-emerald-50 p-2.5 text-emerald-600">
                  <Globe size={20} />
                </span>
                <div>
                  <h2 className="text-lg font-semibold text-slate-800">Localization &amp; Regional Preferences</h2>
                  <p className="text-sm text-slate-500">
                    Configure timezone, billing currency, and date formatting defaults.
                  </p>
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                {selectControl("timezone", "Timezone", TIMEZONE_OPTIONS)}
                {selectControl("currency", "Currency", CURRENCY_OPTIONS)}
                {selectControl("date_format", "Date Format", DATE_FORMAT_OPTIONS)}
              </div>
            </section>

            <section className={sectionClass}>
              <div className="mb-4 flex items-center gap-3">
                <span className="rounded-xl bg-blue-50 p-2.5 text-blue-600">
                  <Building2 size={20} />
                </span>
                <div>
                  <h2 className="text-lg font-semibold text-slate-800">Identity &amp; Contact Info</h2>
                  <p className="text-sm text-slate-500">Basic organization details, email, and contact numbers.</p>
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {fields.identity.map(([name, label]) => input(name, label))}
              </div>
            </section>

            <section className={sectionClass}>
              <h2 className="mb-4 text-lg font-semibold text-slate-800">Tax &amp; Registration</h2>
              <div className="grid gap-4 sm:grid-cols-3">
                {fields.legal.map(([name, label]) => input(name, label))}
              </div>
            </section>

            <section className={sectionClass}>
              <h2 className="mb-4 text-lg font-semibold text-slate-800">Registered Office Address &amp; Location</h2>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {fields.address.map(([name, label]) => input(name, label))}
                {input("latitude", "Latitude", { type: "number", step: "any", placeholder: "e.g. 19.0760" })}
                {input("longitude", "Longitude", { type: "number", step: "any", placeholder: "e.g. 72.8777" })}
              </div>
            </section>

            <section className={sectionClass}>
              <h2 className="mb-4 text-lg font-semibold text-slate-800">Bank Account &amp; Billing</h2>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {fields.finance.map(([name, label]) => input(name, label))}
              </div>
            </section>
          </>
        )}
      </form>
    </div>
  );
}
