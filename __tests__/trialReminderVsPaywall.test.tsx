import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { useTrialEndingReminder } from '../src/features/premium/hooks/useTrialEndingReminder';
import { markDeferredPaywallShown } from '../src/features/premium/services/deferredPaywall';

const DAY = 24 * 60 * 60 * 1000;
const mockStore = new Map<string, string>();
jest.mock('../src/shared/persistence/mmkv', () => ({
  getString: (key: string) => mockStore.get(key),
  setString: (key: string, value: string) => {
    mockStore.set(key, value);
  },
}));
let mockStart = 0;
jest.mock('../src/features/premium/hooks/useAccessControl', () => ({
  useAccessControl: () => ({
    access: { isPremium: false, trialActive: true, trialStartDate: mockStart },
  }),
}));
jest.mock('../src/features/premium/hooks/useObserveSubscription', () => ({
  useObserveSubscription: () => ({ isPremium: false }),
}));
jest.mock('@notifee/react-native', () => ({
  __esModule: true,
  default: { getTriggerNotifications: jest.fn(async () => []) },
  TriggerType: { TIMESTAMP: 0 },
}));
jest.mock('../src/shared/platform/notificationPermission', () => ({
  requestNotificationPermission: jest.fn(async () => false),
}));
jest.mock('../src/shared/analytics/analytics', () => ({
  logAnalyticsEvent: jest.fn(),
}));

let reminderVisible = false;
function Probe() {
  reminderVisible = useTrialEndingReminder().visible;
  return null;
}
async function open() {
  await act(async () => {
    ReactTestRenderer.create(<Probe />);
  });
  return reminderVisible;
}

describe('trial reminder and first payment screen', () => {
  beforeEach(() => {
    mockStore.clear();
    mockStart = Date.now() - 2.5 * DAY; // day 3
  });

  it('gives way on the day the payment screen is due', async () => {
    expect(await open()).toBe(false);
    // Opening the app again after closing the payment screen does not stack today's reminder.
    markDeferredPaywallShown();
    expect(await open()).toBe(false);
  });

  it('comes back the next day', async () => {
    await open();
    markDeferredPaywallShown();
    jest.spyOn(Date, 'now').mockReturnValue(mockStart + 3.5 * DAY);
    expect(await open()).toBe(true);
    jest.restoreAllMocks();
  });

  it('still shows to someone who already saw a payment screen', async () => {
    markDeferredPaywallShown();
    expect(await open()).toBe(true);
  });
});
