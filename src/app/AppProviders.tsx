/**
 * What every screen after the splash sits inside: the theme, and the holiday dates from the
 * remote switches, which are also handed to the widgets. Also gives features a way to open a
 * screen by its `until://open/` link.
 */

import React, { useEffect } from 'react';
import { registerAppLinkOpener } from '../shared/navigation/appLinks';
import { pushSeasonWindows } from '../shared/platform/widgetSeason';
import { useRemoteSwitches } from '../shared/remoteSwitches/useRemoteSwitches';
import { ThemeProvider } from '../shared/theme';
import { SeasonWindowsContext } from '../shared/ui/SeasonContext';
import { BUILT_IN_SEASON_WINDOWS } from '../shared/ui/seasonWindows';
import { useRemoteSwitchesBootstrap } from './bootstrap/useRemoteSwitchesBootstrap';
import { openScreenFromUrl } from './navigation/deepLinks';

export function AppProviders({ children }: { children: React.ReactNode }) {
  useRemoteSwitchesBootstrap();
  const { seasonWindows } = useRemoteSwitches();

  // Not at the top of deepLinks: Metro runs a file only when something in it is first used.
  useEffect(() => registerAppLinkOpener(openScreenFromUrl), []);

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
