/** Returns the current hour of day (0..23) in India Standard Time (Asia/Kolkata). */
export function getCurrentIstHour(): number {
  const str = new Intl.DateTimeFormat('en-GB', {
    hour: 'numeric',
    hour12: false,
    timeZone: 'Asia/Kolkata',
  }).format(new Date());
  const parsed = Number.parseInt(str, 10);
  return Number.isNaN(parsed) ? new Date().getHours() : parsed % 24;
}

/** Returns true during night / pre-dawn hours (before 06:00 or from 18:00 onward). */
export function isNightHour(hour: number): boolean {
  const normalized = ((Math.floor(hour) % 24) + 24) % 24;
  return normalized < 6 || normalized >= 18;
}
