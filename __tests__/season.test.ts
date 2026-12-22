import fs from 'fs';
import path from 'path';
import { SEASON_LOOKS, seasonFor, type Season } from '../src/shared/ui/season';
import { seasonFor as websiteSeasonFor } from '../website/src/domain/season';

const read = (file: string) => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');

/** Every day of a year, as local noon. 2028 is a leap year, so 29 February is covered too. */
const DAYS = Array.from({ length: 366 }, (_, i) => new Date(2028, 0, 1 + i, 12));

/** The two `if` conditions of a native copy of the rule, run here as plain comparisons. */
function ruleFrom(
  source: string,
  christmas: RegExp,
  newYear: RegExp,
  firstMonth: number,
): (date: Date) => Season | null {
  const c = source.match(christmas)!.slice(1).map(Number);
  const n = source.match(newYear)!.slice(1).map(Number);
  return date => {
    const month = date.getMonth() + firstMonth;
    const day = date.getDate();
    if (month === c[0] && day >= c[1] && day <= c[2]) return 'christmas';
    if ((month === n[0] && day >= n[1]) || (month === n[2] && day <= n[3])) return 'newyear';
    return null;
  };
}

describe('holiday dates', () => {
  it.each<[number, number, Season | null]>([
    [12, 14, null],
    [12, 15, 'christmas'],
    [12, 25, 'christmas'],
    [12, 26, 'newyear'],
    [12, 31, 'newyear'],
    [1, 1, 'newyear'],
    [1, 10, 'newyear'],
    [1, 11, null],
    [6, 20, null],
  ])('%i/%i is %s, every year', (month, day, season) => {
    for (const year of [2026, 2027, 2031]) {
      expect(seasonFor(new Date(year, month - 1, day, 0, 0))).toBe(season);
      expect(seasonFor(new Date(year, month - 1, day, 23, 59))).toBe(season);
    }
  });

  it('are the same on the website', () => {
    for (const day of DAYS) expect(websiteSeasonFor(day)).toBe(seasonFor(day));
  });

  it('are the same in the iOS widgets', () => {
    const swift = ruleFrom(
      read('ios/UNTILWidgets/UNTILWidgets.swift'),
      /month == (\d+) && day >= (\d+) && day <= (\d+) \{ return \.christmas \}/,
      /\(month == (\d+) && day >= (\d+)\) \|\| \(month == (\d+) && day <= (\d+)\) \{ return \.newYear \}/,
      1,
    );
    for (const day of DAYS) expect(swift(day)).toBe(seasonFor(day));
  });

  it('are the same in the Android widgets', () => {
    const kotlin = ruleFrom(
      read('android/app/src/main/java/app/until/time/UNTILWidgetWorker.kt'),
      /month == (\d+) && day >= (\d+) && day <= (\d+) -> EmberSeason\.CHRISTMAS/,
      /\(month == (\d+) && day >= (\d+)\) \|\| \(month == (\d+) && day <= (\d+)\) -> EmberSeason\.NEW_YEAR/,
      0, // Calendar months start at 0.
    );
    for (const day of DAYS) expect(kotlin(day)).toBe(seasonFor(day));
  });
});

describe('holiday hats', () => {
  const seasons = Object.keys(SEASON_LOOKS) as Season[];
  const exists = (file: string) => fs.existsSync(path.join(__dirname, '..', file));

  it.each(seasons)('has the %s hat everywhere it is drawn', season => {
    const imageset = 'EmberHat' + season[0].toUpperCase() + season.slice(1);
    for (const file of [
      `src/assets/ember/ember-hat-${season}.webp`,
      `ios/UNTILWidgets/Assets.xcassets/${imageset}.imageset/ember_hat_${season}@3x.png`,
      `android/app/src/main/res/drawable-nodpi/ember_hat_${season}.webp`,
      `website/public/images/ember/ember-hat-${season}.webp`,
    ]) {
      expect([file, exists(file)]).toEqual([file, true]);
    }
    expect(read('ios/UNTILWidgets/UNTILWidgets.swift')).toContain(`"${imageset}"`);
    expect(read('android/app/src/main/java/app/until/time/UNTILWidgetWorker.kt')).toContain(
      `R.drawable.ember_hat_${season}`,
    );
  });

  it('gives every iOS widget the date of the entry it draws', () => {
    const swift = read('ios/UNTILWidgets/UNTILWidgets.swift');
    const views = [
      'DailyTasks', 'Counter', 'Countdown', 'Deadlines', 'HourCalculation', 'Day', 'Month', 'Year', 'Life',
    ];
    for (const view of views) {
      expect(swift).toMatch(
        new RegExp(`${view}WidgetView\\(entry: entry\\)\\s+\\.environment\\(\\\\\\.emberDate, entry\\.date\\)`),
      );
    }
  });
});
