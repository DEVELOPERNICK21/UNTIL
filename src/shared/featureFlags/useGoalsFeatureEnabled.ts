/**
 * useGoalsFeatureEnabled — whether the Goals feature (FAB + entry) is enabled.
 * The `goals_enabled` remote switch; its default comes from config/features.
 */

import { useRemoteSwitches } from '../remoteSwitches/useRemoteSwitches';

export function useGoalsFeatureEnabled(): boolean {
  return useRemoteSwitches().goalsEnabled;
}
