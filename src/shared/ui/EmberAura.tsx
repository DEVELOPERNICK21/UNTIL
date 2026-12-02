import React, { useRef } from 'react';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';
import { MOOD_COLOR, PASSED, type EmberMood } from './Ember';
import { dayRingAngle } from './emberTime';

let auraCounter = 0;

type EmberAuraProps = {
  /** Width and height of the square it fills. */
  box: number;
  /** Day progress 0–1. */
  progress: number;
  mood: EmberMood;
};

/**
 * What sits behind the mascot: a soft glow in the colour of the hour, and a thin ring that is the
 * day. Violet is the part that has gone, the pale part is still ahead, and the white dot is now.
 */
export function EmberAura({ box, progress, mood }: EmberAuraProps) {
  const id = useRef(`ember-aura-${++auraCounter}`).current;
  const colors = MOOD_COLOR[mood];
  const p = Math.min(1, Math.max(0, Number.isFinite(progress) ? progress : 0));
  const stroke = Math.max(1.5, box * 0.02);
  const c = box / 2;
  const r = c - stroke * 1.5;
  const length = 2 * Math.PI * r;
  const now = (dayRingAngle(p) * Math.PI) / 180;

  return (
    <Svg width={box} height={box} viewBox={`0 0 ${box} ${box}`}>
      <Defs>
        <RadialGradient id={id} cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor={colors.mid} stopOpacity={0.36} />
          <Stop offset="0.6" stopColor={colors.mid} stopOpacity={0.13} />
          <Stop offset="1" stopColor={colors.mid} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Circle cx={c} cy={c} r={c} fill={`url(#${id})`} />
      <Circle
        cx={c}
        cy={c}
        r={r}
        fill="none"
        stroke={colors.hi}
        strokeOpacity={0.5}
        strokeWidth={stroke}
      />
      {p > 0 ? (
        <Circle
          cx={c}
          cy={c}
          r={r}
          fill="none"
          stroke={PASSED}
          strokeOpacity={0.9}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${length * p} ${length}`}
          rotation={-90}
          origin={`${c}, ${c}`}
        />
      ) : null}
      <Circle
        cx={c + r * Math.sin(now)}
        cy={c - r * Math.cos(now)}
        r={stroke * 1.6}
        fill="#FFFFFF"
      />
    </Svg>
  );
}
