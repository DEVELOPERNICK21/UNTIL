import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, StyleSheet, useWindowDimensions } from 'react-native';
import { useAppActive } from './Ember';
import { SEASON_LOOKS, type Season } from './season';
import { useReduceMotion } from './useReduceMotion';

/** Few pieces: enough to feel like a holiday, not enough to get in the way of the numbers. */
const PIECES = 18;
/** Three speeds share three loops, so the cost does not grow with the number of pieces. */
const LOOP_MS = [11000, 14000, 18000];
const MARGIN = 24;

/** Same input, same number, so pieces keep their places across re-renders. */
function seeded(n: number): number {
  const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

interface SeasonFallProps {
  season: Season;
  light: boolean;
  paused?: boolean;
}

/**
 * Snow or confetti drifting over a screen. It ignores touches, is invisible to screen readers,
 * stops while the screen is covered and is not drawn at all with Reduce Motion on.
 */
export function SeasonFall({ season, light, paused = false }: SeasonFallProps) {
  const { width, height } = useWindowDimensions();
  const reduceMotion = useReduceMotion();
  const appActive = useAppActive();
  const clocks = useRef(LOOP_MS.map(() => new Animated.Value(0))).current;
  const moving = !reduceMotion && !paused && appActive;

  useEffect(() => {
    if (!moving) return;
    const loops = clocks.map((clock, i) => {
      clock.setValue(0);
      return Animated.loop(
        Animated.timing(clock, {
          toValue: 1,
          duration: LOOP_MS[i],
          easing: Easing.linear,
          useNativeDriver: true,
        }),
      );
    });
    loops.forEach(loop => loop.start());
    return () => loops.forEach(loop => loop.stop());
  }, [moving, clocks]);

  const { fall, colors } = SEASON_LOOKS[season];
  const palette = light ? colors.light : colors.dark;
  const pieces = useMemo(
    () =>
      Array.from({ length: PIECES }, (_, i) => ({
        left: ((i + seeded(i + 1)) / PIECES) * width,
        start: seeded(i + 31),
        size: 3 + Math.round(seeded(i + 61) * 3),
        sway: 8 + seeded(i + 91) * 14,
        opacity: 0.35 + seeded(i + 121) * 0.4,
      })),
    [width],
  );

  if (reduceMotion) return null;

  const travel = height + MARGIN * 2;
  return (
    <Animated.View
      style={StyleSheet.absoluteFill}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {pieces.map((piece, i) => {
        const clock = clocks[i % clocks.length];
        // Each piece starts part of the way down and wraps back to the top when it leaves.
        const wrap = 1 - piece.start;
        const translateY = clock.interpolate({
          inputRange: [0, wrap, Math.min(1, wrap + 0.0001), 1],
          outputRange: [piece.start * travel, travel, 0, piece.start * travel],
        });
        const translateX = clock.interpolate({
          inputRange: [0, 0.25, 0.5, 0.75, 1],
          outputRange: [0, piece.sway, 0, -piece.sway, 0],
        });
        const rotate = clock.interpolate({
          inputRange: [0, 1],
          outputRange: ['0deg', `${(i % 2 === 0 ? 1 : -1) * 720}deg`],
        });
        const confetti = fall === 'confetti';
        return (
          <Animated.View
            key={i}
            style={{
              position: 'absolute',
              top: -MARGIN,
              left: piece.left,
              width: confetti ? piece.size * 2 : piece.size,
              height: piece.size * (confetti ? 0.8 : 1),
              borderRadius: confetti ? 1 : piece.size / 2,
              backgroundColor: palette[i % palette.length],
              opacity: piece.opacity,
              transform: confetti
                ? [{ translateY }, { translateX }, { rotate }]
                : [{ translateY }, { translateX }],
            }}
          />
        );
      })}
    </Animated.View>
  );
}
