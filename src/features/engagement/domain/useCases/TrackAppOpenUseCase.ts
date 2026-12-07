/**
 * TrackAppOpenUseCase — first-open trial start, app open count, one 24h Life preview after 3 opens.
 */

import {
  grantLifePreviewOnce,
  type ISubscriptionRepository,
  type SyncTrialPreviewUseCase,
} from '../../../premium/domain';

export class TrackAppOpenUseCase {
  constructor(
    private readonly subscriptionRepository: ISubscriptionRepository,
    private readonly syncTrialPreview?: SyncTrialPreviewUseCase
  ) {}

  execute(now: number = Date.now()): void {
    // The sync sets a missing start date itself, before its first await, and reports the start.
    // Setting the date here first would hide every new preview from it.
    void this.syncTrialPreview?.execute(now);
    // It skips Premium users, who still get a start date.
    if (this.subscriptionRepository.getTrialStartDate() == null) {
      this.subscriptionRepository.setTrialStartDate(now);
    }

    const count = this.subscriptionRepository.incrementAppOpenCount();
    if (count >= 3) {
      grantLifePreviewOnce(this.subscriptionRepository, now);
    }
  }
}
