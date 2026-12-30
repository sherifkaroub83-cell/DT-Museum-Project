/** Turns a Cairo wall-clock time into UTC, including Egyptian summer time. */
export function cairoWallTimeToUtc(date: string, time: string): Date {
  const [y, m, d] = date.split('-').map(Number);
  const [hh, mm] = time.split(':').map(Number);
  const guess = Date.UTC(y, m - 1, d, hh, mm);
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Africa/Cairo',
    hourCycle: 'h23',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
  }).formatToParts(new Date(guess));
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
  const shown = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'));
  return new Date(guess - (shown - guess));
}

interface VisitCalendarInput {
  date: string;
  time: string;
  title: string;
  location: string;
}

/** The file never contains the ticket code or the private ticket link, because calendars are often shared. */
export function buildVisitCalendarFile({ date, time, title, location }: VisitCalendarInput): string {
  const stamp = (value: Date) => value.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const clean = (value: string) => value.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\n/g, ' ');
  const start = cairoWallTimeToUtc(date, time);
  const end = new Date(start.getTime() + 90 * 60 * 1000);
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Art Museum demo//EN',
    'BEGIN:VEVENT',
    `UID:${stamp(start)}-visit@art-museum.demo`,
    `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(start)}`,
    `DTEND:${stamp(end)}`,
    `SUMMARY:${clean(title)}`,
    `LOCATION:${clean(location)}`,
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n');
}

export function downloadVisitCalendarFile(input: VisitCalendarInput): void {
  const url = URL.createObjectURL(
    new Blob([buildVisitCalendarFile(input)], { type: 'text/calendar;charset=utf-8' }),
  );
  const link = document.createElement('a');
  link.href = url;
  link.download = 'museum-visit.ics';
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}
