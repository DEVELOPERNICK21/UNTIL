import { useCallback, useEffect, useMemo, useRef } from 'react';
import { Animated, Easing } from 'react-native';
import { waveKeyframes } from './emberTime';

type Options = {
  size: number;
  /** Float and breathe only while this is true. Hops still play, because a tap asked for them. */
  loop: boolean;
  sleepy: boolean;
};

/**
 * The motion behind the mascot: a slow float and breath on one native loop, a hop, and a glow that
 * swells on a good moment. Every animation is stopped when the component goes, so nothing touches
 * state after unmount.
 */
export function useEmberMotion({ size, loop, sleepy }: Options) {
  const life = useRef(new Animated.Value(0)).current;
  const hop = useRef(new Animated.Value(0)).current;
  const boost = useRef(new Animated.Value(0)).current;
  const mounted = useRef(true);
  const running = useRef(new Set<Animated.CompositeAnimation>()).current;

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      running.forEach(a => a.stop());
      running.clear();
    };
  }, [running]);

  const play = useCallback(
    (anim: Animated.CompositeAnimation, onDone?: () => void) => {
      running.add(anim);
      anim.start(({ finished }) => {
        running.delete(anim);
        if (finished && mounted.current) onDone?.();
      });
    },
    [running],
  );

  const timing = useCallback(
    (value: Animated.Value, toValue: number, duration: number, easing = Easing.inOut(Easing.sin)) =>
      Animated.timing(value, { toValue, duration, easing, useNativeDriver: true }),
    [],
  );

  const doHop = useCallback(
    (height: number) => {
      hop.setValue(0);
      play(
        Animated.sequence([
          timing(hop, -size * height, 150, Easing.out(Easing.quad)),
          timing(hop, 0, 280, Easing.bounce),
        ]),
      );
    },
    [hop, play, size, timing],
  );

  const doGlow = useCallback(() => {
    boost.setValue(0);
    play(Animated.sequence([timing(boost, 1, 200), timing(boost, 0, 900)]));
  }, [boost, play, timing]);

  useEffect(() => {
    life.setValue(0);
    if (!loop) return;
    const anim = Animated.loop(
      Animated.timing(life, {
        toValue: 1,
        duration: sleepy ? 14400 : 9600,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    anim.start();
    return () => anim.stop();
  }, [loop, sleepy, life]);

  const frames = useMemo(
    () => ({
      float: waveKeyframes(3, size * 0.035, -size * 0.01),
      breathe: waveKeyframes(2, 0.018, 1.008),
      pulse: waveKeyframes(4, 0.1, 0.9),
    }),
    [size],
  );

  return {
    mounted,
    play,
    timing,
    doHop,
    doGlow,
    hop,
    floatY: life.interpolate(frames.float),
    breathe: life.interpolate(frames.breathe),
    auraOpacity: Animated.add(
      life.interpolate(frames.pulse),
      boost.interpolate({ inputRange: [0, 1], outputRange: [0, 0.4] }),
    ),
  };
}
