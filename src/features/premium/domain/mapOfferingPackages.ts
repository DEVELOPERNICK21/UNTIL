import type { PurchasesOfferingDTO } from '../../../shared/types/purchases';

export type OfferingProductRow = {
  productId: string;
  title: string;
  description?: string;
  price: string;
  /** Numeric store price and its ISO currency, when the store reports them. */
  amount?: number;
  currency?: string;
  /** Days of free trial the store offers this person on this product, when it does. */
  freeTrialDays?: number;
};

export function mapOfferingPackagesToRows(
  offering: PurchasesOfferingDTO | null | undefined
): OfferingProductRow[] {
  if (!offering?.packages.length) {
    return [];
  }
  return offering.packages.map(pkg => {
    const row: OfferingProductRow = {
      productId: pkg.productId,
      title: pkg.title,
      price: pkg.priceString,
      amount: pkg.price,
      currency: pkg.currencyCode,
    };
    if (pkg.description) {
      row.description = pkg.description;
    }
    if (pkg.freeTrialDays != null) {
      row.freeTrialDays = pkg.freeTrialDays;
    }
    return row;
  });
}
