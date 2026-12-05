import {
  useCallback,
  useRef,
  useState,
} from "react";

import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import DateTimePicker, {
  DateTimePickerEvent,
} from "@react-native-community/datetimepicker";

import { useFocusEffect } from "@react-navigation/native";

import Swipeable from "react-native-gesture-handler/ReanimatedSwipeable";

import {
  cancelScheduledReminder,
  getScheduledReminders,
  requestNotificationPermission,
  scheduleReminderAt,
} from "../services/notifications";

type ReminderItem = {
  id: string;
  body: string;
  scheduledAt: Date;
};

type ReminderRowProps = {
  reminder: ReminderItem;
  onCancel: (
    id: string
  ) => Promise<void>;
};

function ReminderRow({
  reminder,
  onCancel,
}: ReminderRowProps) {
  const swipeableRef =
    useRef<any>(null);

  const confirmCancel = () => {
    Alert.alert(
      "Cancel reminder?",
      `"${reminder.body}" will no longer notify you.`,
      [
        {
          text: "Keep",
          style: "cancel",
          onPress: () => {
            swipeableRef.current?.close();
          },
        },
        {
          text: "Cancel reminder",
          style: "destructive",
          onPress: async () => {
            await onCancel(
              reminder.id
            );
          },
        },
      ]
    );
  };

  return (
    <View style={styles.reminderRow}>
      <Swipeable
        ref={swipeableRef}
        friction={2}
        rightThreshold={80}
        overshootRight={false}
        onSwipeableOpen={
          confirmCancel
        }
        renderRightActions={() => (
          <View
            style={
              styles.cancelAction
            }
          >
            <Text
              style={
                styles.cancelActionTitle
              }
            >
              Cancel
            </Text>

            <Text
              style={
                styles.cancelActionText
              }
            >
              reminder
            </Text>
          </View>
        )}
      >
        <View
          style={
            styles.reminderCard
          }
        >
          <Text
            style={
              styles.reminderBody
            }
          >
            {reminder.body}
          </Text>

          <Text
            style={
              styles.reminderDate
            }
          >
            {reminder.scheduledAt.toLocaleString(
              "fi-FI",
              {
                day: "numeric",
                month: "numeric",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              }
            )}
          </Text>
        </View>
      </Swipeable>
    </View>
  );
}

export default function RemindersScreen() {
  const [reminderText, setReminderText] =
    useState("");

  const [reminders, setReminders] =
    useState<ReminderItem[]>([]);

  const [date, setDate] =
    useState(() => {
      const initialDate =
        new Date();

      initialDate.setHours(
        initialDate.getHours() + 1
      );

      return initialDate;
    });

  const loadReminders =
    useCallback(async () => {
      try {
        const scheduled =
          await getScheduledReminders();

        const loaded: ReminderItem[] =
          scheduled
            .map((item) => {
              const data =
                item.content.data;

              const scheduledAt =
                data?.scheduledAt;

              if (
                typeof scheduledAt !==
                "string"
              ) {
                return null;
              }

              const reminderDate =
                new Date(
                  scheduledAt
                );

              if (
                Number.isNaN(
                  reminderDate.getTime()
                )
              ) {
                return null;
              }

              return {
                id: item.identifier,

                body:
                  item.content.body ||
                  "Reminder",

                scheduledAt:
                  reminderDate,
              };
            })
            .filter(
              (
                item
              ): item is ReminderItem =>
                item !== null
            );

        loaded.sort(
          (a, b) =>
            a.scheduledAt.getTime() -
            b.scheduledAt.getTime()
        );

        setReminders(loaded);
      } catch (error) {
        console.error(
          "Could not load reminders:",
          error
        );
      }
    }, []);

  useFocusEffect(
    useCallback(() => {
      loadReminders();
    }, [loadReminders])
  );

  const handleDateChange = (
    _event: DateTimePickerEvent,
    selectedDate?: Date
  ) => {
    if (!selectedDate) {
      return;
    }

    const updatedDate =
      new Date(date);

    updatedDate.setFullYear(
      selectedDate.getFullYear(),
      selectedDate.getMonth(),
      selectedDate.getDate()
    );

    setDate(updatedDate);
  };

  const handleTimeChange = (
    _event: DateTimePickerEvent,
    selectedTime?: Date
  ) => {
    if (!selectedTime) {
      return;
    }

    const updatedDate =
      new Date(date);

    updatedDate.setHours(
      selectedTime.getHours(),
      selectedTime.getMinutes(),
      0,
      0
    );

    setDate(updatedDate);
  };

  const createReminder =
    async () => {
      const content =
        reminderText.trim();

      if (!content) {
        Alert.alert(
          "Missing reminder",
          "Write what you want to be reminded about."
        );

        return;
      }

      if (
        date.getTime() <=
        Date.now()
      ) {
        Alert.alert(
          "Invalid time",
          "Choose a future date and time."
        );

        return;
      }

      try {
        const granted =
          await requestNotificationPermission();

        if (!granted) {
          Alert.alert(
            "Notifications disabled",
            "Notification permission is required to create reminders."
          );

          return;
        }

        await scheduleReminderAt(
          "JARVIS Reminder",
          content,
          date
        );

        Alert.alert(
          "Reminder created",
          `Reminder set for ${date.toLocaleString(
            "fi-FI",
            {
              day: "numeric",
              month: "numeric",
              year: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            }
          )}`
        );

        setReminderText("");

        const nextDate =
          new Date();

        nextDate.setHours(
          nextDate.getHours() + 1
        );

        setDate(nextDate);

        await loadReminders();
      } catch (error) {
        console.error(
          "Reminder creation failed:",
          error
        );

        Alert.alert(
          "Reminder failed",
          "The reminder could not be created."
        );
      }
    };

  const cancelReminder =
    async (
      identifier: string
    ) => {
      try {
        await cancelScheduledReminder(
          identifier
        );

        await loadReminders();
      } catch (error) {
        console.error(
          "Could not cancel reminder:",
          error
        );

        Alert.alert(
          "Cancel failed",
          "The reminder could not be cancelled."
        );
      }
    };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={
        Platform.OS === "ios"
          ? "padding"
          : undefined
      }
      keyboardVerticalOffset={90}
    >
      <ScrollView
        contentContainerStyle={
          styles.scrollContent
        }
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode={
          Platform.OS === "ios"
            ? "interactive"
            : "on-drag"
        }
      >
        <View style={styles.header}>
          <Text style={styles.title}>
            Reminders
          </Text>

          <Text
            style={styles.subtitle}
          >
            Create and manage your
            upcoming reminders.
          </Text>
        </View>

        <View style={styles.createCard}>
          <Text
            style={
              styles.sectionTitle
            }
          >
            Create reminder
          </Text>

          <Text
            style={styles.label}
          >
            Reminder
          </Text>

          <TextInput
            style={styles.input}
            value={reminderText}
            onChangeText={
              setReminderText
            }
            placeholder="What should I remind you about?"
            placeholderTextColor="#737373"
            multiline
          />

          <View
            style={styles.pickerRow}
          >
            <Text
              style={styles.label}
            >
              Date
            </Text>

            <DateTimePicker
              value={date}
              mode="date"
              display="compact"
              minimumDate={
                new Date()
              }
              onChange={
                handleDateChange
              }
              themeVariant="dark"
            />
          </View>

          <View
            style={styles.pickerRow}
          >
            <Text
              style={styles.label}
            >
              Time
            </Text>

            <DateTimePicker
              value={date}
              mode="time"
              display="compact"
              onChange={
                handleTimeChange
              }
              themeVariant="dark"
            />
          </View>

          <View
            style={styles.summary}
          >
            <Text
              style={
                styles.summaryLabel
              }
            >
              Reminder time
            </Text>

            <Text
              style={
                styles.summaryText
              }
            >
              {date.toLocaleString(
                "fi-FI",
                {
                  day: "numeric",
                  month: "numeric",
                  year: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                }
              )}
            </Text>
          </View>

          <Pressable
            style={[
              styles.createButton,

              !reminderText.trim() &&
                styles.buttonDisabled,
            ]}
            onPress={
              createReminder
            }
            disabled={
              !reminderText.trim()
            }
          >
            <Text
              style={
                styles.createButtonText
              }
            >
              Create Reminder
            </Text>
          </Pressable>
        </View>

        <View
          style={
            styles.upcomingSection
          }
        >
          <Text
            style={
              styles.sectionTitle
            }
          >
            Upcoming reminders
          </Text>

          <Text
            style={
              styles.sectionSubtitle
            }
          >
            Swipe left to cancel a
            reminder.
          </Text>

          {reminders.length ===
          0 ? (
            <View
              style={
                styles.emptyCard
              }
            >
              <Text
                style={
                  styles.emptyText
                }
              >
                No upcoming reminders.
              </Text>
            </View>
          ) : (
            reminders.map(
              (reminder) => (
                <ReminderRow
                  key={reminder.id}
                  reminder={
                    reminder
                  }
                  onCancel={
                    cancelReminder
                  }
                />
              )
            )
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles =
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor:
        "#000000",
    },

    scrollContent: {
      paddingHorizontal: 16,
      paddingBottom: 40,
    },

    header: {
      paddingTop: 20,
      paddingBottom: 16,
    },

    title: {
      color: "#ffffff",
      fontSize: 28,
      fontWeight: "700",
    },

    subtitle: {
      color: "#737373",
      fontSize: 14,
      marginTop: 6,
      lineHeight: 20,
    },

    createCard: {
      backgroundColor:
        "#151515",
      borderWidth: 1,
      borderColor:
        "#292929",
      borderRadius: 14,
      padding: 16,
    },

    sectionTitle: {
      color: "#f5f5f5",
      fontSize: 18,
      fontWeight: "700",
    },

    sectionSubtitle: {
      color: "#737373",
      fontSize: 13,
      marginTop: 5,
      marginBottom: 12,
    },

    label: {
      color: "#d4d4d4",
      fontSize: 15,
      fontWeight: "600",
      marginTop: 16,
    },

    input: {
      minHeight: 52,
      maxHeight: 110,
      backgroundColor:
        "#0d0d0d",
      borderWidth: 1,
      borderColor:
        "#303030",
      borderRadius: 12,
      paddingHorizontal: 14,
      paddingVertical: 12,
      color: "#ffffff",
      fontSize: 16,
      marginTop: 10,
      marginBottom: 4,
    },

    pickerRow: {
      minHeight: 60,
      flexDirection: "row",
      alignItems: "center",
      justifyContent:
        "space-between",
      borderBottomWidth: 1,
      borderBottomColor:
        "#292929",
    },

    summary: {
      backgroundColor:
        "#0d0d0d",
      borderRadius: 12,
      padding: 14,
      marginTop: 18,
    },

    summaryLabel: {
      color: "#737373",
      fontSize: 12,
    },

    summaryText: {
      color: "#ffffff",
      fontSize: 16,
      fontWeight: "600",
      marginTop: 5,
    },

    createButton: {
      backgroundColor:
        "#e5e5e5",
      paddingVertical: 14,
      paddingHorizontal: 18,
      borderRadius: 12,
      marginTop: 18,
      alignItems: "center",
    },

    createButtonText: {
      color: "#000000",
      fontWeight: "700",
    },

    buttonDisabled: {
      opacity: 0.4,
    },

    upcomingSection: {
      marginTop: 28,
    },

    reminderRow: {
      marginBottom: 12,
      borderRadius: 14,
      overflow: "hidden",
    },

    reminderCard: {
      backgroundColor:
        "#151515",
      borderWidth: 1,
      borderColor:
        "#292929",
      borderRadius: 14,
      padding: 16,
    },

    reminderBody: {
      color: "#f5f5f5",
      fontSize: 16,
      fontWeight: "600",
      lineHeight: 22,
    },

    reminderDate: {
      color: "#a3a3a3",
      fontSize: 13,
      marginTop: 8,
    },

    cancelAction: {
      width: 140,
      backgroundColor:
        "#b91c1c",
      justifyContent:
        "center",
      alignItems: "center",
      paddingHorizontal: 10,
    },

    cancelActionTitle: {
      color: "#ffffff",
      fontSize: 16,
      fontWeight: "700",
    },

    cancelActionText: {
      color: "#ffffff",
      fontSize: 12,
      opacity: 0.85,
      marginTop: 2,
    },

    emptyCard: {
      backgroundColor:
        "#101010",
      borderWidth: 1,
      borderColor:
        "#242424",
      borderRadius: 14,
      padding: 20,
    },

    emptyText: {
      color: "#737373",
      textAlign: "center",
    },
  });