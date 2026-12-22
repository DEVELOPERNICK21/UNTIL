/**
 * What every screen after the splash sits inside: the theme, and the holiday dates from the
 * remote switches, which are also handed to the widgets.
 */

import React, { useEffect } from 'react';
import { pushSeasonWindows } from '../shared/platform/widgetSeason';
import { useRemoteSwitches } from '../shared/remoteSwitches/useRemoteSwitches';
import { ThemeProvider } from '../shared/theme';
import { SeasonWindowsContext } from '../shared/ui/SeasonContext';
import { BUILT_IN_SEASON_WINDOWS } from '../shared/ui/seasonWindows';
import { useRemoteSwitchesBootstrap } from './bootstrap/useRemoteSwitchesBootstrap';

export function AppProviders({ children }: { children: React.ReactNode }) {
  useRemoteSwitchesBootstrap();
  const { seasonWindows } = useRemoteSwitches();

  useEffect(() => {
    pushSeasonWindows(seasonWindows);
  }, [seasonWindows]);

  return (
    <ThemeProvider>
      <SeasonWindowsContext.Provider value={seasonWindows ?? BUILT_IN_SEASON_WINDOWS}>
        {children}
      </SeasonWindowsContext.Provider>
    </ThemeProvider>
  );
}
