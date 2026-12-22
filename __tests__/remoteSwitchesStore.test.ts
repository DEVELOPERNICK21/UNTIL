/**
 * The switches the app is using: kept on the phone so they are right from the first frame and
 * offline, and replaced only when Firebase hands over something different.
 */
const mockStorage = new Map<string, string>();
jest.mock('../src/shared/persistence/mmkv', () => ({
  getString: (key: string) => mockStorage.get(key),
  setString: (key: string, value: string) => mockStorage.set(key, value),
}));

import type { SwitchSource } from '../src/shared/remoteSwitches/switches';

type Store = typeof import('../src/shared/remoteSwitches/store');

/** A fresh module, as after the app was closed and opened again. */
function openApp(): Store {
  let store!: Store;
  jest.isolateModules(() => {
    store = require('../src/shared/remoteSwitches/store');
  });
  return store;
}

const source = (values: Record<string, string>): SwitchSource & { calls: string[] } => {
  const calls: string[] = [];
  return {
    calls,
    activate: async () => {
      calls.push('activate');
      return values;
    },
    fetch: async () => {
      calls.push('fetch');
    },
  };
};

beforeEach(() => mockStorage.clear());

describe('remote switches store', () => {
  it('starts on the in-app defaults', () => {
    expect(openApp().getRemoteSwitches().goalsEnabled).toBe(true);
  });

  it('applies what was downloaded last time, then downloads for next time', async () => {
    const store = openApp();
    const server = source({ goals_enabled: 'false' });

    await store.refreshRemoteSwitches(server);

    expect(server.calls).toEqual(['activate', 'fetch']);
    expect(store.getRemoteSwitches().goalsEnabled).toBe(false);
  });

  it('remembers them for the next launch, offline included', async () => {
    await openApp().refreshRemoteSwitches(source({ goals_enabled: 'false' }));

    expect(openApp().getRemoteSwitches().goalsEnabled).toBe(false);
  });

  it('tells subscribers only when something changed, and keeps the same snapshot otherwise', async () => {
    const store = openApp();
    const listener = jest.fn();
    const unsubscribe = store.subscribeRemoteSwitches(listener);

    await store.refreshRemoteSwitches(source({ goals_enabled: 'false' }));
    const first = store.getRemoteSwitches();
    await store.refreshRemoteSwitches(source({ goals_enabled: 'false' }));

    expect(listener).toHaveBeenCalledTimes(1);
    expect(store.getRemoteSwitches()).toBe(first);

    unsubscribe();
    await store.refreshRemoteSwitches(source({ goals_enabled: 'true' }));
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('keeps what it has when the download fails', async () => {
    const store = openApp();
    await store.refreshRemoteSwitches(source({ goals_enabled: 'false' }));

    await store.refreshRemoteSwitches({
      activate: () => Promise.reject(new Error('no native module')),
      fetch: () => Promise.reject(new Error('offline')),
    });

    expect(store.getRemoteSwitches().goalsEnabled).toBe(false);
  });

  it('does nothing without Firebase', async () => {
    const store = openApp();
    await expect(store.refreshRemoteSwitches(null)).resolves.toBeUndefined();
    expect(store.getRemoteSwitches().goalsEnabled).toBe(true);
  });

  it('ignores a damaged copy on the phone', () => {
    mockStorage.set('remote.switches', '{not json');
    expect(openApp().getRemoteSwitches().goalsEnabled).toBe(true);
  });
});
