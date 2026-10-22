/** Proleptischer gregorianischer Kalender; Jahreszahlen vor 0 bleiben numerisch sortierbar. */
export function dateInterval(value: string | null | undefined): { start: number; end: number } | null {
  const match = value?.match(/^(-?\d+)(?:-(\d{2})(?:-(\d{2}))?)?$/);
  if (!match) return null;
  const year = Number(match[1]);
  const month = match[2] ? Number(match[2]) : 1;
  const day = match[3] ? Number(match[3]) : 1;
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  if (!Number.isSafeInteger(year) || month < 1 || month > 12 || day < 1 || day > days[month - 1]) return null;
  const yearDays = leap ? 366 : 365;
  const offset = days.slice(0, month - 1).reduce((sum, n) => sum + n, 0);
  const last = match[3] ? offset + day - 1 : match[2] ? offset + days[month - 1] - 1 : yearDays - 1;
  return { start: year + (offset + day - 1) / yearDays, end: year + last / yearDays };
}

/** Fehlende/ungültige Grenzen schränken nicht ein. Teilgenaue Enden sind inklusiv. */
export function dateRangesOverlap(start?: string | null, end?: string | null, from?: string, to?: string): boolean {
  return (dateInterval(start)?.start ?? -Infinity) <= (dateInterval(to)?.end ?? Infinity)
    && (dateInterval(end)?.end ?? Infinity) >= (dateInterval(from)?.start ?? -Infinity);
}
