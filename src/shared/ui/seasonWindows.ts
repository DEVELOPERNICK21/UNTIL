/**
 * When each holiday look is on. Pure, so the app, the remote switch parser and the tests share it.
 *
 * A window's `from` and `to` are either MMDD numbers (every year, and may run past 31 December)
 * or YYYYMMDD numbers (those dates only). The iOS and Android widgets read the same numbers.
 */

export type Season = 'christmas' | 'newyear';

export const SEASONS: readonly Season[] = ['christmas', 'newyear'];

export interface SeasonWindow {
  look: Season;
  from: number;
  to: number;
}

/** The dates the app and widgets use until a remote switch says otherwise. */
export const BUILT_IN_SEASON_WINDOWS: readonly SeasonWindow[] = [
  { look: 'christmas', from: 1215, to: 1225 },
  { look: 'newyear', from: 1226, to: 110 },
];

/** The look for a day, by the phone's own calendar. The first window that holds the day wins. */
export function seasonFor(
  date: Date,
  windows: readonly SeasonWindow[] = BUILT_IN_SEASON_WINDOWS,
): Season | null {
  const monthDay = (date.getMonth() + 1) * 100 + date.getDate();
  const fullDate = date.getFullYear() * 10000 + monthDay;
  const match = windows.find(({ from, to }) => {
    const day = from > 1231 ? fullDate : monthDay;
    return from <= to ? day >= from && day <= to : day >= from || day <= to;
  });
  return match?.look ?? null;
}
