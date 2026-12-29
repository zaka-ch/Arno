/** Days start at midnight in Algeria (UTC+1 all year), not at midnight UTC. */
const TIME_ZONE = "Africa/Algiers";
const UTC_OFFSET = "+01:00";

/** The current date in Algeria as YYYY-MM-DD. */
export function today(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

/** The moment the current Algerian day started, as an ISO timestamp. */
export function startOfToday(now = new Date()): string {
  return new Date(`${today(now)}T00:00:00${UTC_OFFSET}`).toISOString();
}
