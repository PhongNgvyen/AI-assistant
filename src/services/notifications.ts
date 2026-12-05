import * as Notifications from "expo-notifications";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function requestNotificationPermission() {
  const permissions =
    await Notifications.requestPermissionsAsync();

  return permissions.granted;
}

export async function scheduleReminderAt(
  title: string,
  body: string,
  date: Date
) {
  if (date.getTime() <= Date.now()) {
    throw new Error(
      "Reminder date must be in the future"
    );
  }

  return Notifications.scheduleNotificationAsync({
    content: {
      title,
      body,
      sound: true,

      // Tallennetaan aika myös notificationin dataan,
      // jotta se voidaan näyttää Reminders-sivulla.
      data: {
        scheduledAt: date.toISOString(),
      },
    },

    trigger: {
      type:
        Notifications.SchedulableTriggerInputTypes.DATE,
      date,
    },
  });
}

export async function getScheduledReminders() {
  return Notifications.getAllScheduledNotificationsAsync();
}

export async function cancelScheduledReminder(
  identifier: string
) {
  await Notifications.cancelScheduledNotificationAsync(
    identifier
  );
}