/**
 * Which screens an `until://open/<Screen>` link may name. In shared/ so that a link typed into a
 * remote switch can be checked before a button for it is shown.
 */

import type { RootStackParamList } from './types';

type OpenableScreen = Extract<
  keyof RootStackParamList,
  | 'DayDetail'
  | 'MonthDetail'
  | 'YearDetail'
  | 'Life'
  | 'DailyTasks'
  | 'HourCalculation'
  | 'Countdowns'
  | 'CustomCounters'
  | 'Badges'
  | 'Premium'
  | 'Pause'
>;

const OPENABLE: ReadonlySet<string> = new Set<OpenableScreen>([
  'DayDetail',
  'MonthDetail',
  'YearDetail',
  'Life',
  'DailyTasks',
  'HourCalculation',
  'Countdowns',
  'CustomCounters',
  'Badges',
  'Premium',
  'Pause',
]);

const OPEN_PATTERN = /^until:\/\/open\/([A-Za-z]+)\/?(?:[?#].*)?$/;

/**
 * `until://open/PauseNow`: the "I need calm now" button for a widget or shortcut. It skips the hub and
 * starts the one-minute quick calm at once, because someone reaching for it is not in a state to choose.
 */
const QUICK_CALM_ROUTE = 'PauseNow';

/** The screen a link asks for, or null if it is not an open link or not allowed. */
export function parseOpenScreenUrl(url: string | null): OpenableScreen | null {
  if (!url || typeof url !== 'string') return null;
  const match = OPEN_PATTERN.exec(url.trim());
  const name = match?.[1];
  return name && OPENABLE.has(name) ? (name as OpenableScreen) : null;
}

/** True for the quick-calm link (`until://open/PauseNow`). */
export function isQuickCalmUrl(url: string | null): boolean {
  if (!url || typeof url !== 'string') return false;
  return OPEN_PATTERN.exec(url.trim())?.[1] === QUICK_CALM_ROUTE;
}
