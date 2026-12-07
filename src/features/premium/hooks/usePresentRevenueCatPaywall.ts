/**
 * usePresentRevenueCatPaywall — first-offer screens (onboarding, deferred, trial).
 * Settings → Premium keeps the custom PremiumPaywallBody.
 *
 * `surface` names the screen for analytics. The SDK's present call only resolves when the
 * paywall closes and offers no "on screen" callback, so `paywall_shown` (and, for a close
 * without buying, `paywall_dismissed`) is logged when it resolves, and only if the paywall
 * really was presented: counts are accurate, the timestamp is the close, not the open.
 * A purchase or restore made there is logged here too, as the paywall itself reports nothing.
 */

import { useCallback, useState } from 'react';
import {
  ensurePurchasesConfigured,
  getOfferingsUseCase,
  presentRevenueCatPaywallUseCase,
} from '../../../app/di';
import type { CustomerInfoDTO } from '../../../shared/types/purchases';
import type { PaywallPresentResult } from '../domain/ports/IPaywallPresenter';
import type { AnalyticsPaywallSource } from '../../../shared/analytics/analytics';
import {
  logHostedPurchase,
  logPaywallDismissed,
  logPaywallShown,
  logRestoreCompleted,
} from '../services/paywallTelemetry';

export function usePresentRevenueCatPaywall(surface: AnalyticsPaywallSource) {
  const [presenting, setPresenting] = useState(false);

  const present = useCallback(
    async (options?: { onlyIfNeeded?: boolean }): Promise<PaywallPresentResult> => {
      setPresenting(true);
      const startedAt = Date.now();
      try {
        ensurePurchasesConfigured();
        let info: CustomerInfoDTO | undefined;
        const result = await presentRevenueCatPaywallUseCase.execute({
          ...options,
          onCustomerInfo: next => {
            info = next;
          },
        });
        if (result !== 'error' && result !== 'not_presented') {
          logPaywallShown(surface, 'revenuecat');
          if (result === 'cancelled') {
            logPaywallDismissed(surface, 'revenuecat', startedAt, 'close');
          } else if (result === 'restored') {
            logRestoreCompleted(surface);
          } else {
            void logHostedPurchase({
              source: surface,
              info,
              loadOffering: () => getOfferingsUseCase.execute(),
            });
          }
        }
        return result;
      } finally {
        setPresenting(false);
      }
    },
    [surface],
  );

  return { present, presenting };
}
