/**
 * The switches the app is using right now. The last values are kept on the phone, so they are
 * right from the first frame, offline included.
 *
 * A download is applied the next time the app is opened or returned to, never while someone is
 * looking at the screen it would change.
 */

import { getString, setString } from '../persistence/mmkv';
import { STORAGE_KEYS } from '../persistence/schema';
import { firebaseSwitchSource } from './firebaseSource';
import { parseSwitches, type RemoteSwitches, type SwitchSource } from './switches';

let current: RemoteSwitches | null = null;
const listeners = new Set<() => void>();

function cachedValues(): Record<string, string> {
  try {
    return JSON.parse(getString(STORAGE_KEYS.REMOTE_SWITCHES) ?? '{}') ?? {};
  } catch {
    return {};
  }
}

export function getRemoteSwitches(): RemoteSwitches {
  current ??= parseSwitches(cachedValues());
  return current;
}

export function subscribeRemoteSwitches(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function apply(values: Record<string, string>): void {
  const next = parseSwitches(values);
  if (JSON.stringify(next) === JSON.stringify(getRemoteSwitches())) return;
  current = next;
  setString(STORAGE_KEYS.REMOTE_SWITCHES, JSON.stringify(values));
  listeners.forEach(listener => listener());
}

/** Call on launch and on every return to the app. Failing to reach the server changes nothing. */
export async function refreshRemoteSwitches(
  source: SwitchSource | null = firebaseSwitchSource(),
): Promise<void> {
  if (!source) return;
  try {
    apply(await source.activate());
    await source.fetch();
  } catch {
    /* offline, throttled or no native module: keep what we have */
  }
}
