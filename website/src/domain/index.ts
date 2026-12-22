/**
 * Domain layer — SSOT exports.
 * All content and config consumed by presentation layer.
 */

export { APP_NAME, SITE_CONFIG, ROUTES } from './config';
export { LANDING_COPY } from './copy';
export { SEASON_GLOW, seasonFor } from './season';
export type { Season } from './season';
export {
  detectPlatform,
  downloadPath,
  downloadUrl,
  parseTags,
  storeUrl,
} from './downloadLink';
export type { DownloadPlatform, DownloadTags } from './downloadLink';
export {
  TERMS_TITLE,
  TERMS_LAST_UPDATED,
  TERMS_SECTIONS,
} from './legal/terms';
export {
  PRIVACY_TITLE,
  PRIVACY_LAST_UPDATED,
  PRIVACY_SECTIONS,
} from './legal/privacy';
export {
  COPYRIGHT_TITLE,
  COPYRIGHT_LAST_UPDATED,
  COPYRIGHT_SECTIONS,
  COPYRIGHT_REPORT_MAILTO,
} from './legal/copyright';
export {
  WEBSITE_PRICING,
  PRICING_DISPLAY,
  PRICING_PLAN_CARDS,
  formatInr,
  yearlySavePercentVsMonthly,
} from './pricing';
export type { PricingPlanCard, PricingPlanId } from './pricing';
