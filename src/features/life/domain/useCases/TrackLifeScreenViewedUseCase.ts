/**
 * TrackLifeScreenViewedUseCase — marks Life visited; the first visit can start the 24h preview.
 */

import {
  grantLifePreviewOnce,
  type ISubscriptionRepository,
} from '../../../premium/domain';

export class TrackLifeScreenViewedUseCase {
  constructor(private readonly subscriptionRepository: ISubscriptionRepository) {}

  execute(now: number = Date.now()): void {
    this.subscriptionRepository.setLifeScreenViewed(true);
    grantLifePreviewOnce(this.subscriptionRepository, now);
  }
}
