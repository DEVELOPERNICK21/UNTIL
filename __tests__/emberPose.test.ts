import {
  EMBER_POSE_IMAGES,
  EXCITED_COOLDOWN_MS,
  EXCITED_TAPS,
  EXCITED_WINDOW_MS,
  TAP_POSES,
  isExcitedBurst,
  reactionPose,
  restingPose,
  tapPose,
  type EmberPose,
} from '../src/shared/ui/emberPose';
import { emberVitals } from '../src/shared/ui/emberTime';
import type { ProgressBand } from '../src/shared/theme/emotionalCopy';

const BANDS: ProgressBand[] = ['dawn', 'open', 'mid', 'late', 'dusk'];

describe('restingPose', () => {
  it('follows the day: wave, smile, plain, proud, calm', () => {
    expect(BANDS.map(band => restingPose(band, false))).toEqual([
      'wave',
      'happy',
      'idle',
      'proud',
      'calm',
    ]);
  });

  it('nods off late at night, whatever the band', () => {
    for (const band of BANDS) expect(restingPose(band, true)).toBe('sleepy');
    expect(restingPose(emberVitals(0.95).mood, emberVitals(0.95).sleepy)).toBe('sleepy');
    expect(restingPose(emberVitals(0.5).mood, emberVitals(0.5).sleepy)).toBe('idle');
  });

  it('always has a picture for the pose it picks', () => {
    for (const band of BANDS) {
      for (const sleepy of [false, true]) {
        expect(EMBER_POSE_IMAGES[restingPose(band, sleepy)]).toBeDefined();
      }
    }
    const poses = Object.keys(EMBER_POSE_IMAGES) as EmberPose[];
    expect(poses).toHaveLength(8);
    for (const pose of poses) expect(EMBER_POSE_IMAGES[pose]).toBeTruthy();
  });
});

describe('tapPose', () => {
  it('rotates through the happy faces and wraps around', () => {
    const seen = [0, 1, 2, 3, 4, 5].map(tapPose);
    expect(seen).toEqual([...TAP_POSES, ...TAP_POSES]);
  });

  it('never throws on an odd count', () => {
    expect(TAP_POSES).toContain(tapPose(-1));
    expect(TAP_POSES).toContain(tapPose(1e9));
  });
});

describe('isExcitedBurst', () => {
  const now = 100_000;
  const quick = (count: number) =>
    Array.from({ length: count }, (_, i) => now - (count - 1 - i) * 200);

  it('needs enough quick taps', () => {
    expect(isExcitedBurst(quick(EXCITED_TAPS - 1), now, 0)).toBe(false);
    expect(isExcitedBurst(quick(EXCITED_TAPS), now, 0)).toBe(true);
  });

  it('ignores taps that are too old to count', () => {
    const slow = Array.from({ length: EXCITED_TAPS }, (_, i) => now - EXCITED_WINDOW_MS - 10 - i * 100);
    expect(isExcitedBurst(slow, now, 0)).toBe(false);
  });

  it('does not celebrate again straight away', () => {
    expect(isExcitedBurst(quick(EXCITED_TAPS), now, now - EXCITED_COOLDOWN_MS + 1)).toBe(false);
    expect(isExcitedBurst(quick(EXCITED_TAPS), now, now - EXCITED_COOLDOWN_MS - 1)).toBe(true);
  });
});

describe('reactionPose', () => {
  it('cheers for a cheer and looks proud for a wow', () => {
    expect(reactionPose('cheer')).toBe('cheer');
    expect(reactionPose('wow')).toBe('proud');
  });
});
