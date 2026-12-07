/**
 * PresentRevenueCatPaywallUseCase — show dashboard RC paywall, then sync entitlement.
 */

import type {
  IPaywallPresenter,
  PaywallPresentResult,
} from '../ports/IPaywallPresenter';
import type { IPurchasesRepository } from '../ports/IPurchasesRepository';
import type { CustomerInfoDTO } from '../../../../shared/types/purchases';
import type { SyncCustomerInfoUseCase } from './SyncCustomerInfoUseCase';

export class PresentRevenueCatPaywallUseCase {
  constructor(
    private readonly presenter: IPaywallPresenter,
    private readonly purchases: IPurchasesRepository,
    private readonly sync: SyncCustomerInfoUseCase,
  ) {}

  async execute(options?: {
    onlyIfNeeded?: boolean;
    /** Called after a purchase or restore with what the store now reports. */
    onCustomerInfo?: (info: CustomerInfoDTO) => void;
  }): Promise<PaywallPresentResult> {
    const result = options?.onlyIfNeeded
      ? await this.presenter.presentIfNeeded()
      : await this.presenter.present();

    if (result === 'purchased' || result === 'restored') {
      try {
        const info = await this.purchases.getCustomerInfo();
        options?.onCustomerInfo?.(info);
        this.sync.execute(info);
      } catch {
        /* listener / next launch will sync */
      }
    }

    return result;
  }
}
