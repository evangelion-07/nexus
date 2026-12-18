export function formatDate(value, options = { month: "short", day: "numeric", year: "numeric" }) {
  if (!value) return "No due date";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "No due date" : new Intl.DateTimeFormat(undefined, options).format(date);
}

export function relativeDate(value) {
  if (!value) return "No due date";
  const date = new Date(value);
  const days = Math.ceil((date.setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 86_400_000);
  if (days < 0) return `${Math.abs(days)}d overdue`;
  if (days === 0) return "Due today";
  if (days === 1) return "Due tomorrow";
  return `In ${days} days`;
}

export function errorMessage(error) {
  return error.response?.data?.error?.message || error.message || "Something went wrong.";
}

export function idOf(value) {
  if (!value) return "";
  return typeof value === "string" ? value : value._id || value.id || "";
}
