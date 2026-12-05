import {
  createContext,
  ReactNode,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

import {
  onValue,
  push,
  ref,
} from "firebase/database";

import { database } from "../services/firebase";

export type Message = {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: number;
};

type ChatContextType = {
  messages: Message[];
  currentConversationId: string | null;

  addMessage: (
    role: "user" | "assistant",
    content: string
  ) => Promise<void>;

  startNewChat: () => void;

  openConversation: (
    conversationId: string
  ) => void;
};

const ChatContext = createContext<
  ChatContextType | undefined
>(undefined);

export function ChatProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [messages, setMessages] = useState<Message[]>([]);

  const [
    currentConversationId,
    setCurrentConversationId,
  ] = useState<string | null>(null);

  const conversationIdRef =
    useRef<string | null>(null);

  useEffect(() => {
    if (!currentConversationId) {
      setMessages([]);
      return;
    }

    const messagesRef = ref(
      database,
      `conversations/${currentConversationId}/messages`
    );

    const unsubscribe = onValue(
      messagesRef,
      (snapshot) => {
        const data = snapshot.val();

        if (!data) {
          setMessages([]);
          return;
        }

        const loadedMessages: Message[] =
          Object.entries(data).map(
            ([id, value]) => {
              const message = value as {
                role: "user" | "assistant";
                content: string;
                createdAt: number;
              };

              return {
                id,
                role: message.role,
                content: message.content,
                createdAt: message.createdAt,
              };
            }
          );

        loadedMessages.sort(
          (a, b) =>
            a.createdAt - b.createdAt
        );

        setMessages(loadedMessages);
      }
    );

    return () => unsubscribe();
  }, [currentConversationId]);

  const getConversationId = () => {
    if (conversationIdRef.current) {
      return conversationIdRef.current;
    }

    const newConversationRef = push(
      ref(database, "conversations")
    );

    const newConversationId =
      newConversationRef.key;

    if (!newConversationId) {
      throw new Error(
        "Could not create conversation ID"
      );
    }

    conversationIdRef.current =
      newConversationId;

    setCurrentConversationId(
      newConversationId
    );

    return newConversationId;
  };

  const addMessage = async (
    role: "user" | "assistant",
    content: string
  ) => {
    const conversationId =
      getConversationId();

    const messagesRef = ref(
      database,
      `conversations/${conversationId}/messages`
    );

    await push(messagesRef, {
      role,
      content,
      createdAt: Date.now(),
    });
  };

  const startNewChat = () => {
    conversationIdRef.current = null;

    setCurrentConversationId(null);
    setMessages([]);
  };

  const openConversation = (
    conversationId: string
  ) => {
    conversationIdRef.current =
      conversationId;

    setCurrentConversationId(
      conversationId
    );
  };

  return (
    <ChatContext.Provider
      value={{
        messages,
        currentConversationId,
        addMessage,
        startNewChat,
        openConversation,
      }}
    >
      {children}
    </ChatContext.Provider>
  );
}

export function useChat() {
  const context = useContext(ChatContext);

  if (!context) {
    throw new Error(
      "useChat must be used inside ChatProvider"
    );
  }

  return context;
}