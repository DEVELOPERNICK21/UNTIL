/**
 * Firebase Remote Config behind the store's small `SwitchSource` shape. Loaded lazily, like
 * analytics, so a build without a Firebase config file still runs on the defaults.
 */

import { MS_PER_HOUR } from '../time/constants';
import { IN_APP_DEFAULTS, type SwitchSource } from './switches';

/** A download stays good this long. Development always asks, so a change can be tried at once. */
const MIN_FETCH_INTERVAL_MS = __DEV__ ? 0 : MS_PER_HOUR;

interface RemoteConfigModule {
  getRemoteConfig: (app: unknown) => unknown;
  setDefaults: (config: unknown, defaults: Record<string, string>) => Promise<unknown>;
  setConfigSettings: (config: unknown, settings: { minimumFetchIntervalMillis: number }) => Promise<unknown>;
  activate: (config: unknown) => Promise<unknown>;
  // Not `fetchConfig`: version 21.14 exports it, but it calls a method that does not exist.
  fetch: (config: unknown) => Promise<unknown>;
  getAll: (config: unknown) => Record<string, { asString: () => string }>;
}

let source: SwitchSource | null = null;

export function firebaseSwitchSource(): SwitchSource | null {
  if (source) return source;
  try {
    const { getApp, getApps } = require('@react-native-firebase/app') as {
      getApp: () => unknown;
      getApps: () => unknown[];
    };
    if (getApps().length === 0) return null;
    const remoteConfig = require('@react-native-firebase/remote-config') as RemoteConfigModule;
    const config = remoteConfig.getRemoteConfig(getApp());

    let ready = false;
    const prepare = async () => {
      if (ready) return;
      await remoteConfig.setDefaults(config, IN_APP_DEFAULTS);
      await remoteConfig.setConfigSettings(config, {
        minimumFetchIntervalMillis: MIN_FETCH_INTERVAL_MS,
      });
      ready = true;
    };

    source = {
      activate: async () => {
        await prepare();
        await remoteConfig.activate(config);
        return Object.fromEntries(
          Object.entries(remoteConfig.getAll(config)).map(([key, value]) => [key, value.asString()]),
        );
      },
      fetch: async () => {
        await prepare();
        await remoteConfig.fetch(config);
      },
    };
    return source;
  } catch {
    return null;
  }
}
