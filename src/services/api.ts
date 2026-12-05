import { fetch } from "expo/fetch";
import { File } from "expo-file-system";

const API_URL = process.env.EXPO_PUBLIC_API_URL;

console.log("API URL:", API_URL);

export type ChatHistoryMessage = {
  role: "user" | "assistant";
  content: string;
};

export type ChatResponse =
  | {
      type: "message";
      message: string;
    }
  | {
      type: "tool_call";
      tool: "create_note";
      arguments: {
        content: string;
      };
    }
  | {
      type: "tool_call";
      tool: "create_reminder";
      arguments: {
        content: string;
        scheduledAt: string;
      };
    };

type TranscriptionResponse = {
  text: string;
};

export async function sendChatMessage(
  message: string,
  history: ChatHistoryMessage[] = []
): Promise<ChatResponse> {
  if (!API_URL) {
    throw new Error(
      "EXPO_PUBLIC_API_URL is not configured"
    );
  }

  const response = await fetch(
    `${API_URL}/api/chat`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        message,
        history,
      }),
    }
  );

  if (!response.ok) {
    throw new Error(
      `Backend request failed: ${response.status}`
    );
  }

  const data: ChatResponse =
    await response.json();

  return data;
}

export async function transcribeAudio(
  audioUri: string
): Promise<string> {
  if (!API_URL) {
    throw new Error(
      "EXPO_PUBLIC_API_URL is not configured"
    );
  }

  const audioFile =
    new File(audioUri);

  const formData =
    new FormData();

  formData.append(
    "audio",
    audioFile,
    "recording.m4a"
  );

  const response = await fetch(
    `${API_URL}/api/transcribe`,
    {
      method: "POST",
      body: formData,
    }
  );

  if (!response.ok) {
    throw new Error(
      `Transcription failed: ${response.status}`
    );
  }

  const data: TranscriptionResponse =
    await response.json();

  return data.text;
}