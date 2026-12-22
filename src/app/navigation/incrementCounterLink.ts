/** `until://increment-counter?id=...`: the + button on a counter widget. */

import { syncCustomCounters } from '../../features/widgets';
import { incrementCustomCounterUseCase } from '../di';

/** Counts one up for the counter the link names. False when the link is not one of these. */
export function handleIncrementCounterUrl(url: string | null): boolean {
  if (!url || typeof url !== 'string') return false;
  const normalized = url.trim();
  if (!normalized.includes('increment-counter') || !normalized.includes('id='))
    return false;
  const match = /id=([^&\s]+)/.exec(normalized);
  const id = match?.[1];
  if (!id) return false;
  try {
    incrementCustomCounterUseCase.execute(decodeURIComponent(id));
    syncCustomCounters();
    return true;
  } catch {
    return false;
  }
}
