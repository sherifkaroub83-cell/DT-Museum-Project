export const CAIRO_TIME_ZONE = 'Africa/Cairo';

export function getCairoDateString(nowMs: number = Date.now()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: CAIRO_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date(nowMs));

  const year = parts.find((p) => p.type === 'year')?.value ?? '2026';
  const month = parts.find((p) => p.type === 'month')?.value ?? '01';
  const day = parts.find((p) => p.type === 'day')?.value ?? '01';
  return `${year}-${month}-${day}`;
}

export function getCairoTimeHHMM(nowMs: number = Date.now()): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: CAIRO_TIME_ZONE,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(new Date(nowMs));

  const hour = parts.find((p) => p.type === 'hour')?.value ?? '00';
  const minute = parts.find((p) => p.type === 'minute')?.value ?? '00';
  // Normalize midnight "24" if any engine outputs it
  const normalizedHour = hour === '24' ? '00' : hour;
  return `${normalizedHour}:${minute}`;
}

export function getCairoDateTimeDisplay(nowMs: number = Date.now()): string {
  return `${getCairoDateString(nowMs)} ${getCairoTimeHHMM(nowMs)}`;
}

export function addDaysToDateString(dateStr: string, offsetDays: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d + offsetDays, 12, 0, 0));
  const year = utc.getUTCFullYear();
  const month = String(utc.getUTCMonth() + 1).padStart(2, '0');
  const day = String(utc.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getAllowedBookingDates(nowMs: number = Date.now()): {
  date: string;
  dayOffset: 0 | 1 | 2;
}[] {
  const today = getCairoDateString(nowMs);
  return [
    { date: today, dayOffset: 0 },
    { date: addDaysToDateString(today, 1), dayOffset: 1 },
    { date: addDaysToDateString(today, 2), dayOffset: 2 },
  ];
}
