import { useEffect, useState } from "react";

import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { NativeStackScreenProps } from "@react-navigation/native-stack";

import {
  onValue,
  ref,
} from "firebase/database";

import { RootStackParamList } from "../../App";

import { database } from "../services/firebase";

import {
  Message,
  useChat,
} from "../context/ChatContext";

type Props = NativeStackScreenProps<
  RootStackParamList,
  "History"
>;

type Conversation = {
  id: string;
  preview: string;
  updatedAt: number;
};

export default function HistoryScreen({
  navigation,
}: Props) {
  const [conversations, setConversations] =
    useState<Conversation[]>([]);

  const { openConversation } = useChat();

  useEffect(() => {
    const conversationsRef = ref(
      database,
      "conversations"
    );

    const unsubscribe = onValue(
      conversationsRef,
      (snapshot) => {
        const data = snapshot.val();

        if (!data) {
          setConversations([]);
          return;
        }

        const loadedConversations: Conversation[] =
          Object.entries(data).map(
            ([conversationId, value]) => {
              const conversation = value as {
                messages?: Record<
                  string,
                  Omit<Message, "id">
                >;
              };

              const messages = conversation.messages
                ? Object.values(
                    conversation.messages
                  )
                : [];

              messages.sort(
                (a, b) =>
                  a.createdAt - b.createdAt
              );

              const firstUserMessage =
                messages.find(
                  (message) =>
                    message.role === "user"
                );

              const lastMessage =
                messages[
                  messages.length - 1
                ];

              return {
                id: conversationId,

                preview:
                  firstUserMessage?.content ||
                  "New conversation",

                updatedAt:
                  lastMessage?.createdAt || 0,
              };
            }
          );

        loadedConversations.sort(
          (a, b) =>
            b.updatedAt - a.updatedAt
        );

        setConversations(
          loadedConversations
        );
      }
    );

    return () => unsubscribe();
  }, []);

  const openChat = (
    conversationId: string
  ) => {
    openConversation(conversationId);

    navigation.navigate("Assistant");
  };

  const renderConversation = ({
    item,
  }: {
    item: Conversation;
  }) => {
    const date = new Date(
      item.updatedAt
    ).toLocaleString();

    return (
      <Pressable
        style={styles.conversationCard}
        onPress={() =>
          openChat(item.id)
        }
      >
        <Text
          style={styles.preview}
          numberOfLines={2}
        >
          {item.preview}
        </Text>

        <Text style={styles.date}>
          {date}
        </Text>
      </Pressable>
    );
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>
        Conversation History
      </Text>

      {conversations.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>
            No conversations yet.
          </Text>
        </View>
      ) : (
        <FlatList
          data={conversations}
          keyExtractor={(item) =>
            item.id
          }
          renderItem={
            renderConversation
          }
          contentContainerStyle={
            styles.list
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000000",
  },

  title: {
    color: "#ffffff",
    fontSize: 24,
    fontWeight: "700",
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 10,
  },

  list: {
    padding: 16,
  },

  conversationCard: {
    backgroundColor: "#151515",
    borderWidth: 1,
    borderColor: "#292929",
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
  },

  preview: {
    color: "#f5f5f5",
    fontSize: 16,
    fontWeight: "600",
  },

  date: {
    color: "#737373",
    fontSize: 12,
    marginTop: 8,
  },

  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },

  emptyText: {
    color: "#737373",
    fontSize: 16,
  },
});