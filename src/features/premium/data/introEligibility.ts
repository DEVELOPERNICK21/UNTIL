/**
 * Whether this person can still take a store free trial. A person who has had the trial before
 * (or whose Apple ID has) is not offered it again, and saying "3 days free" to them would be wrong.
 */

import Purchases, { INTRO_ELIGIBILITY_STATUS } from 'react-native-purchases';
import type {
  PurchasesOfferingDTO,
  PurchasesPackageDTO,
} from '../../../shared/types/purchases';

type CheckEligibility = (
  productIds: string[],
) => Promise<Record<string, { status: INTRO_ELIGIBILITY_STATUS } | undefined>>;

const sdkCheck: CheckEligibility = ids =>
  Purchases.checkTrialOrIntroductoryPriceEligibility(ids);

function withoutTrial(pkg: PurchasesPackageDTO): PurchasesPackageDTO {
  const copy = { ...pkg };
  delete copy.freeTrialDays;
  return copy;
}

/**
 * Keeps `freeTrialDays` only on packages the store says the person is eligible for. Anything
 * else (ineligible, unknown, or the check failing) drops the trial claim: the purchase sheet
 * still shows the real terms, and the paywall never promises a trial it cannot confirm.
 */
export async function keepEligibleTrials(
  offering: PurchasesOfferingDTO,
  check: CheckEligibility = sdkCheck,
): Promise<PurchasesOfferingDTO> {
  const trialIds = offering.packages
    .filter(pkg => pkg.freeTrialDays != null)
    .map(pkg => pkg.productId);
  if (trialIds.length === 0) return offering;

  let eligible = new Set<string>();
  try {
    const result = await check(trialIds);
    eligible = new Set(
      trialIds.filter(
        id =>
          result[id]?.status ===
          INTRO_ELIGIBILITY_STATUS.INTRO_ELIGIBILITY_STATUS_ELIGIBLE,
      ),
    );
  } catch {
    // Keep the empty set: no trial claim.
  }
  return {
    ...offering,
    packages: offering.packages.map(pkg =>
      pkg.freeTrialDays != null && !eligible.has(pkg.productId)
        ? withoutTrial(pkg)
        : pkg,
    ),
  };
}
