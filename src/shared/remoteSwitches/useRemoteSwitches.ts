import { useSyncExternalStore } from 'react';
import { getRemoteSwitches, subscribeRemoteSwitches } from './store';
import type { RemoteSwitches } from './switches';

export function useRemoteSwitches(): RemoteSwitches {
  return useSyncExternalStore(subscribeRemoteSwitches, getRemoteSwitches, getRemoteSwitches);
}
