/**
 * @jest-environment node
 *
 * The Firebase adapter against the real library, with stand-in native modules. A misnamed call
 * shows up nowhere else: the store treats a failed download like being offline and says nothing.
 */

import { NativeModules } from 'react-native';
import { firebaseSwitchSource } from '../src/shared/remoteSwitches/firebaseSource';

const answer = () =>
  Promise.resolve({
    result: true,
    constants: {
      lastFetchTime: 1,
      lastFetchStatus: 'success',
      fetchTimeout: 60,
      minimumFetchInterval: 3600,
      values: { goals_enabled: { value: 'false', source: 'remote' } },
    },
  });

const native = {
  setDefaults: jest.fn(answer),
  setConfigSettings: jest.fn(answer),
  activate: jest.fn(answer),
  fetch: jest.fn(answer),
};

beforeAll(() => {
  NativeModules.RNFBAppModule = {
    NATIVE_FIREBASE_APPS: [{ appConfig: { name: '[DEFAULT]' }, options: {} }],
    FIREBASE_RAW_JSON: '{}',
    addListener: jest.fn(),
    removeListeners: jest.fn(),
    eventsNotifyReady: jest.fn(),
    eventsAddListener: jest.fn(),
    eventsRemoveListener: jest.fn(),
  };
  NativeModules.RNFBConfigModule = native;
});

it('activates what was downloaded and reads every value as text', async () => {
  const values = await firebaseSwitchSource()!.activate();
  expect(native.activate).toHaveBeenCalled();
  expect(values).toEqual({ goals_enabled: 'false' });
});

it('downloads with the interval from the settings', async () => {
  await firebaseSwitchSource()!.fetch();
  // -1 is the library's "use the configured minimum fetch interval".
  expect(native.fetch).toHaveBeenCalledWith('[DEFAULT]', -1);
});
