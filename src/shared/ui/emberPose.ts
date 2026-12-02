/**
 * Which picture of Ember to show. Plain functions of the time of day and of what just happened,
 * so the mascot always agrees with the numbers on screen and can be tested without rendering.
 */

import type { ImageSourcePropType } from 'react-native';
import type { ProgressBand } from '../theme/emotionalCopy';
import type { EmberReaction } from './emberReactions';

export type EmberPose =
  | 'idle'
  | 'happy'
  | 'proud'
  | 'sleepy'
  | 'curious'
  | 'cheer'
  | 'wave'
  | 'calm';

/** Every pose is drawn on the same canvas and aligned on the bowl, so changing pose never jumps. */
export const EMBER_POSE_IMAGES: Record<EmberPose, ImageSourcePropType> = {
  idle: require('../../assets/ember/ember-idle.webp'),
  happy: require('../../assets/ember/ember-happy.webp'),
  proud: require('../../assets/ember/ember-proud.webp'),
  sleepy: require('../../assets/ember/ember-sleepy.webp'),
  curious: require('../../assets/ember/ember-curious.webp'),
  cheer: require('../../assets/ember/ember-cheer.webp'),
  wave: require('../../assets/ember/ember-wave.webp'),
  calm: require('../../assets/ember/ember-calm.webp'),
};

/**
 * How Ember looks when nobody is touching it: a wave for a new day, a smile while the day is open,
 * the plain master pose at midday, pride in the afternoon, calm at dusk and heavy eyes at night.
 */
export function restingPose(mood: ProgressBand, sleepy: boolean): EmberPose {
  if (sleepy) return 'sleepy';
  switch (mood) {
    case 'dawn':
      return 'wave';
    case 'open':
      return 'happy';
    case 'mid':
      return 'idle';
    case 'late':
      return 'proud';
    case 'dusk':
      return 'calm';
  }
}

/** The faces a tap shows, one after the other. */
export const TAP_POSES: readonly EmberPose[] = ['happy', 'proud', 'wave'];

export function tapPose(tapCount: number): EmberPose {
  return TAP_POSES[Math.abs(tapCount) % TAP_POSES.length];
}

/** Five quick taps in a row is a celebration. */
export const EXCITED_TAPS = 5;
export const EXCITED_WINDOW_MS = 3000;
export const EXCITED_COOLDOWN_MS = 4000;

/**
 * Whether the taps so far (timestamps, oldest first) are an excited burst. Only counts taps inside
 * the window, and not again until the cooldown has passed since the last one.
 */
export function isExcitedBurst(taps: readonly number[], now: number, lastExcitedAt: number): boolean {
  const recent = taps.filter(stamp => now - stamp < EXCITED_WINDOW_MS);
  return recent.length >= EXCITED_TAPS && now - lastExcitedAt > EXCITED_COOLDOWN_MS;
}

/** What Ember does when the app says something good happened. */
export function reactionPose(reaction: EmberReaction): EmberPose {
  return reaction === 'cheer' ? 'cheer' : 'proud';
}
