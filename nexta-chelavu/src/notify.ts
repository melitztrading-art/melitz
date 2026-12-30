import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { Planned, planNotifications, State } from './logic';

const supported = Platform.OS !== 'web';
if (supported) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
  });
}

export async function askPermission(): Promise<boolean> {
  if (!supported) return true;
  return (await Notifications.requestPermissionsAsync()).granted;
}
export async function hasPermission(): Promise<boolean> {
  if (!supported) return true;
  return (await Notifications.getPermissionsAsync()).granted;
}

function trigger(p: Planned): Notifications.NotificationTriggerInput {
  const T = Notifications.SchedulableTriggerInputTypes;
  const d = new Date(p.at);
  const time = { hour: d.getHours(), minute: d.getMinutes() };
  switch (p.repeat) {
    case 'daily': return { type: T.DAILY, ...time };
    case 'weekly': return { type: T.WEEKLY, weekday: d.getDay() + 1, ...time };
    case 'monthly': return { type: T.MONTHLY, day: d.getDate(), ...time };
    default: return { type: T.DATE, date: d };
  }
}

let queue: Promise<void> = Promise.resolve();
/** Rebuilds every scheduled notification from the saved data, one run at a time, so they cannot drift apart. */
export function syncNotifications(state: State): Promise<void> {
  if (!supported) return queue;
  const run = queue.then(async () => {
    await Notifications.cancelAllScheduledNotificationsAsync();
    for (const p of planNotifications(state, Date.now()))
      await Notifications.scheduleNotificationAsync({
        identifier: p.id, content: { title: p.title, body: p.body, sound: 'default' }, trigger: trigger(p),
      });
  });
  queue = run.catch(() => {});
  return run;
}
