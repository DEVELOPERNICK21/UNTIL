import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Image,
  Pressable,
  StyleSheet,
  Text as RNText,
  View,
  type AccessibilityActionEvent,
} from 'react-native';
import { getFontFamilyForWeight, Weight } from '../theme';
import { useTranslation } from '../i18n/useTranslation';
import { EmberAura } from './EmberAura';
import { useAppActive, type EmberMood } from './Ember';
import {
  EMBER_POSE_IMAGES,
  isExcitedBurst,
  reactionPose,
  restingPose,
  tapPose,
  type EmberPose,
} from './emberPose';
import { subscribeEmberReactions } from './emberReactions';
import { SEASON_LOOKS } from './season';
import { useSeasonToday } from './SeasonContext';
import { emberAccessibility, emberVitals, timeLeftLabel } from './emberTime';
import { useEmberMotion } from './useEmberMotion';
import { useReduceMotion } from './useReduceMotion';

type EmberMascotProps = {
  /** Day progress 0–1. Drives the mood, the day ring and which pose Ember rests in. */
  progress?: number;
  mood?: EmberMood;
  size?: number;
  animated?: boolean;
  /** Tap and hold both work. Default true. */
  interactive?: boolean;
  /** Stop every loop, e.g. while the screen is covered. Ember keeps its pose. */
  paused?: boolean;
  /** Hop and cheer when the app says something good happened (task done, badge earned). */
  reactive?: boolean;
  /** Called when the user taps Ember (after the reaction starts). */
  onInteract?: () => void;
  /** Called when the user holds Ember, with how much of today is left. Without it Ember shows a bubble. */
  onLongPress?: (timeLeft: string) => void;
};

/** The picture is drawn on a square this much bigger than `size`, so the flame and arms fit. */
const BODY_SCALE = 1.34;
const STAGE_SCALE = 1.55;

/**
 * Ember, the mascot. A small flame in a bowl that waves at the start of the day, smiles through the
 * morning, glows at midday, feels proud in the afternoon, settles at dusk and nods off at night. A
 * thin ring around it is your day and its glow changes colour with the hour. Tap it for a new face,
 * tap it five times for a cheer, or hold it to hear how much of today is left.
 */
export function EmberMascot({
  progress = 0.35,
  mood: moodProp,
  size = 56,
  animated = true,
  interactive = true,
  paused = false,
  reactive = false,
  onInteract,
  onLongPress,
}: EmberMascotProps) {
  const reduceMotion = useReduceMotion();
  const { t } = useTranslation();
  const appActive = useAppActive();
  const vitals = useMemo(() => emberVitals(progress, moodProp), [progress, moodProp]);
  const { mood, sleepy } = vitals;
  const motionOk = !reduceMotion;
  const shouldAnimate = animated && motionOk && !paused && appActive;
  const stage = Math.round(size * STAGE_SCALE);
  const body = Math.round(size * BODY_SCALE);

  const { mounted, play, timing, doHop, doGlow, hop, floatY, breathe, auraOpacity } =
    useEmberMotion({ size, loop: shouldAnimate, sleepy });
  const bubbleOpacity = useRef(new Animated.Value(0)).current;
  const [override, setOverride] = useState<EmberPose | null>(null);
  const [bubble, setBubble] = useState<string | null>(null);
  const pose = override ?? restingPose(mood, sleepy);
  const season = useSeasonToday();

  const poseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const bubbleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tapIndex = useRef(0);
  const tapTimes = useRef<number[]>([]);
  const lastExcited = useRef(0);

  useEffect(() => {
    return () => {
      if (poseTimer.current) clearTimeout(poseTimer.current);
      if (bubbleTimer.current) clearTimeout(bubbleTimer.current);
    };
  }, []);

  const showPose = useCallback(
    (next: EmberPose, ms: number) => {
      setOverride(next);
      if (poseTimer.current) clearTimeout(poseTimer.current);
      poseTimer.current = setTimeout(() => {
        if (mounted.current) setOverride(null);
      }, ms);
    },
    [mounted],
  );

  // The app tells Ember something good happened.
  useEffect(() => {
    if (!reactive) return;
    return subscribeEmberReactions(reaction => {
      if (!shouldAnimate) return;
      showPose(reactionPose(reaction), 1500);
      doHop(reaction === 'cheer' ? 0.16 : 0.1);
      doGlow();
    });
  }, [reactive, shouldAnimate, showPose, doHop, doGlow]);

  const handlePress = useCallback(() => {
    if (!interactive) return;
    onInteract?.();
    void AccessibilityInfo.announceForAccessibility(t('ember.a11y.smile'));
    const now = Date.now();
    tapTimes.current = [...tapTimes.current, now];
    if (isExcitedBurst(tapTimes.current, now, lastExcited.current)) {
      lastExcited.current = now;
      tapTimes.current = [];
      showPose('cheer', 1500);
      if (motionOk) {
        doHop(0.2);
        doGlow();
      }
      return;
    }
    tapTimes.current = tapTimes.current.slice(-4);
    showPose(tapPose(tapIndex.current++), 1200);
    if (motionOk) {
      doHop(0.1);
      doGlow();
    }
  }, [interactive, onInteract, t, showPose, motionOk, doHop, doGlow]);

  const announceTimeLeft = useCallback(() => {
    const label = timeLeftLabel(progress, t);
    void AccessibilityInfo.announceForAccessibility(label);
    return label;
  }, [progress, t]);

  const hideBubble = useCallback(() => {
    if (motionOk) {
      play(timing(bubbleOpacity, 0, 260), () => setBubble(null));
    } else {
      bubbleOpacity.setValue(0);
      setBubble(null);
    }
  }, [bubbleOpacity, motionOk, play, timing]);

  const handleLongPress = useCallback(() => {
    if (!interactive) return;
    const label = announceTimeLeft();
    showPose('curious', 1700);
    if (motionOk) doGlow();
    if (onLongPress) {
      onLongPress(label);
      return;
    }
    setBubble(label);
    bubbleOpacity.setValue(motionOk ? 0 : 1);
    if (motionOk) play(timing(bubbleOpacity, 1, 200));
    if (bubbleTimer.current) clearTimeout(bubbleTimer.current);
    bubbleTimer.current = setTimeout(() => {
      if (mounted.current) hideBubble();
    }, 2600);
  }, [
    interactive,
    announceTimeLeft,
    showPose,
    motionOk,
    doGlow,
    onLongPress,
    bubbleOpacity,
    play,
    timing,
    hideBubble,
    mounted,
  ]);

  const handleAccessibilityAction = useCallback(
    (event: AccessibilityActionEvent) => {
      if (event.nativeEvent.actionName === 'timeLeft') announceTimeLeft();
    },
    [announceTimeLeft],
  );

  return (
    <Pressable
      onPress={handlePress}
      onLongPress={handleLongPress}
      delayLongPress={420}
      disabled={!interactive}
      accessibilityRole={interactive ? 'button' : undefined}
      {...emberAccessibility(t, mood, progress, interactive)}
      onAccessibilityAction={handleAccessibilityAction}
      hitSlop={8}
    >
      <View style={[styles.stage, { width: stage, height: stage }]}>
        <Animated.View style={[styles.layer, { opacity: auraOpacity }]}>
          <EmberAura box={stage} progress={progress} mood={mood} />
        </Animated.View>
        <Animated.View
          style={{
            transform: [{ translateY: hop }, { translateY: floatY }, { scale: breathe }],
          }}
        >
          <Image
            source={EMBER_POSE_IMAGES[pose]}
            style={{ width: body, height: body }}
            resizeMode="contain"
            fadeDuration={0}
            accessible={false}
          />
          {season ? (
            <Image
              source={SEASON_LOOKS[season].hat}
              style={[styles.hat, { width: body, height: body }]}
              resizeMode="contain"
              fadeDuration={0}
              accessible={false}
            />
          ) : null}
        </Animated.View>
      </View>

      {bubble ? (
        <Animated.View
          pointerEvents="none"
          style={[styles.bubbleRow, { opacity: bubbleOpacity, marginBottom: -size * 0.12 }]}
        >
          <View style={styles.bubble}>
            <RNText
              numberOfLines={1}
              style={[styles.bubbleText, { fontFamily: getFontFamilyForWeight(Weight.medium) }]}
            >
              {bubble}
            </RNText>
          </View>
        </Animated.View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  stage: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  layer: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  hat: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  bubbleRow: {
    position: 'absolute',
    bottom: '100%',
    left: 0,
    width: 240,
    alignItems: 'flex-start',
  },
  bubble: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#D9A441',
    backgroundColor: 'rgba(20, 20, 22, 0.94)',
  },
  bubbleText: {
    fontSize: 12,
    color: '#EDEDED',
  },
});
