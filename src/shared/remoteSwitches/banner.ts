/**
 * The Home banner as typed into the `home_banner` remote switch: what is accepted, and when it
 * shows. Pure. Text is either one string (English) or one per language code.
 */

import { SITE_URL } from '../../config/storeUrls';
import { isQuickCalmUrl, parseOpenScreenUrl } from '../navigation/openScreens';
import { dayNumber } from './dayNumber';

export type LocalizedText = { en: string } & { [language: string]: string };

export interface HomeBanner {
  /** Closing the banner hides this id for good, so give every new message a new id. */
  id: string;
  title: LocalizedText;
  body?: LocalizedText;
  /** First and last day it shows, as YYYYMMDD. */
  from?: number;
  to?: number;
  button?: { label: LocalizedText; link: string };
}

const WEB_LINK = /^https:\/\/([^/?#]+)(?:[/?#]|$)/;

/**
 * Only our own site and the two stores. A banner must never lead to a page that sells Premium
 * outside the store, and a typo in the console must not send people somewhere unexpected.
 */
const ALLOWED_HOSTS: ReadonlySet<string> = new Set([
  SITE_URL.replace('https://', ''),
  'apps.apple.com',
  'play.google.com',
]);

export function isAllowedBannerLink(link: string): boolean {
  // A mistyped screen name would leave a button that does nothing.
  if (parseOpenScreenUrl(link) || isQuickCalmUrl(link)) return true;
  const host = WEB_LINK.exec(link)?.[1];
  return !!host && ALLOWED_HOSTS.has(host.toLowerCase());
}

function localizedText(value: unknown): LocalizedText | null {
  if (typeof value === 'string') return value.trim() ? { en: value } : null;
  if (!value || typeof value !== 'object') return null;
  const entries = Object.entries(value).filter(
    ([, text]) => typeof text === 'string' && text.trim() !== '',
  );
  const text = Object.fromEntries(entries) as LocalizedText;
  return text.en ? text : null;
}

export function parseBanner(raw: string): HomeBanner | null {
  let value: any;
  try {
    value = JSON.parse(raw);
  } catch {
    return null;
  }
  const title = localizedText(value?.title);
  if (!title || typeof value.id !== 'string' || !value.id) return null;

  const banner: HomeBanner = { id: value.id, title };
  const body = localizedText(value.body);
  if (body) banner.body = body;

  // A date that was meant but mistyped must not turn into "show forever".
  for (const end of ['from', 'to'] as const) {
    if (value[end] === undefined) continue;
    const day = dayNumber(value[end]);
    if (day === null || day <= 1231) return null;
    banner[end] = day;
  }

  const label = localizedText(value.button?.label);
  const link = value.button?.link;
  if (label && typeof link === 'string' && isAllowedBannerLink(link)) {
    banner.button = { label, link };
  }
  return banner;
}

export function isBannerOn(banner: HomeBanner, date: Date): boolean {
  const day = date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate();
  return (!banner.from || day >= banner.from) && (!banner.to || day <= banner.to);
}

export function bannerTextFor(text: LocalizedText, language: string): string {
  return text[language] ?? text.en;
}
