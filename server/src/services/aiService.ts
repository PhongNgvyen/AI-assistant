import { GoogleGenAI } from "@google/genai";

function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY is not configured"
    );
  }

  return new GoogleGenAI({
    apiKey,
  });
}

export type ChatHistoryMessage = {
  role: "user" | "assistant";
  content: string;
};

export type AIResponse =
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

export async function getAIResponse(
  message: string,
  history: ChatHistoryMessage[] = []
): Promise<AIResponse> {
  const ai = getGeminiClient();

  const model =
    process.env.GEMINI_MODEL ||
    "gemini-3.8-flash";

  const now = new Date();

  const currentDateTime =
    now.toLocaleString("sv-SE");

  const conversationHistory =
    history.length > 0
      ? history
          .map((item) => {
            const speaker =
              item.role === "user"
                ? "User"
                : "JARVIS";

            return `${speaker}: ${item.content}`;
          })
          .join("\n")
      : "No previous messages.";

  const interaction =
    await ai.interactions.create({
      model,

      input: `
You are JARVIS, a personal AI assistant inside a mobile application.

Current local date and time:
${currentDateTime}

Conversation history:
${conversationHistory}

Rules:
- Default to Finnish.
- If the user clearly writes in another language, answer in that language.
- If the language is ambiguous, answer in Finnish.
- Keep answers clear and concise.
- Use the conversation history to understand follow-up messages.

Notes:
- Use create_note when the user asks to save something as a note.

Reminders:
- Use create_reminder when the user asks to create a reminder and the reminder time is known.
- Convert relative times such as "huomenna klo 15" or "30 minuutin päästä" into an exact local date and time.
- scheduledAt must use this format:
  YYYY-MM-DDTHH:mm:ss
- Do not include a timezone or Z in scheduledAt.
- The reminder must be in the future.

IMPORTANT:
- If the user asks for a reminder but does not say when, ask when they want the reminder.
- If the conversation history shows that JARVIS already asked when a reminder should happen, and the new user message gives the time, use the reminder content from the previous messages and call create_reminder.

Example conversation:

User:
"Muistuta minua palauttamaan tehtävä"

JARVIS:
"Milloin haluat muistutuksen?"

User:
"Huomenna klo 15"

Tool:
create_reminder
content: "palauttamaan tehtävä"
scheduledAt: exact date tomorrow at 15:00

Current user message:
${message}
`,

      tools: [
        {
          type: "function",
          name: "create_note",
          description:
            "Create a note when the user asks JARVIS to save or remember something.",
          parameters: {
            type: "object",
            properties: {
              content: {
                type: "string",
                description:
                  "The content that should be saved as the note.",
              },
            },
            required: ["content"],
          },
        },

        {
          type: "function",
          name: "create_reminder",
          description:
            "Create a reminder for a specific future date and time.",
          parameters: {
            type: "object",
            properties: {
              content: {
                type: "string",
                description:
                  "What the user wants to be reminded about.",
              },

              scheduledAt: {
                type: "string",
                description:
                  "Exact local reminder date and time in YYYY-MM-DDTHH:mm:ss format.",
              },
            },

            required: [
              "content",
              "scheduledAt",
            ],
          },
        },
      ],
    });

  const functionCall =
    interaction.steps?.find(
      (step) =>
        step.type === "function_call"
    );

  if (
    functionCall &&
    functionCall.type === "function_call"
  ) {
    const args =
      functionCall.arguments as
        | Record<string, unknown>
        | undefined;

    if (
      functionCall.name ===
      "create_note"
    ) {
      const content =
        args?.content;

      if (
        typeof content === "string" &&
        content.trim().length > 0
      ) {
        return {
          type: "tool_call",
          tool: "create_note",
          arguments: {
            content:
              content.trim(),
          },
        };
      }
    }

    if (
      functionCall.name ===
      "create_reminder"
    ) {
      const content =
        args?.content;

      const scheduledAt =
        args?.scheduledAt;

      if (
        typeof content === "string" &&
        content.trim().length > 0 &&
        typeof scheduledAt ===
          "string" &&
        scheduledAt.trim().length > 0
      ) {
        return {
          type: "tool_call",
          tool: "create_reminder",
          arguments: {
            content:
              content.trim(),

            scheduledAt:
              scheduledAt.trim(),
          },
        };
      }
    }
  }

  const reply =
    interaction.output_text?.trim();

  if (!reply) {
    throw new Error(
      "Gemini returned an empty response"
    );
  }

  return {
    type: "message",
    message: reply,
  };
}