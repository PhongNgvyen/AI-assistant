import { useState } from "react";
import * as Speech from "expo-speech";

import {
  AudioModule,
  RecordingPresets,
  setAudioModeAsync,
  useAudioRecorder,
  useAudioRecorderState,
} from "expo-audio";

import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { NativeStackScreenProps } from "@react-navigation/native-stack";

import {
  push,
  ref,
} from "firebase/database";

import { RootStackParamList } from "../../App";

import {
  sendChatMessage,
  transcribeAudio,
} from "../services/api";

import { database } from "../services/firebase";

import {
  requestNotificationPermission,
  scheduleReminder,
} from "../services/notifications";

import {
  Message,
  useChat,
} from "../context/ChatContext";

type Props = NativeStackScreenProps<
  RootStackParamList,
  "Assistant"
>;

export default function AssistantScreen({
  navigation,
}: Props) {
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [transcribing, setTranscribing] =
    useState(false);

  const {
    messages,
    addMessage,
    startNewChat,
  } = useChat();

  const audioRecorder = useAudioRecorder(
    RecordingPresets.HIGH_QUALITY
  );

  const recorderState =
    useAudioRecorderState(audioRecorder);

  const startRecording = async () => {
    try {
      const permission =
        await AudioModule.requestRecordingPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          "Microphone permission",
          "Microphone permission is required."
        );

        return;
      }

      await setAudioModeAsync({
        allowsRecording: true,
        playsInSilentMode: true,
      });

      await audioRecorder.prepareToRecordAsync();

      audioRecorder.record();
    } catch (error) {
      console.error(
        "Recording start failed:",
        error
      );
    }
  };

  const stopRecording = async () => {
    try {
      await audioRecorder.stop();

      const audioUri = audioRecorder.uri;

      await setAudioModeAsync({
        allowsRecording: false,
        playsInSilentMode: true,
      });

      if (!audioUri) {
        console.error(
          "No audio recording found"
        );

        return;
      }

      setTranscribing(true);

      const text =
        await transcribeAudio(audioUri);

      setInput(text);
    } catch (error) {
      console.error(
        "Audio transcription failed:",
        error
      );

      Alert.alert(
        "Transcription failed",
        "JARVIS could not understand the recording."
      );
    } finally {
      setTranscribing(false);
    }
  };

  const sendMessage = async () => {
    const message = input.trim();

    if (!message || loading) {
      return;
    }

    setInput("");
    setLoading(true);

    try {
      await addMessage("user", message);

      const result =
        await sendChatMessage(message);

      if (result.type === "tool_call") {
        if (result.tool === "create_note") {
          const content =
            result.arguments.content;

          const notesRef =
            ref(database, "notes");

          await push(notesRef, {
            content,
          });

          const confirmation =
            `Muistiinpano tallennettu: ${content}`;

          await addMessage(
            "assistant",
            confirmation
          );

          Speech.speak(confirmation, {
            language: "fi-FI",
            rate: 1.0,
          });

          return;
        }

        if (result.tool === "create_reminder") {
          const granted =
            await requestNotificationPermission();

          if (!granted) {
            await addMessage(
              "assistant",
              "Ilmoituslupaa ei ole annettu."
            );

            return;
          }

          const {
            content,
            delaySeconds,
          } = result.arguments;

          await scheduleReminder(
            "JARVIS Reminder",
            content,
            delaySeconds
          );

          const confirmation =
            `Muistutus asetettu: ${content}`;

          await addMessage(
            "assistant",
            confirmation
          );

          Speech.speak(confirmation, {
            language: "fi-FI",
            rate: 1.0,
          });

          return;
        }
      }

      if (result.type === "message") {
        await addMessage(
          "assistant",
          result.message
        );

        Speech.speak(result.message, {
          language: "fi-FI",
          rate: 1.0,
        });
      }
    } catch (error) {
      console.error(
        "Chat request failed:",
        error
      );

      await addMessage(
        "assistant",
        "Could not connect to JARVIS backend."
      );
    } finally {
      setLoading(false);
    }
  };

  const renderMessage = ({
    item,
  }: {
    item: Message;
  }) => {
    const isUser = item.role === "user";

    return (
      <View
        style={[
          styles.messageContainer,
          isUser
            ? styles.userMessage
            : styles.assistantMessage,
        ]}
      >
        <Text style={styles.roleText}>
          {isUser ? "YOU" : "JARVIS"}
        </Text>

        <Text style={styles.messageText}>
          {item.content}
        </Text>
      </View>
    );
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
      <View style={styles.topNavigation}>
        <Pressable
          style={styles.navigationButton}
          onPress={startNewChat}
        >
          <Text style={styles.navigationText}>
            New Chat
          </Text>
        </Pressable>

        <Pressable
          style={styles.navigationButton}
          onPress={() =>
            navigation.navigate("History")
          }
        >
          <Text style={styles.navigationText}>
            History
          </Text>
        </Pressable>

        <Pressable
          style={styles.navigationButton}
          onPress={() =>
            navigation.navigate("Notes")
          }
        >
          <Text style={styles.navigationText}>
            Notes
          </Text>
        </Pressable>

        <Pressable
          style={styles.navigationButton}
          onPress={() =>
            navigation.navigate("Reminders")
          }
        >
          <Text style={styles.navigationText}>
            Reminders
          </Text>
        </Pressable>
      </View>

      {messages.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.logo}>
            JARVIS
          </Text>

          <Text style={styles.subtitle}>
            Personal AI Assistant
          </Text>

          <Text style={styles.status}>
            System ready
          </Text>

          <Text style={styles.description}>
            How can I help you?
          </Text>
        </View>
      ) : (
        <FlatList
          data={messages}
          keyExtractor={(item) => item.id}
          renderItem={renderMessage}
          contentContainerStyle={
            styles.messageList
          }
        />
      )}

      {loading && (
        <View style={styles.loadingContainer}>
          <ActivityIndicator />

          <Text style={styles.loadingText}>
            JARVIS is thinking...
          </Text>
        </View>
      )}

      {transcribing && (
        <View style={styles.loadingContainer}>
          <ActivityIndicator />

          <Text style={styles.loadingText}>
            Transcribing...
          </Text>
        </View>
      )}

      <View style={styles.inputArea}>
        <TextInput
          style={styles.input}
          value={input}
          onChangeText={setInput}
          placeholder="Message JARVIS..."
          placeholderTextColor="#777777"
          multiline
          editable={
            !loading &&
            !transcribing
          }
        />

        <Pressable
          style={[
            styles.micButton,
            recorderState.isRecording &&
              styles.micButtonRecording,
            transcribing &&
              styles.buttonDisabled,
          ]}
          onPress={
            recorderState.isRecording
              ? stopRecording
              : startRecording
          }
          disabled={transcribing}
        >
          <Text style={styles.micButtonText}>
            {recorderState.isRecording
              ? "Stop"
              : "Mic"}
          </Text>
        </Pressable>

        <Pressable
          style={[
            styles.sendButton,
            (loading ||
              transcribing) &&
              styles.sendButtonDisabled,
          ]}
          onPress={sendMessage}
          disabled={
            loading ||
            transcribing
          }
        >
          <Text style={styles.sendButtonText}>
            Send
          </Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000000",
  },

  topNavigation: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#242424",
  },

  navigationButton: {
    backgroundColor: "#151515",
    borderWidth: 1,
    borderColor: "#333333",
    paddingVertical: 9,
    paddingHorizontal: 18,
    borderRadius: 10,
  },

  navigationText: {
    color: "#d4d4d4",
    fontWeight: "600",
  },

  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },

  logo: {
    fontSize: 44,
    fontWeight: "800",
    color: "#ffffff",
    letterSpacing: 8,
  },

  subtitle: {
    color: "#a3a3a3",
    fontSize: 16,
    marginTop: 10,
  },

  status: {
    color: "#d4d4d4",
    marginTop: 30,
    fontWeight: "500",
  },

  description: {
    color: "#737373",
    marginTop: 10,
  },

  messageList: {
    padding: 16,
    paddingBottom: 20,
  },

  messageContainer: {
    maxWidth: "85%",
    padding: 14,
    borderRadius: 14,
    marginVertical: 6,
  },

  userMessage: {
    alignSelf: "flex-end",
    backgroundColor: "#333333",
  },

  assistantMessage: {
    alignSelf: "flex-start",
    backgroundColor: "#151515",
    borderWidth: 1,
    borderColor: "#292929",
  },

  roleText: {
    color: "#a3a3a3",
    fontSize: 10,
    fontWeight: "700",
    marginBottom: 5,
  },

  messageText: {
    color: "#f5f5f5",
    fontSize: 16,
    lineHeight: 22,
  },

  loadingContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },

  loadingText: {
    color: "#737373",
    fontSize: 14,
  },

  inputArea: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
    padding: 12,
    borderTopWidth: 1,
    borderTopColor: "#242424",
    backgroundColor: "#080808",
  },

  input: {
    flex: 1,
    minHeight: 46,
    maxHeight: 110,
    backgroundColor: "#181818",
    borderWidth: 1,
    borderColor: "#303030",
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 12,
    color: "#ffffff",
  },

  micButton: {
    backgroundColor: "#2a2a2a",
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderRadius: 18,
  },

  micButtonRecording: {
    backgroundColor: "#555555",
  },

  micButtonText: {
    color: "#ffffff",
    fontWeight: "700",
  },

  buttonDisabled: {
    opacity: 0.5,
  },

  sendButton: {
    backgroundColor: "#e5e5e5",
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderRadius: 18,
  },

  sendButtonDisabled: {
    opacity: 0.5,
  },

  sendButtonText: {
    color: "#000000",
    fontWeight: "700",
  },
});