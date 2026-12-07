/**
 * The 24-hour Life preview is given once. A stored end time, past or future, means it was already
 * given, so opening the app or the Life screen again never restarts it.
 */

import { LIFE_EVENT_UNLOCK_MS } from '../../../config/accessConstants';
import type { ISubscriptionRepository } from './ports/ISubscriptionRepository';

export function grantLifePreviewOnce(
  repository: Pick<ISubscriptionRepository, 'getLifeUnlockUntil' | 'setLifeUnlockUntil'>,
  now: number,
): void {
  if (repository.getLifeUnlockUntil() != null) return;
  repository.setLifeUnlockUntil(now + LIFE_EVENT_UNLOCK_MS);
}
