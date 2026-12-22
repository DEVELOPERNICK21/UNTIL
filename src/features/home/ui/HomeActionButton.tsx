import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { Text } from '../../../shared/ui';
import { Spacing, useTheme } from '../../../shared/theme';
import { timeLeftLabel } from '../../../shared/ui/emberTime';
import { useTranslation } from '../../../shared/i18n/useTranslation';
import { logAnalyticsEvent } from '../../../shared/analytics/analytics';
import type { RootStackParamList } from '../../../shared/navigation/types';
import { useTodayTasks } from '../../tasks';
import { homeActionFor } from '../domain/homeAction';

const HEIGHT = 62;
/** Room the Home list leaves at its end, so the last card can scroll clear of the button. */
export const HOME_ACTION_CLEARANCE = 144;
/** How long "Undo" stays after a task is ticked off. */
const UNDO_MS = 6000;
/** The next task slides into the button, so a quick second tap must not tick it off too. */
const TICK_PAUSE_MS = 700;

/** Dark ink reads well on the orange in both themes. */
const INK_ON_ORANGE = '#1A0E05';
const INK_ON_GREEN = '#FFFFFF';

interface HomeActionButtonProps {
  /** 0–1, for "3h left today". */
  dayProgress: number;
  /** Distance from the bottom of the screen. */
  bottom: number;
  onOpenTasks: () => void;
}

/**
 * The one big button on Home: plan the day, do the next task, or share a finished day. The round
 * button beside it ticks the task off, or adds another once everything is done.
 */
export function HomeActionButton({ dayProgress, bottom, onOpenTasks }: HomeActionButtonProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList, 'Home'>>();
  const { tasks, toggleTask } = useTodayTasks();
  const action = homeActionFor(tasks);
  const [undoId, setUndoId] = useState<string | null>(null);
  const undoTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastTick = useRef(0);

  useEffect(
    () => () => {
      if (undoTimer.current) clearTimeout(undoTimer.current);
    },
    [],
  );

  const record = (control: 'main' | 'tick' | 'add' | 'undo') => {
    // The task's words are the person's own, so only the kind of tap is recorded.
    void logAnalyticsEvent('home_action_tap', { state: action.state, control });
  };

  const openTasks = (control: 'main' | 'add') => {
    record(control);
    onOpenTasks();
  };

  const share = () => {
    record('main');
    navigation.navigate('ShareSnapshot');
  };

  const tick = (taskId: string) => {
    const now = Date.now();
    if (now - lastTick.current < TICK_PAUSE_MS) return;
    lastTick.current = now;
    record('tick');
    toggleTask(taskId);
    setUndoId(taskId);
    if (undoTimer.current) clearTimeout(undoTimer.current);
    undoTimer.current = setTimeout(() => setUndoId(null), UNDO_MS);
  };

  const undo = (taskId: string) => {
    record('undo');
    toggleTask(taskId);
    setUndoId(null);
  };

  // Only offered while that task is still ticked: it may have been changed on the task screen.
  const canUndo = tasks.some(task => task.id === undoId && task.completed);

  const done = action.state === 'done';
  const fill = done ? theme.success : theme.percent;
  const ink = done ? INK_ON_GREEN : INK_ON_ORANGE;

  const title =
    action.state === 'next'
      ? t('home.action.next.title', { task: action.title })
      : t(done ? 'home.action.done.title' : 'home.action.plan.title');
  const body =
    action.state === 'next'
      ? t('home.action.next.body', { count: action.openCount })
      : done
      ? t('home.action.done.body', { count: action.doneCount })
      : t('home.action.plan.body', { time: timeLeftLabel(dayProgress, t) });

  const press = () => {
    if (done) share();
    else openTasks('main');
  };

  return (
    <View style={styles.anchor} pointerEvents="box-none">
      <View style={[styles.fade, { height: bottom + HEIGHT + Spacing[4] }]} pointerEvents="none">
        <Svg width="100%" height="100%">
          <Defs>
            <LinearGradient id="homeActionFade" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={theme.background} stopOpacity={0} />
              <Stop offset="0.35" stopColor={theme.background} stopOpacity={0.98} />
              <Stop offset="1" stopColor={theme.background} stopOpacity={1} />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill="url(#homeActionFade)" />
        </Svg>
      </View>

      <View style={[styles.column, { paddingBottom: bottom }]} pointerEvents="box-none">
        {canUndo && undoId ? (
          <Pressable
            onPress={() => undo(undoId)}
            accessibilityRole="button"
            style={[styles.undo, { backgroundColor: theme.cardLighter, borderColor: theme.divider }]}
          >
            <Text variant="caption" color="primary">
              {t('home.action.undo')}
            </Text>
          </Pressable>
        ) : null}

        <View style={styles.row} pointerEvents="box-none">
          <Pressable
            onPress={press}
            accessibilityRole="button"
            accessibilityLabel={`${title}. ${body}`}
            style={({ pressed }) => [styles.main, { backgroundColor: fill }, pressed && styles.pressed]}
          >
            <Text variant="subtitle" numberOfLines={1} style={{ color: ink }}>
              {title}
            </Text>
            <Text variant="small" numberOfLines={1} style={{ color: ink }}>
              {body}
            </Text>
          </Pressable>

          {action.state !== 'plan' ? (
            <Pressable
              onPress={() => (action.state === 'next' ? tick(action.taskId) : openTasks('add'))}
              accessibilityRole="button"
              accessibilityLabel={
                action.state === 'next'
                  ? t('home.action.next.tickA11y', { task: action.title })
                  : t('home.action.done.addA11y')
              }
              style={({ pressed }) => [
                styles.side,
                { backgroundColor: theme.cardLighter, borderColor: fill },
                pressed && styles.pressed,
              ]}
            >
              <Text variant="title" color="primary">
                {action.state === 'next' ? '✓' : '+'}
              </Text>
            </Pressable>
          ) : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  anchor: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
  },
  fade: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
  },
  column: {
    alignItems: 'center',
    paddingHorizontal: Spacing[4],
    paddingTop: Spacing[3],
  },
  row: {
    flexDirection: 'row',
    width: '100%',
    maxWidth: 520,
    gap: Spacing[2],
  },
  main: {
    flex: 1,
    height: HEIGHT,
    borderRadius: HEIGHT / 2,
    paddingHorizontal: Spacing[4],
    alignItems: 'center',
    justifyContent: 'center',
  },
  side: {
    width: HEIGHT,
    height: HEIGHT,
    borderRadius: HEIGHT / 2,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  undo: {
    marginBottom: Spacing[2],
    paddingHorizontal: Spacing[3],
    paddingVertical: Spacing[2],
    borderRadius: 999,
    borderWidth: 1,
  },
  pressed: {
    opacity: 0.85,
  },
});
