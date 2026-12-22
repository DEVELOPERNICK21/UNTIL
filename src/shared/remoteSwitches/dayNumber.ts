/**
 * The two ways a date is typed in the console. 'MM-DD' becomes MMDD (that day every year),
 * 'YYYY-MM-DD' becomes YYYYMMDD. Anything else, or a day that does not exist, is null.
 */
export function dayNumber(value: unknown): number | null {
  if (typeof value !== 'string') return null;
  const match = /^(?:(\d{4})-)?(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) return null;
  const year = match[1] ? Number(match[1]) : 2028; // A leap year, so 02-29 is a real day.
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);
  if (date.getMonth() !== month - 1 || date.getDate() !== day) return null;
  return (match[1] ? year * 10000 : 0) + month * 100 + day;
}
