import { freeTrialDays } from '../src/features/premium/domain/introTrial';
import { keepEligibleTrials } from '../src/features/premium/data/introEligibility';
import type { PurchasesOfferingDTO } from '../src/shared/types/purchases';

jest.mock('react-native-purchases', () => ({
  __esModule: true,
  default: { checkTrialOrIntroductoryPriceEligibility: jest.fn() },
  INTRO_ELIGIBILITY_STATUS: {
    INTRO_ELIGIBILITY_STATUS_UNKNOWN: 0,
    INTRO_ELIGIBILITY_STATUS_INELIGIBLE: 1,
    INTRO_ELIGIBILITY_STATUS_ELIGIBLE: 2,
    INTRO_ELIGIBILITY_STATUS_NO_INTRO_OFFER_EXISTS: 3,
  },
}));

const intro = (over: Partial<Parameters<typeof freeTrialDays>[0] & object> = {}) => ({
  price: 0,
  periodUnit: 'DAY',
  periodNumberOfUnits: 3,
  cycles: 1,
  ...over,
});

describe('freeTrialDays', () => {
  it('reads a free trial in days and in weeks', () => {
    expect(freeTrialDays(intro())).toBe(3);
    expect(freeTrialDays(intro({ periodNumberOfUnits: 7 }))).toBe(7);
    expect(freeTrialDays(intro({ periodUnit: 'WEEK', periodNumberOfUnits: 1 }))).toBe(7);
    expect(freeTrialDays(intro({ periodUnit: 'week', periodNumberOfUnits: 2 }))).toBe(14);
  });

  it('says nothing when it is not a free trial the paywall can state', () => {
    expect(freeTrialDays(null)).toBeNull();
    expect(freeTrialDays(undefined)).toBeNull();
    expect(freeTrialDays(intro({ price: 0.99 }))).toBeNull(); // paid intro price
    expect(freeTrialDays(intro({ cycles: 3 }))).toBeNull(); // several periods
    expect(freeTrialDays(intro({ periodUnit: 'MONTH', periodNumberOfUnits: 1 }))).toBeNull();
    expect(freeTrialDays(intro({ periodUnit: 'YEAR' }))).toBeNull();
    expect(freeTrialDays(intro({ periodNumberOfUnits: 0 }))).toBeNull();
    expect(freeTrialDays(intro({ periodNumberOfUnits: 2.5 }))).toBeNull();
    expect(freeTrialDays(intro({ periodUnit: 'WEEK', periodNumberOfUnits: 8 }))).toBeNull(); // 56 days
  });
});

describe('keepEligibleTrials', () => {
  const pkg = (productId: string, freeTrialDays?: number) => ({
    identifier: productId,
    productId,
    title: productId,
    description: '',
    priceString: '$1.00',
    price: 1,
    currencyCode: 'USD',
    ...(freeTrialDays != null ? { freeTrialDays } : {}),
  });
  const offering: PurchasesOfferingDTO = {
    identifier: 'default',
    packages: [pkg('yearly', 3), pkg('monthly', 3), pkg('weekly')],
  };

  it('keeps the trial only where the store says the person is eligible', async () => {
    const check = jest.fn().mockResolvedValue({
      yearly: { status: 2 },
      monthly: { status: 1 },
    });
    const result = await keepEligibleTrials(offering, check);
    expect(check).toHaveBeenCalledWith(['yearly', 'monthly']);
    expect(result.packages.map(p => p.freeTrialDays)).toEqual([3, undefined, undefined]);
    expect('freeTrialDays' in result.packages[1]).toBe(false);
  });

  it('drops the claim when eligibility is unknown or the check fails', async () => {
    const unknown = await keepEligibleTrials(offering, async () => ({
      yearly: { status: 0 },
      monthly: { status: 0 },
    }));
    expect(unknown.packages.every(p => p.freeTrialDays === undefined)).toBe(true);

    const failed = await keepEligibleTrials(offering, async () => {
      throw new Error('offline');
    });
    expect(failed.packages.every(p => p.freeTrialDays === undefined)).toBe(true);
  });

  it('does not call the store when no package has a trial', async () => {
    const check = jest.fn();
    const plain: PurchasesOfferingDTO = { identifier: 'default', packages: [pkg('weekly')] };
    expect(await keepEligibleTrials(plain, check)).toBe(plain);
    expect(check).not.toHaveBeenCalled();
  });
});
