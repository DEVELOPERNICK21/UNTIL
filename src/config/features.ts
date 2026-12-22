/**
 * Feature flags — what the app does without a server. The `goals_enabled` remote switch
 * (shared/remoteSwitches) can turn it off; surfaces read it through useGoalsFeatureEnabled.
 */

/**
 * When true, the Home button opens DailyTasks (full flow).
 * When false, the button still shows and opens TasksComingSoon.
 */
export const GOALS_FEATURE_ENABLED = true;
