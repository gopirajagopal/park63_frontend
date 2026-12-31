const INDIA = "Asia/Kolkata"

export function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: INDIA,
  })
}

export function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: INDIA,
  })
}

/** Today's date at Park63 as YYYY-MM-DD, wherever the visitor is. */
export function todayInIndia() {
  return new Date().toLocaleDateString("en-CA", { timeZone: INDIA })
}

/** Day and short month of a YYYY-MM-DD date. */
export function dayAndMonth(date: string) {
  const d = new Date(`${date}T00:00:00Z`)
  return {
    day: d.getUTCDate(),
    month: d.toLocaleString("en-IN", { month: "short", timeZone: "UTC" }),
  }
}
