/** Holiday looks for the mascot, on the same dates as the app (src/shared/ui/season.ts). */

export type Season = 'christmas' | 'newyear';

export function seasonFor(date: Date): Season | null {
  const month = date.getMonth(); // 0 is January.
  const day = date.getDate();
  if (month === 11 && day >= 15 && day <= 25) return 'christmas';
  if ((month === 11 && day >= 26) || (month === 0 && day <= 10)) return 'newyear';
  return null;
}

/** The light around Ember while the hat is on. */
export const SEASON_GLOW: Record<Season, string> = {
  christmas: 'rgba(79, 163, 217, 0.5)',
  newyear: 'rgba(154, 107, 232, 0.5)',
};
