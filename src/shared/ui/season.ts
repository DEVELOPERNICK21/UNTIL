/**
 * Holiday looks. The phone's date decides, every year, with nothing to download or switch on:
 * a Santa hat and snow from 15 to 25 December, then a party hat and confetti from 26 December to
 * 10 January. The iOS widgets, the Android widgets and the website repeat these dates, and
 * __tests__/season.test.ts fails if one of them drifts.
 */

import type { ImageSourcePropType } from 'react-native';

export type Season = 'christmas' | 'newyear';

export function seasonFor(date: Date): Season | null {
  const month = date.getMonth(); // 0 is January.
  const day = date.getDate();
  if (month === 11 && day >= 15 && day <= 25) return 'christmas';
  if ((month === 11 && day >= 26) || (month === 0 && day <= 10)) return 'newyear';
  return null;
}

interface SeasonLook {
  /** Drawn on top of any pose: same square, same head position. */
  hat: ImageSourcePropType;
  /** Tint of the light behind the Home screen. */
  glow: string;
  /** What drifts down the Home screen. */
  fall: 'snow' | 'confetti';
  /** Colours of those pieces on a dark and on a light background. */
  colors: { dark: readonly string[]; light: readonly string[] };
}

const CONFETTI = ['#F8C850', '#BB86FC', '#FB7185', '#6EE7B7', '#7DC8FF'] as const;

export const SEASON_LOOKS: Record<Season, SeasonLook> = {
  christmas: {
    hat: require('../../assets/ember/ember-hat-christmas.webp'),
    glow: '#4FA3D9',
    fall: 'snow',
    colors: { dark: ['#FFFFFF', '#DCEBFF'], light: ['#7FB2E0', '#A9CBEA'] },
  },
  newyear: {
    hat: require('../../assets/ember/ember-hat-newyear.webp'),
    glow: '#9A6BE8',
    fall: 'confetti',
    colors: { dark: CONFETTI, light: CONFETTI },
  },
};
