export const formatCurrency = (v) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(v);

export const formatINR = (value, decimals = 2) => new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: decimals,
  maximumFractionDigits: decimals,
}).format(Number(value || 0));

export const formatLocalDate = (date = new Date()) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const parseCalendarDate = (value) => {
  if (!value) return null;
  if (value instanceof Date) {
    return Number.isNaN(value.getTime())
      ? null
      : new Date(value.getFullYear(), value.getMonth(), value.getDate());
  }
  const str = String(value).trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(str);
  if (match) {
    return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  }
  const parsed = new Date(str);
  if (Number.isNaN(parsed.getTime())) return null;
  return new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
};

export const toInputDate = (value) => {
  const date = parseCalendarDate(value);
  return date ? formatLocalDate(date) : '';
};

export const formatDisplayDate = (value, fallback = '—') => {
  const date = parseCalendarDate(value);
  if (!date) return fallback;
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

export const getExpiryStatus = (value, soonDays = 30) => {
  const target = parseCalendarDate(value);
  if (!target) return 'NONE';
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (target < today) return 'EXPIRED';
  const threshold = new Date(today);
  threshold.setDate(threshold.getDate() + soonDays);
  if (target <= threshold) return 'EXPIRING_SOON';
  return 'VALID';
};
