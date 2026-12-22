/**
 * Over-the-air updates stay completely out of the way until a server is configured, and can
 * never stop the app from starting.
 */

const mockConfig = { OTA_SERVER_URL: '', OTA_API_KEY: '' };
const mockInit = jest.fn();
const mockWrap = jest.fn();
const mockRecordCrashError = jest.fn();
const mockSetCrashAttributes = jest.fn();

jest.mock('../src/config/overTheAir', () => ({
  get OTA_SERVER_URL() {
    return mockConfig.OTA_SERVER_URL;
  },
  get OTA_API_KEY() {
    return mockConfig.OTA_API_KEY;
  },
}));
jest.mock('../src/shared/analytics/analytics', () => ({
  recordCrashError: (...args: unknown[]) => mockRecordCrashError(...args),
  setCrashAttributes: (...args: unknown[]) => mockSetCrashAttributes(...args),
}));
jest.mock('@hot-updater/react-native', () => ({
  HotUpdater: { init: (...args: unknown[]) => mockInit(...args) },
}));

import { withOverTheAirUpdates } from '../src/app/updates/withOverTheAirUpdates';

const Root = () => null;
const Wrapped = () => null;

beforeEach(() => {
  jest.clearAllMocks();
  mockConfig.OTA_SERVER_URL = 'https://updates.example.workers.dev';
  mockConfig.OTA_API_KEY = 'client-key';
  mockWrap.mockReturnValue(() => Wrapped);
  mockInit.mockReturnValue({ wrap: mockWrap, getBundleId: () => 'bundle-1' });
});

it.each(['OTA_SERVER_URL', 'OTA_API_KEY'] as const)(
  'does nothing without %s',
  name => {
    mockConfig[name] = '';
    expect(withOverTheAirUpdates(Root)).toBe(Root);
    expect(mockInit).not.toHaveBeenCalled();
  },
);

it('asks the server for updates that match this build', () => {
  expect(withOverTheAirUpdates(Root)).toBe(Wrapped);
  expect(mockInit).toHaveBeenCalledWith(
    expect.objectContaining({
      baseURL: 'https://updates.example.workers.dev',
      requestHeaders: { 'x-api-key': 'client-key' },
    }),
  );
  expect(mockWrap).toHaveBeenCalledWith({ updateStrategy: 'fingerprint' });
  expect(mockSetCrashAttributes).toHaveBeenCalledWith({
    ota_bundle: 'bundle-1',
  });
});

it('reports a failing server once a launch', () => {
  withOverTheAirUpdates(Root);
  const { onError } = mockInit.mock.calls[0][0];
  onError(new Error('offline'));
  onError(new Error('offline'));
  expect(mockRecordCrashError).toHaveBeenCalledTimes(1);
});

it('starts the app as shipped when the library fails', () => {
  mockInit.mockImplementation(() => {
    throw new Error('no native module');
  });
  expect(withOverTheAirUpdates(Root)).toBe(Root);
  expect(mockRecordCrashError).toHaveBeenCalledTimes(1);
});
