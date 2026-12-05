import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  Alert,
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
  remove,
} from "firebase/database";

import Swipeable from "react-native-gesture-handler/ReanimatedSwipeable";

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
  messageCount: number;
};

type ConversationRowProps = {
  conversation: Conversation;
  onOpen: (id: string) => void;
  onDelete: (id: string) => Promise<void>;
};

function ConversationRow({
  conversation,
  onOpen,
  onDelete,
}: ConversationRowProps) {
  const swipeableRef =
    useRef<any>(null);

  const confirmDelete = () => {
    Alert.alert(
      "Delete conversation?",
      "This conversation will be permanently deleted.",
      [
        {
          text: "Cancel",
          style: "cancel",
          onPress: () => {
            swipeableRef.current?.close();
          },
        },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            await onDelete(
              conversation.id
            );
          },
        },
      ]
    );
  };

  const date = new Date(
    conversation.updatedAt
  ).toLocaleString("fi-FI");

  return (
    <View style={styles.rowContainer}>
      <Swipeable
        ref={swipeableRef}
        friction={2}
        rightThreshold={80}
        overshootRight={false}
        onSwipeableOpen={
          confirmDelete
        }
        renderRightActions={() => (
          <View
            style={
              styles.deleteAction
            }
          >
            <Text
              style={
                styles.deleteActionText
              }
            >
              Delete
            </Text>

            <Text
              style={
                styles.deleteActionSubtext
              }
            >
              conversation
            </Text>
          </View>
        )}
      >
        <Pressable
          style={({ pressed }) => [
            styles.conversationCard,
            pressed &&
              styles.cardPressed,
          ]}
          onPress={() =>
            onOpen(conversation.id)
          }
        >
          <Text
            style={styles.preview}
            numberOfLines={2}
          >
            {conversation.preview}
          </Text>

          <View style={styles.details}>
            <Text style={styles.date}>
              {date}
            </Text>

            <Text
              style={
                styles.messageCount
              }
            >
              {
                conversation.messageCount
              }{" "}
              messages
            </Text>
          </View>

          <Text
            style={styles.openText}
          >
            Open conversation
          </Text>
        </Pressable>
      </Swipeable>
    </View>
  );
}

export default function HistoryScreen({
  navigation,
}: Props) {
  const [
    conversations,
    setConversations,
  ] = useState<Conversation[]>([]);

  const {
    openConversation,
    currentConversationId,
    startNewChat,
  } = useChat();

  useEffect(() => {
    const conversationsRef = ref(
      database,
      "conversations"
    );

    const unsubscribe = onValue(
      conversationsRef,
      (snapshot) => {
        const data =
          snapshot.val();

        if (!data) {
          setConversations([]);
          return;
        }

        const loadedConversations: Conversation[] =
          Object.entries(data).map(
            ([
              conversationId,
              value,
            ]) => {
              const conversation =
                value as {
                  messages?: Record<
                    string,
                    Omit<
                      Message,
                      "id"
                    >
                  >;
                };

              const messages =
                conversation.messages
                  ? Object.values(
                      conversation.messages
                    )
                  : [];

              messages.sort(
                (a, b) =>
                  a.createdAt -
                  b.createdAt
              );

              const firstUserMessage =
                messages.find(
                  (message) =>
                    message.role ===
                    "user"
                );

              const lastMessage =
                messages[
                  messages.length - 1
                ];

              return {
                id: conversationId,

                preview:
                  firstUserMessage
                    ?.content ||
                  "New conversation",

                updatedAt:
                  lastMessage
                    ?.createdAt || 0,

                messageCount:
                  messages.length,
              };
            }
          );

        loadedConversations.sort(
          (a, b) =>
            b.updatedAt -
            a.updatedAt
        );

        setConversations(
          loadedConversations
        );
      }
    );

    return () =>
      unsubscribe();
  }, []);

  const openChat = (
    conversationId: string
  ) => {
    openConversation(
      conversationId
    );

    navigation.navigate(
      "Assistant"
    );
  };

  const deleteConversation =
    async (
      conversationId: string
    ) => {
      try {
        await remove(
          ref(
            database,
            `conversations/${conversationId}`
          )
        );

        // Jos poistetaan juuri aktiivinen
        // keskustelu, aloitetaan tyhjä chat.
        if (
          currentConversationId ===
          conversationId
        ) {
          startNewChat();
        }
      } catch (error) {
        console.error(
          "Could not delete conversation:",
          error
        );

        Alert.alert(
          "Delete failed",
          "The conversation could not be deleted."
        );
      }
    };

  const renderConversation = ({
    item,
  }: {
    item: Conversation;
  }) => {
    return (
      <ConversationRow
        conversation={item}
        onOpen={openChat}
        onDelete={
          deleteConversation
        }
      />
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>
          History
        </Text>

        <Text style={styles.subtitle}>
          Your previous JARVIS
          conversations
        </Text>
      </View>

      {conversations.length ===
      0 ? (
        <View
          style={
            styles.emptyContainer
          }
        >
          <Text
            style={
              styles.emptyTitle
            }
          >
            No conversations yet
          </Text>

          <Text
            style={
              styles.emptyText
            }
          >
            Start a conversation with
            JARVIS and it will appear
            here.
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

const styles =
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor:
        "#000000",
    },

    header: {
      paddingHorizontal: 16,
      paddingTop: 20,
      paddingBottom: 8,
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
    },

    list: {
      padding: 16,
    },

    rowContainer: {
      marginBottom: 12,
      borderRadius: 14,
      overflow: "hidden",
    },

    conversationCard: {
      backgroundColor:
        "#151515",
      borderWidth: 1,
      borderColor:
        "#292929",
      borderRadius: 14,
      padding: 16,
    },

    cardPressed: {
      opacity: 0.7,
    },

    preview: {
      color: "#f5f5f5",
      fontSize: 16,
      fontWeight: "600",
      lineHeight: 22,
    },

    details: {
      flexDirection: "row",
      justifyContent:
        "space-between",
      marginTop: 10,
    },

    date: {
      color: "#737373",
      fontSize: 12,
    },

    messageCount: {
      color: "#737373",
      fontSize: 12,
    },

    openText: {
      color: "#d4d4d4",
      fontSize: 13,
      fontWeight: "600",
      marginTop: 12,
    },

    deleteAction: {
      width: 150,
      backgroundColor:
        "#b91c1c",
      justifyContent:
        "center",
      alignItems: "center",
      paddingHorizontal: 12,
    },

    deleteActionText: {
      color: "#ffffff",
      fontSize: 16,
      fontWeight: "700",
    },

    deleteActionSubtext: {
      color: "#ffffff",
      fontSize: 12,
      marginTop: 2,
      opacity: 0.85,
    },

    emptyContainer: {
      flex: 1,
      justifyContent:
        "center",
      alignItems: "center",
      paddingHorizontal: 40,
    },

    emptyTitle: {
      color: "#d4d4d4",
      fontSize: 18,
      fontWeight: "600",
    },

    emptyText: {
      color: "#737373",
      textAlign: "center",
      marginTop: 8,
      lineHeight: 20,
    },
  });