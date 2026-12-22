/**
 * Screen deep links: `until://open/<Screen>`.
 *
 * The Dynamic Island, the Lock Screen activity and every home screen widget use these so a tap
 * lands on the matching screen (Today, This month, Life, Tasks, Hour timer, Deadlines,
 * Counters...) instead of only opening Home.
 */

import { registerAppLinkOpener } from '../../shared/navigation/appLinks';
import { rootNavigationRef } from '../../shared/navigation/rootNavigationRef';
import { QUICK_RELIEF } from '../../features/pause';
import {
  isQuickCalmUrl,
  parseOpenScreenUrl,
} from '../../shared/navigation/openScreens';

export { isQuickCalmUrl, parseOpenScreenUrl };

const READY_POLL_MS = 250;
const READY_GIVE_UP_MS = 6000;

/**
 * Go to the screen named by an open link. On a cold start the navigator is not
 * up yet, so keep trying for a few seconds. Returns true when the link was an
 * open link (handled now or queued).
 */
export function openScreenFromUrl(url: string | null): boolean {
  const quickCalm = isQuickCalmUrl(url);
  const screen = quickCalm ? null : parseOpenScreenUrl(url);
  if (!quickCalm && !screen) return false;

  const go = (): boolean => {
    if (!rootNavigationRef.isReady()) return false;
    const current = rootNavigationRef.getCurrentRoute()?.name;
    if (quickCalm) {
      // A second tap while already breathing must not restart the minute.
      if (current !== 'PauseSession') {
        rootNavigationRef.navigate('PauseSession', { practice: QUICK_RELIEF, instant: true });
      }
    } else if (screen && current !== screen) {
      rootNavigationRef.navigate(screen);
    }
    return true;
  };

  if (go()) return true;

  let waited = 0;
  const timer = setInterval(() => {
    waited += READY_POLL_MS;
    if (go() || waited >= READY_GIVE_UP_MS) clearInterval(timer);
  }, READY_POLL_MS);
  return true;
}

// Features open these links through shared/navigation/appLinks.
registerAppLinkOpener(openScreenFromUrl);
