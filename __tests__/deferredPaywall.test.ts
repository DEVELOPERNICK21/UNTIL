import {
  markDeferredPaywallShown,
  shouldShowDeferredPaywall,
} from '../src/features/premium/services/deferredPaywall';
import type { AccessState } from '../src/shared/types';

const mockStore = new Map<string, string>();
jest.mock('../src/shared/persistence/mmkv', () => ({
  getString: (key: string) => mockStore.get(key),
  setString: (key: string, value: string) => {
    mockStore.set(key, value);
  },
}));

const access = (over: Partial<AccessState>): AccessState =>
  ({ isPremium: false, trialStartDate: START, ...over }) as AccessState;
const DAY = 24 * 60 * 60 * 1000;
const START = 1_800_000_000_000;

describe('deferred paywall', () => {
  beforeEach(() => mockStore.clear());

  it('waits until the free preview is ending', () => {
    const due = (daysIn: number) =>
      shouldShowDeferredPaywall(access({}), START + daysIn * DAY);
    expect(due(0)).toBe(false);
    expect(due(1.9)).toBe(false);
    expect(due(2)).toBe(true); // day 3 of 5
  });

  it('still asks someone who comes back after the preview ended', () => {
    expect(shouldShowDeferredPaywall(access({}), START + 30 * DAY)).toBe(true);
  });

  it('does not ask before the preview has started', () => {
    expect(
      shouldShowDeferredPaywall(access({ trialStartDate: null }), START + 30 * DAY)
    ).toBe(false);
  });

  it('never shows to a subscriber', () => {
    expect(shouldShowDeferredPaywall(access({ isPremium: true }))).toBe(false);
  });

  it('stays off once any paywall was marked as shown (the onboarding paywall does this)', () => {
    markDeferredPaywallShown();
    expect(shouldShowDeferredPaywall(access({ appOpenCount: 10 }))).toBe(false);
  });
});
