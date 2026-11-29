import {
  createContext,
  ReactNode,
  useContext,
  useEffect,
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
  addMessage: (
    role: "user" | "assistant",
    content: string
  ) => Promise<void>;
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

  useEffect(() => {
    const messagesRef = ref(database, "messages");

    const unsubscribe = onValue(
      messagesRef,
      (snapshot) => {
        const data = snapshot.val();

        if (!data) {
          setMessages([]);
          return;
        }

        const loadedMessages: Message[] =
          Object.entries(data).map(([id, value]) => {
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
          });

        loadedMessages.sort(
          (a, b) => a.createdAt - b.createdAt
        );

        setMessages(loadedMessages);
      }
    );

    return () => unsubscribe();
  }, []);

  const addMessage = async (
    role: "user" | "assistant",
    content: string
  ) => {
    const messagesRef = ref(database, "messages");

    await push(messagesRef, {
      role,
      content,
      createdAt: Date.now(),
    });
  };

  return (
    <ChatContext.Provider
      value={{
        messages,
        addMessage,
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