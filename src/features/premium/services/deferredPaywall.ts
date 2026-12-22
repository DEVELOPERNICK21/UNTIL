/**
 * First paywall — asked when the free preview is ending, not before the app has been used.
 */

import { getString, setString } from '../../../shared/persistence/mmkv';
import { STORAGE_KEYS } from '../../../shared/persistence/schema';
import type { AccessState } from '../../../shared/types';
import { MS_PER_DAY } from '../../../shared/time/constants';
import { PAYWALL_FIRST_ASK_TRIAL_DAY } from '../../../config/monetization';

export function shouldShowDeferredPaywall(
  access: AccessState,
  now: number = Date.now()
): boolean {
  if (getString(STORAGE_KEYS.DEFERRED_PAYWALL_SHOWN) === '1') return false;
  if (access.isPremium) return false;
  if (access.trialStartDate == null) return false;
  // Day 1 is the day the preview starts. Stays due afterwards for someone who returns late.
  const dayStarts = (PAYWALL_FIRST_ASK_TRIAL_DAY - 1) * MS_PER_DAY;
  return now >= access.trialStartDate + dayStarts;
}

export function markDeferredPaywallShown(): void {
  setString(STORAGE_KEYS.DEFERRED_PAYWALL_SHOWN, '1');
}
