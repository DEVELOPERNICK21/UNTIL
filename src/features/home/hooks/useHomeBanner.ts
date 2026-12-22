import { useCallback, useEffect, useState } from 'react';
import { Linking } from 'react-native';
import { logAnalyticsEvent } from '../../../shared/analytics/analytics';
import { useTranslation } from '../../../shared/i18n/useTranslation';
import { openAppLink } from '../../../shared/navigation/appLinks';
import { bannerTextFor, isBannerOn } from '../../../shared/remoteSwitches/banner';
import { useRemoteSwitches } from '../../../shared/remoteSwitches/useRemoteSwitches';
import { dismissedBannerId, recordBannerDismissed } from '../services/bannerDismissal';

export interface HomeBannerView {
  title: string;
  body: string | null;
  buttonLabel: string | null;
  open: () => void;
  dismiss: () => void;
}

/** The remote banner to show on Home today, in the app's language, or null. */
export function useHomeBanner(): HomeBannerView | null {
  const { homeBanner } = useRemoteSwitches();
  const { language } = useTranslation();
  const [dismissed, setDismissed] = useState(dismissedBannerId);
  const banner =
    homeBanner && homeBanner.id !== dismissed && isBannerOn(homeBanner, new Date())
      ? homeBanner
      : null;
  const id = banner?.id;
  const link = banner?.button?.link;

  useEffect(() => {
    if (id) void logAnalyticsEvent('home_banner_shown', { banner_id: id });
  }, [id]);

  const open = useCallback(() => {
    if (!id || !link) return;
    void logAnalyticsEvent('home_banner_tap', { banner_id: id });
    if (link.startsWith('until://')) openAppLink(link);
    else Linking.openURL(link).catch(() => {});
  }, [id, link]);

  const dismiss = useCallback(() => {
    if (!id) return;
    void logAnalyticsEvent('home_banner_dismiss', { banner_id: id });
    recordBannerDismissed(id);
    setDismissed(id);
  }, [id]);

  if (!banner) return null;
  return {
    title: bannerTextFor(banner.title, language),
    body: banner.body ? bannerTextFor(banner.body, language) : null,
    buttonLabel: banner.button ? bannerTextFor(banner.button.label, language) : null,
    open,
    dismiss,
  };
}
