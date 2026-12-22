/**
 * Hands remotely set holiday dates to the home screen widgets, which draw the hats themselves.
 * Android widgets read the shared MMKV file; iOS widgets read the App Group through WidgetBridge.
 */

import { NativeModules, Platform } from 'react-native';
import { getString, remove, setString } from '../persistence/mmkv';
import { STORAGE_KEYS } from '../persistence/schema';
import type { SeasonWindow } from '../ui/seasonWindows';

/** null puts the widgets back on their built-in dates. Redraws them only when something changed. */
export function pushSeasonWindows(windows: readonly SeasonWindow[] | null): void {
  const next = windows ? JSON.stringify(windows) : '';
  if ((getString(STORAGE_KEYS.SEASON_WINDOWS) ?? '') === next) return;
  if (next) setString(STORAGE_KEYS.SEASON_WINDOWS, next);
  else remove(STORAGE_KEYS.SEASON_WINDOWS);

  // Optional calls: a JavaScript update may run on an older native build without these.
  const bridge = NativeModules.WidgetBridge;
  if (Platform.OS === 'ios') bridge?.setSeasonWindows?.(next);
  else bridge?.updateWidgets?.();
}
