/**
 * Calendar maths, in local time.
 *
 * Every date in this app is a local calendar day written `YYYY-MM-DD`. Not UTC: a walk logged at
 * 11pm belongs to the day the user was living in, not to tomorrow in Greenwich. `toDay` is the
 * only place that conversion happens, so there is one answer to "which day is this" everywhere.
 */

export type DayKey = string;

function pad(value: number): string {
  return value < 10 ? `0${value}` : String(value);
}

/** Local calendar day of a Date. */
export function toDay(date: Date = new Date()): DayKey {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Midnight local time on a day key. */
export function fromDay(day: DayKey): Date {
  const [year, month, date] = day.split('-').map(Number);
  return new Date(year ?? 1970, (month ?? 1) - 1, date ?? 1);
}

export function addDays(day: DayKey, delta: number): DayKey {
  const date = fromDay(day);
  date.setDate(date.getDate() + delta);
  return toDay(date);
}

/** Whole days between two day keys, `later - earlier`. */
export function daysBetween(earlier: DayKey, later: DayKey): number {
  const MS_PER_DAY = 24 * 60 * 60 * 1000;
  // Round rather than floor: a DST change makes one of these days 23 or 25 hours long, and a
  // floor would silently report a gap in the streak on exactly two days a year.
  return Math.round((fromDay(later).getTime() - fromDay(earlier).getTime()) / MS_PER_DAY);
}

/** The last `count` days ending today, oldest first. The x axis of both charts. */
export function recentDays(count: number, today: DayKey = toDay()): DayKey[] {
  const days: DayKey[] = [];
  for (let offset = count - 1; offset >= 0; offset -= 1) days.push(addDays(today, -offset));
  return days;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** "Mon" — the week chart's axis labels. */
export function weekdayLabel(day: DayKey): string {
  return WEEKDAYS[fromDay(day).getDay()] ?? '';
}

/** "4 Mar" — the month chart's sparse labels and the mood tooltip. */
export function shortDate(day: DayKey): string {
  const date = fromDay(day);
  return `${date.getDate()} ${MONTHS[date.getMonth()] ?? ''}`;
}

/** "4 March 2026" — the join date on Profile. */
export function longDate(iso: string): string {
  const date = new Date(iso);
  const FULL = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];
  return `${date.getDate()} ${FULL[date.getMonth()] ?? ''} ${date.getFullYear()}`;
}

/** "in 12 min" — the care cooldown countdown. Never shown once it reaches zero. */
export function minutesUntil(iso: string, now: Date = new Date()): number {
  return Math.max(0, Math.ceil((new Date(iso).getTime() - now.getTime()) / 60000));
}
