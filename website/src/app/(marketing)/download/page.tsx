import type { Metadata } from 'next';
import Link from 'next/link';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { IpadRedirect } from '@/components/IpadRedirect';
import { QrCode } from '@/components/QrCode';
import {
  LANDING_COPY,
  ROUTES,
  detectPlatform,
  downloadUrl,
  parseTags,
  storeUrl,
} from '@/domain';

/** The answer depends on who asks, so this page is never cached or built ahead. */
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Download',
  description: LANDING_COPY.download.metaDescription,
  // Tagged links (?src=instagram) are the same page.
  alternates: { canonical: ROUTES.download },
  openGraph: { url: ROUTES.download },
};

type Query = Promise<Record<string, string | string[] | undefined>>;

/**
 * The one link to post everywhere. An iPhone or Android phone goes straight to its store; anything
 * else (a computer, a link preview) sees both buttons and a QR code that does the same on a phone.
 */
export default async function DownloadPage({ searchParams }: { searchParams: Query }) {
  const tags = parseTags(await searchParams);
  const platform = detectPlatform((await headers()).get('user-agent'));
  // 307: temporary, so no browser remembers one phone's answer for the next.
  if (platform !== 'other') redirect(storeUrl(platform, tags));

  const { download, hero } = LANDING_COPY;
  const appStoreUrl = storeUrl('ios', tags);
  const playStoreUrl = storeUrl('android', tags);
  // Scanning the code on this page is its own source; the original one is kept as the campaign.
  const qrLink = downloadUrl({
    source: 'qr',
    medium: 'download-page',
    campaign: tags.source,
  });

  return (
    <section className="download-page" aria-labelledby="download-title">
      <IpadRedirect href={appStoreUrl} />
      <h1 id="download-title">{download.title}</h1>
      <p className="download-subtitle">{download.subtitle}</p>

      <div className="download-grid">
        <div className="download-card">
          <h2>{download.storesHeading}</h2>
          <a href={appStoreUrl} className="landing-primary-cta" rel="noopener noreferrer">
            {hero.ctaApple}
          </a>
          <a href={playStoreUrl} className="landing-secondary-cta" rel="noopener noreferrer">
            {hero.ctaPlay}
          </a>
          <p className="download-note">
            {download.desktopLine} <Link href="/#desktop">{download.desktopLink}</Link>
          </p>
        </div>

        <div className="download-card">
          <h2>{download.scanHeading}</h2>
          <div className="download-qr">
            <QrCode value={qrLink} label={download.qrLabel} />
          </div>
          <p className="download-note">{download.scanHint}</p>
        </div>
      </div>
    </section>
  );
}
