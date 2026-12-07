import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { PresentRevenueCatPaywallUseCase } from '../src/features/premium/domain/useCases/PresentRevenueCatPaywallUseCase';
import { usePresentRevenueCatPaywall } from '../src/features/premium/hooks/usePresentRevenueCatPaywall';
import type { PaywallPresentResult } from '../src/features/premium/domain/ports/IPaywallPresenter';
import type { CustomerInfoDTO } from '../src/shared/types/purchases';

const mockLog = jest.fn();
jest.mock('../src/shared/analytics/analytics', () => ({
  logAnalyticsEvent: (...args: unknown[]) => mockLog(...args),
}));

const mockPresent = jest.fn();
const mockOffering = jest.fn();
jest.mock('../src/app/di', () => ({
  ensurePurchasesConfigured: () => {},
  presentRevenueCatPaywallUseCase: { execute: (o: unknown) => mockPresent(o) },
  getOfferingsUseCase: { execute: () => mockOffering() },
}));

const info = (periodType: 'normal' | 'trial'): CustomerInfoDTO => ({
  activeEntitlements: [
    {
      identifier: 'premium',
      productIdentifier: 'yearly_subscription:yearly-default',
      latestPurchaseDateMs: null,
      expirationDateMs: null,
      willRenew: true,
      periodType,
    },
  ],
  allPurchasedProductIds: [],
});

const offering = {
  identifier: 'default',
  packages: [
    {
      identifier: '$rc_annual',
      productId: 'yearly_subscription',
      title: 'Yearly',
      description: '',
      priceString: '₹499',
      price: 499,
      currencyCode: 'INR',
    },
  ],
};

async function presentWith(result: PaywallPresentResult, customer?: CustomerInfoDTO) {
  mockPresent.mockImplementation(async (o: { onCustomerInfo: (i: CustomerInfoDTO) => void }) => {
    if (customer) o.onCustomerInfo(customer);
    return result;
  });
  let present!: () => Promise<PaywallPresentResult>;
  function Probe() {
    present = usePresentRevenueCatPaywall('onboarding_paywall').present;
    return null;
  }
  await act(async () => {
    ReactTestRenderer.create(<Probe />);
  });
  await act(async () => {
    await present();
  });
}

const logged = (name: string) => mockLog.mock.calls.filter(c => c[0] === name).map(c => c[1]);

describe('tracking on the dashboard paywall', () => {
  beforeEach(() => {
    mockLog.mockClear();
    mockOffering.mockReset().mockResolvedValue(offering);
  });

  it('logs a purchase with the plan, its price and where it happened', async () => {
    await presentWith('purchased', info('normal'));
    expect(logged('premium_purchase_completed')).toEqual([
      {
        plan_id: 'yearly_subscription',
        source: 'onboarding_paywall',
        price_display: '₹499',
        payment_provider: 'revenuecat',
        is_trial: false,
        value: 499,
        currency: 'INR',
        period: 'year',
      },
    ]);
  });

  it('gives a free trial no value', async () => {
    await presentWith('purchased', info('trial'));
    const [params] = logged('premium_purchase_completed');
    expect(params.is_trial).toBe(true);
    expect(params.value).toBeUndefined();
  });

  it('still logs the purchase when the plan or the price cannot be read', async () => {
    mockOffering.mockRejectedValue(new Error('offline'));
    await presentWith('purchased');
    const [params] = logged('premium_purchase_completed');
    expect(params.plan_id).toBe('unknown');
    expect(params.value).toBeUndefined();
  });

  it('logs a restore as a restore, and a close as neither', async () => {
    await presentWith('restored', info('normal'));
    expect(logged('premium_restore_completed')).toEqual([{ source: 'onboarding_paywall' }]);
    await presentWith('cancelled');
    expect(logged('premium_purchase_completed')).toEqual([]);
  });
});

describe('PresentRevenueCatPaywallUseCase', () => {
  it('hands over what the store reports after a purchase', async () => {
    const customer = info('normal');
    const seen = jest.fn();
    const useCase = new PresentRevenueCatPaywallUseCase(
      { present: async () => 'purchased', presentIfNeeded: async () => 'not_presented' },
      { getCustomerInfo: async () => customer } as never,
      { execute: () => {} } as never,
    );
    await useCase.execute({ onCustomerInfo: seen });
    expect(seen).toHaveBeenCalledWith(customer);
  });
});
