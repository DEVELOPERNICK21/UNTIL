/**
 * Every remote switch: its name in Firebase Remote Config, the value the app uses without a
 * server, and how the typed text is read. Pure. A value that cannot be read is ignored, so a
 * mistake in the console leaves the app behaving as it shipped.
 *
 * Adding one: docs/RELEASING_WITHOUT_STORE.md. A switch may only turn on, off or re-date what App
 * Review has already seen in the build.
 */

import { GOALS_FEATURE_ENABLED } from '../../config/features';
import { MONETIZATION_FEATURE_FLAGS } from '../../config/monetization';
import { SEASONS, type SeasonWindow } from '../ui/seasonWindows';
import { parseBanner, type HomeBanner } from './banner';
import { dayNumber } from './dayNumber';

/** Where the values come from. Firebase in the app, a stand-in in tests. */
export interface SwitchSource {
  /** The values to use now: in-app defaults plus whatever was downloaded earlier. */
  activate(): Promise<Record<string, string>>;
  /** Download for next time. */
  fetch(): Promise<void>;
}

export const SWITCH_KEYS = {
  holidayLooks: 'holiday_looks',
  homeBanner: 'home_banner',
  goalsEnabled: 'goals_enabled',
  studentPlanEnabled: 'student_plan_enabled',
} as const;

/** Also handed to Firebase as the in-app defaults, so both sides agree without a network. */
export const IN_APP_DEFAULTS: Record<string, string> = {
  [SWITCH_KEYS.holidayLooks]: '',
  [SWITCH_KEYS.homeBanner]: '',
  [SWITCH_KEYS.goalsEnabled]: String(GOALS_FEATURE_ENABLED),
  [SWITCH_KEYS.studentPlanEnabled]: String(MONETIZATION_FEATURE_FLAGS.studentPlanEnabled),
};

export interface RemoteSwitches {
  /** null keeps the dates built into the app and widgets; an empty list turns holiday looks off. */
  seasonWindows: SeasonWindow[] | null;
  homeBanner: HomeBanner | null;
  goalsEnabled: boolean;
  /** Offers the student price on the paywall. People who already bought it keep it either way. */
  studentPlanEnabled: boolean;
}

const MAX_WINDOWS = 20;

function parseSeasonWindows(raw: string): SeasonWindow[] | null {
  let list: unknown;
  try {
    list = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!Array.isArray(list) || list.length > MAX_WINDOWS) return null;

  const windows: SeasonWindow[] = [];
  for (const entry of list) {
    const look = SEASONS.find(season => season === entry?.look);
    const from = dayNumber(entry?.from);
    const to = dayNumber(entry?.to);
    if (!look || from === null || to === null) return null;
    const oneOff = from > 1231;
    // Both ends in the same form, and a one-off range cannot run backwards.
    if (oneOff !== to > 1231 || (oneOff && from > to)) return null;
    windows.push({ look, from, to });
  }
  return windows;
}

function parseFlag(raw: Record<string, string>, key: string): boolean {
  const typed = raw[key]?.trim().toLowerCase();
  if (typed === 'true') return true;
  if (typed === 'false') return false;
  return IN_APP_DEFAULTS[key] === 'true';
}

export function parseSwitches(raw: Record<string, string>): RemoteSwitches {
  return {
    seasonWindows: parseSeasonWindows(raw[SWITCH_KEYS.holidayLooks] ?? ''),
    homeBanner: parseBanner(raw[SWITCH_KEYS.homeBanner] ?? ''),
    goalsEnabled: parseFlag(raw, SWITCH_KEYS.goalsEnabled),
    studentPlanEnabled: parseFlag(raw, SWITCH_KEYS.studentPlanEnabled),
  };
}
