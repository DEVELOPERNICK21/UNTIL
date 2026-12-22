import { Platform } from 'react-native';
import { getString, setString } from '../../../shared/persistence/mmkv';
import { STORAGE_KEYS } from '../../../shared/persistence/schema';
import {
  FALLBACK_YEARLY_PRICE,
  TRIAL_REMINDER_DAYS,
} from '../../../config/monetization';
import { formatPreviewEndingMessage } from '../../../config/paywallCopy';
import { TRIAL_DURATION_MS } from '../../../config/accessConstants';
import { requestNotificationPermission } from '../../../shared/platform/notificationPermission';
import { getTrialDayIndex } from '../domain/trialDay';
import { MS_PER_DAY, MS_PER_HOUR } from '../../../shared/time/constants';
import { t } from '../../../shared/i18n/translate';


function reminderCopyForDay(day: number): string {
  return formatPreviewEndingMessage(day, FALLBACK_YEARLY_PRICE);
}

function getInAppShownDays(): Set<number> {
  const raw = getString(STORAGE_KEYS.TRIAL_REMINDERS_INAPP_SHOWN);
  if (!raw) return new Set();
  return new Set(
    raw
      .split(',')
      .map(s => parseInt(s, 10))
      .filter(n => Number.isFinite(n))
  );
}

function markInAppShown(day: number): void {
  const set = getInAppShownDays();
  set.add(day);
  setString(STORAGE_KEYS.TRIAL_REMINDERS_INAPP_SHOWN, [...set].join(','));
}

export function getActiveTrialReminderDay(
  trialStartMs: number | null,
  isPremium: boolean,
  now: number = Date.now()
): number | null {
  if (isPremium || trialStartMs == null) return null;
  const trialEnd = trialStartMs + TRIAL_DURATION_MS;
  if (now > trialEnd) return null;

  const day = getTrialDayIndex(trialStartMs, now);
  const shown = getInAppShownDays();
  for (const d of TRIAL_REMINDER_DAYS) {
    if (day >= d && !shown.has(d)) {
      return d;
    }
  }
  return null;
}

export function recordTrialReminderInAppShown(day: number): void {
  markInAppShown(day);
}

/** Marks today's and earlier in-app reminders as seen, when the payment screen replaces them. */
export function skipTrialRemindersThrough(
  trialStartMs: number,
  now: number = Date.now()
): void {
  const today = getTrialDayIndex(trialStartMs, now);
  for (const day of TRIAL_REMINDER_DAYS) {
    if (today >= day) markInAppShown(day);
  }
}

export function getTrialReminderMessage(
  day: number,
  yearlyPrice: string = FALLBACK_YEARLY_PRICE
): string {
  return formatPreviewEndingMessage(day, yearlyPrice);
}

/**
 * Schedule local notifications for last preview days (Android).
 * `rewrite` is for a language change: it replaces the pending reminders so their text follows
 * the new language, and does nothing if none had been scheduled.
 */
export async function scheduleTrialLocalNotifications(
  trialStartMs: number,
  options: { rewrite?: boolean } = {}
): Promise<void> {
  if (Platform.OS !== 'android') return;
  const alreadyScheduled =
    getString(STORAGE_KEYS.TRIAL_REMINDERS_SCHEDULED) === '1';
  if (options.rewrite ? !alreadyScheduled : alreadyScheduled) return;

  try {
    const notifee = require('@notifee/react-native').default;
    await requestNotificationPermission('trial_reminder');
    await notifee.createChannel({
      id: 'trial',
      name: t('notifications.channel.trial'),
    });
    if (options.rewrite) {
      // Reminders from before ids were set have none, so they are found by their channel.
      const pending: {
        notification?: { id?: string; android?: { channelId?: string } };
      }[] = await notifee.getTriggerNotifications();
      for (const item of pending) {
        const id = item.notification?.id;
        if (id && item.notification?.android?.channelId === 'trial') {
          await notifee.cancelNotification(id);
        }
      }
    }

    const ids: string[] = [];
    for (const day of TRIAL_REMINDER_DAYS) {
      const triggerMs = trialStartMs + (day - 1) * MS_PER_DAY + 10 * MS_PER_HOUR;
      if (triggerMs <= Date.now()) continue;

      const id = await notifee.createTriggerNotification(
        {
          id: `trial-reminder-day-${day}`,
          title: t('notifications.trial.title'),
          body: reminderCopyForDay(day),
          android: { channelId: 'trial' },
        },
        {
          type: require('@notifee/react-native').TriggerType.TIMESTAMP,
          timestamp: triggerMs,
        }
      );
      ids.push(id);
    }

    if (ids.length > 0) {
      setString(STORAGE_KEYS.TRIAL_REMINDERS_SCHEDULED, '1');
    }
  } catch {
    /* Notifee not installed or permission denied */
  }
}

export async function cancelTrialLocalNotifications(): Promise<void> {
  try {
    const notifee = require('@notifee/react-native').default;
    await notifee.cancelAllNotifications();
    setString(STORAGE_KEYS.TRIAL_REMINDERS_SCHEDULED, '');
  } catch {
    //
  }
}
