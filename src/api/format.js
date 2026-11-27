// Helpers that turn API values into what the UI shows.

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

const dateTimeFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

/** "2026-08-06T03:30:00.000Z" -> "6 Aug 2026" */
export function formatDate(value) {
  return value ? dateFormat.format(new Date(value)) : null;
}

/** "2026-08-06T03:30:00.000Z" -> "6 Aug 2026, 09:00" */
export function formatDateTime(value) {
  return value ? dateTimeFormat.format(new Date(value)) : null;
}

// The API uses numeric ids; the UI shows them with a prefix.
export const requestCode = (id) => `REQ-${id}`;
export const runCode = (id) => `RUN-${id}`;
export const deliveryCode = (id) => `DEL-${id}`;

/** "REQ-1061" -> 1061 */
export function toId(code) {
  return Number(String(code).replace(/^[A-Z]+-/, ""));
}

/** "allocation_ready" -> "allocation-ready" */
export function toKebab(status) {
  return status ? status.replaceAll("_", "-") : null;
}

/** Unique values of `pick(item)` as select options, with an "All ..." first. */
export function toFilterOptions(items, pick, allLabel) {
  const values = [...new Set(items.map(pick).filter(Boolean))].sort();
  return [
    { label: allLabel, value: "all" },
    ...values.map((value) => ({ label: value, value })),
  ];
}
