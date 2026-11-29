import { useState } from "react";

import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import {
  requestNotificationPermission,
  scheduleReminder,
} from "../services/notifications";

export default function RemindersScreen() {
  const [text, setText] = useState("");

  const createReminder = async () => {
    const reminder = text.trim();

    if (!reminder) {
      return;
    }

    const granted =
      await requestNotificationPermission();

    if (!granted) {
      return;
    }

    await scheduleReminder(
      "JARVIS Reminder",
      reminder,
      10
    );

    setText("");
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>
        Reminders
      </Text>

      <Text style={styles.subtitle}>
        Create a test reminder.
      </Text>

      <TextInput
        style={styles.input}
        value={text}
        onChangeText={setText}
        placeholder="Reminder..."
        placeholderTextColor="#777777"
      />

      <Pressable
        style={styles.button}
        onPress={createReminder}
      >
        <Text style={styles.buttonText}>
          Remind me in 10 seconds
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000000",
    padding: 20,
  },

  title: {
    color: "#ffffff",
    fontSize: 26,
    fontWeight: "700",
  },

  subtitle: {
    color: "#737373",
    marginTop: 7,
    marginBottom: 25,
  },

  input: {
    backgroundColor: "#181818",
    borderWidth: 1,
    borderColor: "#303030",
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 14,
    color: "#ffffff",
    marginBottom: 15,
  },

  button: {
    backgroundColor: "#e5e5e5",
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: "center",
  },

  buttonText: {
    color: "#000000",
    fontWeight: "700",
  },
});