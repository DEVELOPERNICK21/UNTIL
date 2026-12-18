'use client';

import { HeroClockToy } from '@/components/play/HeroClockToy';
import { CinematicHero } from '@/components/ui/cinematic-hero';
import { LANDING_COPY, downloadPath } from '@/domain';

export function CinematicHeroSection() {
  const { cinematicHero, hero } = LANDING_COPY;

  return (
    <CinematicHero
      brandName={cinematicHero.brandName}
      tagline1={cinematicHero.tagline1}
      tagline2={cinematicHero.tagline2}
      cardHeading={cinematicHero.cardHeading}
      cardDescription={cinematicHero.cardDescription}
      metricValue={cinematicHero.metricValue}
      metricLabel={cinematicHero.metricLabel}
      ctaHeading={cinematicHero.ctaHeading}
      ctaDescription={cinematicHero.ctaDescription}
      downloadUrl={downloadPath({ source: 'website', medium: 'button', campaign: 'cinematic' })}
      downloadLabel={hero.ctaDownload}
      heroExtra={<HeroClockToy />}
    />
  );
}
