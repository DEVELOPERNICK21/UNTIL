/**
 * Over-the-air JavaScript updates (Hot Updater). An update reaches only the builds whose native
 * code matches it (the "fingerprint" rule), downloads while the app is in use and starts at the
 * next cold start. One the publisher forces, or takes back, reloads straight away.
 * Publishing and rolling back: docs/RELEASING_WITHOUT_STORE.md.
 */

import type React from 'react';
import { OTA_API_KEY, OTA_SERVER_URL } from '../../config/overTheAir';
import {
  recordCrashError,
  setCrashAttributes,
} from '../../shared/analytics/analytics';

export function withOverTheAirUpdates<P extends object>(
  Root: React.ComponentType<P>,
): React.ComponentType<P> {
  if (!OTA_SERVER_URL || !OTA_API_KEY) return Root;

  // Once a launch: an offline phone fails every check.
  let reported = false;
  const report = (error: unknown) => {
    if (reported) return;
    reported = true;
    recordCrashError(error, 'over-the-air update');
  };

  try {
    // Required only when there is a server: importing it needs the native half.
    const { HotUpdater } =
      require('@hot-updater/react-native') as typeof import('@hot-updater/react-native');
    const hotUpdater = HotUpdater.init({
      baseURL: OTA_SERVER_URL,
      requestHeaders: { 'x-api-key': OTA_API_KEY },
      onError: report,
    });
    const App = hotUpdater.wrap({ updateStrategy: 'fingerprint' })(Root);
    // Crash reports then say which JavaScript was running.
    setCrashAttributes({ ota_bundle: hotUpdater.getBundleId() });
    return App;
  } catch (error) {
    report(error);
    return Root;
  }
}
