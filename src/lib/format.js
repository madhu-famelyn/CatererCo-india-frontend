export const AED = (n) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n || 0);

export const INR = AED;

export const formatDate = (d) => {
  if (!d) return "N/A";
  const dateObj = new Date(d);
  if (isNaN(dateObj.getTime())) return String(d);
  return new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" }).format(dateObj);
};

export const getMinEventDate = (daysAhead = 2) => {
  const date = new Date();
  date.setDate(date.getDate() + daysAhead);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

export const getDaysFromToday = (dateStr) => {
  if (!dateStr || typeof dateStr !== "string") return null;
  const match = dateStr.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  const [, year, month, day] = match;
  const target = new Date(Number(year), Number(month) - 1, Number(day));
  if (isNaN(target.getTime())) return null;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
};

export const isCatererAvailableForDate = (minPreparationDays, deliveryDate) => {
  const prepDays = Number(minPreparationDays ?? 0);
  if (!Number.isFinite(prepDays) || prepDays <= 0) return true;
  if (!deliveryDate) return true;
  const daysUntilDelivery = getDaysFromToday(deliveryDate);
  if (daysUntilDelivery === null) return false;
  return daysUntilDelivery >= prepDays;
};

export const formatDateTime = (d) =>
  new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" }).format(new Date(d));

export const formatTimeAgo = (d) => {
  if (!d) return "";
  const diff = Math.floor((new Date() - new Date(d)) / 1000);
  if (diff < 60) return "Just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
};

