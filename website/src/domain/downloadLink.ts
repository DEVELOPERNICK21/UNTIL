/**
 * The smart download link: one address for every caption, bio, video description and QR code.
 *
 * `/download` opens the App Store on an iPhone, Google Play on Android, and a page with both
 * buttons and a QR code anywhere else. The tags in the link (`?src=instagram&med=bio&cmp=launch`)
 * ride along to the store, so each channel still shows up as its own source (docs/ATTRIBUTION.md).
 *
 * Everything here is pure, so it is tested without a server (__tests__/downloadLink.test.ts).
 */

import { APP_STORE_PROVIDER_TOKEN, ROUTES, SITE_CONFIG } from './config';

export type DownloadPlatform = 'ios' | 'android' | 'other';

/** Where a visit came from. Play reads them as utm_*, the App Store as one campaign name. */
export interface DownloadTags {
  /** Where the link was posted: instagram, youtube, website. */
  source: string;
  /** How it was posted: bio, story, post, button. */
  medium: string;
  /** Optional: the campaign, or the place on the site. */
  campaign?: string;
}

/** Used when a link carries no tags, so the report still shows a name. */
const DEFAULT_TAGS: DownloadTags = { source: 'smartlink', medium: 'link' };

const TAG_MAX_LENGTH = 24;

/** The App Store keeps at most 40 characters of a campaign name. */
const APP_STORE_CAMPAIGN_MAX_LENGTH = 40;

/**
 * Programs that fetch a link to build a preview or an index entry. They get the page, not a
 * redirect, so a link pasted into WhatsApp, Slack or Telegram shows the title and the image.
 * Googlebot's phone crawler says "Android", which is why this check comes first.
 */
const PREVIEW_BOTS =
  /googlebot|google-inspectiontool|bingbot|duckduckbot|yandex|baiduspider|applebot|facebookexternalhit|facebot|twitterbot|slackbot|telegrambot|discordbot|linkedinbot|pinterest|redditbot|embedly|skypeuripreview|whatsapp\/|lighthouse/i;

/**
 * Which store fits the device that asked. An iPad that asks for desktop sites (the default)
 * calls itself a Mac, so the server cannot tell it apart: the page does, with its touch screen.
 */
export function detectPlatform(
  userAgent: string | null | undefined,
): DownloadPlatform {
  const ua = userAgent ?? '';
  if (!ua || PREVIEW_BOTS.test(ua)) return 'other';
  if (/iPhone|iPad|iPod/.test(ua)) return 'ios';
  if (/Android/i.test(ua)) return 'android';
  return 'other';
}

/** One value from a query string: lower case, letters, digits, "-" and "_" only, short. */
export function cleanTag(
  raw: string | string[] | null | undefined,
  fallback = '',
): string {
  const value = Array.isArray(raw) ? raw[0] : raw;
  const cleaned = (value ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, TAG_MAX_LENGTH);
  return cleaned || fallback;
}

type QueryValue = string | string[] | undefined;

/** The tags in a `/download` query. Anything a visitor types is cleaned before it reaches a store. */
export function parseTags(query: {
  src?: QueryValue;
  med?: QueryValue;
  cmp?: QueryValue;
}): DownloadTags {
  const campaign = cleanTag(query.cmp);
  return {
    source: cleanTag(query.src, DEFAULT_TAGS.source),
    medium: cleanTag(query.med, DEFAULT_TAGS.medium),
    ...(campaign ? { campaign } : {}),
  };
}

/** The store listing for one phone platform, with the tags carried through the install. */
export function storeUrl(
  platform: Exclude<DownloadPlatform, 'other'>,
  tags: DownloadTags,
): string {
  if (platform === 'android') {
    const utm = [
      `utm_source=${tags.source}`,
      `utm_medium=${tags.medium}`,
      ...(tags.campaign ? [`utm_campaign=${tags.campaign}`] : []),
    ].join('&');
    return `${SITE_CONFIG.playStoreUrl}&referrer=${encodeURIComponent(utm)}`;
  }
  const campaign = [tags.source, tags.medium, tags.campaign]
    .filter(Boolean)
    .join('_')
    .slice(0, APP_STORE_CAMPAIGN_MAX_LENGTH);
  // Same order as appStoreCampaignUrl in the app (src/config/storeUrls.ts).
  const params = [`ct=${encodeURIComponent(campaign)}`, 'mt=8'];
  if (APP_STORE_PROVIDER_TOKEN) params.unshift(`pt=${APP_STORE_PROVIDER_TOKEN}`);
  return `${SITE_CONFIG.appStoreUrl}?${params.join('&')}`;
}

/** Path of the smart link on this site, for buttons on the site itself. */
export function downloadPath(tags: DownloadTags): string {
  const params = [`src=${tags.source}`, `med=${tags.medium}`];
  if (tags.campaign) params.push(`cmp=${tags.campaign}`);
  return `${ROUTES.download}?${params.join('&')}`;
}

/** Full address of the smart link, for captions, bios and the QR code. */
export function downloadUrl(tags: DownloadTags): string {
  return `${SITE_CONFIG.baseUrl}${downloadPath(tags)}`;
}
