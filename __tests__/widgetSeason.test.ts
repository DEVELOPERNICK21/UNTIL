/**
 * The widgets draw the holiday hat themselves, so remote dates have to reach native code: through
 * the shared MMKV file on Android and through the App Group (WidgetBridge) on iOS.
 */
import { NativeModules, Platform } from 'react-native';

const mockStorage = new Map<string, string>();
jest.mock('../src/shared/persistence/mmkv', () => ({
  getString: (key: string) => mockStorage.get(key),
  setString: (key: string, value: string) => mockStorage.set(key, value),
  remove: (key: string) => mockStorage.delete(key),
}));

import { pushSeasonWindows } from '../src/shared/platform/widgetSeason';

const windows = [{ look: 'christmas' as const, from: 1201, to: 1225 }];
const setSeasonWindows = jest.fn();
const updateWidgets = jest.fn();
// The app's tsconfig has no Node types, so these are required rather than imported.
declare const __dirname: string;
const fs = require('fs');
const path = require('path');
const read = (file: string): string => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');

beforeEach(() => {
  mockStorage.clear();
  setSeasonWindows.mockClear();
  updateWidgets.mockClear();
});

describe.each(['ios', 'android'] as const)('holiday dates for the %s widgets', os => {
  beforeEach(() => {
    Platform.OS = os;
    NativeModules.WidgetBridge = os === 'ios' ? { setSeasonWindows } : { updateWidgets };
  });

  const redraws = () => (os === 'ios' ? setSeasonWindows : updateWidgets).mock.calls.length;

  it('are stored and drawn when the server sends some', () => {
    pushSeasonWindows(windows);

    expect(mockStorage.get('season.windows')).toBe(JSON.stringify(windows));
    expect(redraws()).toBe(1);
    if (os === 'ios') expect(setSeasonWindows).toHaveBeenCalledWith(JSON.stringify(windows));
  });

  it('do not redraw the widgets when nothing changed', () => {
    pushSeasonWindows(null);
    pushSeasonWindows(windows);
    pushSeasonWindows(windows);

    expect(redraws()).toBe(1);
  });

  it('go back to the built-in dates when the server stops sending them', () => {
    pushSeasonWindows(windows);
    pushSeasonWindows(null);

    expect(mockStorage.has('season.windows')).toBe(false);
    expect(redraws()).toBe(2);
    if (os === 'ios') expect(setSeasonWindows).toHaveBeenLastCalledWith('');
  });

  it('keep an empty list, which means no holiday looks', () => {
    pushSeasonWindows([]);
    expect(mockStorage.get('season.windows')).toBe('[]');
  });

  it('survive a native build that has no such method', () => {
    NativeModules.WidgetBridge = {};
    expect(() => pushSeasonWindows(windows)).not.toThrow();
  });
});

describe('native widget code', () => {
  it('reads the dates under the same name the app writes them', () => {
    expect(read('android/app/src/main/java/app/until/time/UNTILWidgetWorker.kt')).toContain('"season.windows"');
    expect(read('ios/UNTILWidgets/WidgetMMKV.swift')).toContain('"season.windows"');
    expect(read('ios/UNTIL/WidgetBridge.swift')).toContain('"season.windows"');
    expect(read('ios/UNTIL/WidgetBridge.m')).toContain('setSeasonWindows');
  });
});
