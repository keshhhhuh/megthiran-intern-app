import * as N from 'expo-notifications';
N.setNotificationHandler({ handleNotification: async () => ({ shouldShowAlert: true, shouldPlaySound: false, shouldSetBadge: false }) });
// Schedule a reminder 1 day before each pending deadline (9:00)
export async function remind(tasks) {
  try {
    const p = await N.requestPermissionsAsync(); if (!p.granted) return;
    await N.cancelAllScheduledNotificationsAsync();
    for (const t of tasks.filter(t => t.status !== 'submitted')) {
      const d = new Date(t.deadline + 'T09:00:00'); d.setDate(d.getDate() - 1);
      if (d > new Date()) await N.scheduleNotificationAsync({ content: { title: 'Deadline tomorrow', body: t.title }, trigger: d });
    }
  } catch {}
}
