import {
  FlatList,
  StyleSheet,
  Text,
  View,
} from "react-native";

import {
  Message,
  useChat,
} from "../context/ChatContext";

export default function HistoryScreen() {
  const { messages } = useChat();

  const renderMessage = ({
    item,
  }: {
    item: Message;
  }) => {
    const isUser = item.role === "user";

    return (
      <View
        style={[
          styles.messageCard,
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
    <View style={styles.container}>
      <Text style={styles.title}>
        Conversation History
      </Text>

      <Text style={styles.subtitle}>
        Your current conversation with JARVIS.
      </Text>

      {messages.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>
            No conversations
          </Text>

          <Text style={styles.emptyText}>
            Start a conversation with JARVIS.
          </Text>
        </View>
      ) : (
        <FlatList
          data={messages}
          keyExtractor={(item) => item.id}
          renderItem={renderMessage}
          contentContainerStyle={styles.messageList}
        />
      )}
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

  emptyCard: {
    backgroundColor: "#121212",
    borderWidth: 1,
    borderColor: "#292929",
    borderRadius: 14,
    padding: 20,
  },

  emptyTitle: {
    color: "#e5e5e5",
    fontSize: 16,
    fontWeight: "600",
  },

  emptyText: {
    color: "#737373",
    marginTop: 7,
  },

  messageList: {
    paddingBottom: 20,
  },

  messageCard: {
    padding: 14,
    borderRadius: 14,
    marginBottom: 12,
  },

  userMessage: {
    backgroundColor: "#333333",
  },

  assistantMessage: {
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
});