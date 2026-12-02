/**
 * A store free trial, read from the introductory offer the store attaches to a subscription.
 * Pure, so the rule "only call it a free trial when it is one" is testable without the SDK.
 */

/** The parts of the SDK's introductory price this app looks at. */
export type IntroPriceInput = {
  price: number;
  /** DAY, WEEK, MONTH or YEAR. */
  periodUnit: string;
  periodNumberOfUnits: number;
  /** How many billing periods the offer lasts. A trial is one. */
  cycles: number;
};

/** The longest trial the paywall states in days; anything longer is left for the store sheet. */
export const MAX_TRIAL_DAYS = 31;

const DAYS_PER_UNIT: Record<string, number> = { DAY: 1, WEEK: 7 };

/**
 * Whole days of a free trial, or null when the offer is not one the paywall can state:
 * a paid intro price, more than one cycle, a month or a year, or numbers that make no sense.
 */
export function freeTrialDays(
  intro: IntroPriceInput | null | undefined,
): number | null {
  if (!intro) return null;
  const perUnit = DAYS_PER_UNIT[String(intro.periodUnit).toUpperCase()];
  if (!perUnit) return null;
  if (intro.price !== 0 || intro.cycles !== 1) return null;
  const units = intro.periodNumberOfUnits;
  if (!Number.isInteger(units) || units < 1) return null;
  const days = units * perUnit;
  return days <= MAX_TRIAL_DAYS ? days : null;
}
