/**
 * The holiday dates in force. The app root provides the ones from the remote switches; anything
 * rendered without it (tests, a lone component) gets the built-in dates.
 */

import { createContext, useContext } from 'react';
import { BUILT_IN_SEASON_WINDOWS, seasonFor, type Season, type SeasonWindow } from './seasonWindows';

export const SeasonWindowsContext =
  createContext<readonly SeasonWindow[]>(BUILT_IN_SEASON_WINDOWS);

export function useSeasonToday(): Season | null {
  return seasonFor(new Date(), useContext(SeasonWindowsContext));
}
