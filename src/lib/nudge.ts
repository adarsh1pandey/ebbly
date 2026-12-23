import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

const CHANNEL = 'gentle-nudge';

/** Kind words only. The nudge never counts what's left undone. */
const MESSAGES = [
  'One small thing is plenty today.',
  'How\u2019s your energy? Pick something that fits.',
  'A fresh start is waiting. No catching up needed.',
  'Even five minutes counts. Want to pick one thing?',
];

export function pickMessage(dayOfYear: number): string {
  return MESSAGES[Math.abs(dayOfYear) % MESSAGES.length];
}

export async function ensureChannel() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL, {
    name: 'Daily gentle nudge',
    // The enum is re-exported through `export *`, which the import plugin can't follow.
    // eslint-disable-next-line import/namespace
    importance: Notifications.AndroidImportance.DEFAULT,
  });
}

/** Asks for permission only when the person turns the nudge on. */
export async function enableNudge(hour: number, minute: number): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  const current = await Notifications.getPermissionsAsync();
  let granted = current.granted;
  if (!granted && current.canAskAgain) {
    const asked = await Notifications.requestPermissionsAsync();
    granted = asked.granted;
  }
  if (!granted) return false;
  await ensureChannel();
  await Notifications.cancelAllScheduledNotificationsAsync();
  const start = new Date(new Date().getFullYear(), 0, 0).getTime();
  const day = Math.floor((Date.now() - start) / 86_400_000);
  await Notifications.scheduleNotificationAsync({
    content: { title: 'Ebbly', body: pickMessage(day) },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour,
      minute,
      channelId: CHANNEL,
    },
  });
  return true;
}

export async function disableNudge() {
  if (Platform.OS === 'web') return;
  await Notifications.cancelAllScheduledNotificationsAsync();
}
