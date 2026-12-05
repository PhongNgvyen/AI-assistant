import { GoogleGenAI } from "@google/genai";

function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured");
  }

  return new GoogleGenAI({
    apiKey,
  });
}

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
        delaySeconds: number;
      };
    };

export async function getAIResponse(
  message: string
): Promise<AIResponse> {
  const ai = getGeminiClient();

  const model =
    process.env.GEMINI_MODEL || "gemini-3.8-flash";

  const interaction = await ai.interactions.create({
    model,
    input: `
You are JARVIS, a personal AI assistant inside a mobile application.

Rules:
- Default to Finnish.
- If the user clearly writes in another language, answer in that language.
- If the language is ambiguous, answer in Finnish.
- Keep answers clear and concise.

Tools:
- Use create_note when the user asks to save, create, add or remember something as a note.
- Use create_reminder when the user asks to be reminded after a specific amount of time.
- Convert reminder time into seconds.
- Do not use tools for normal questions.

Examples:

"Tallenna muistiinpano: osta maitoa"
-> create_note with content "osta maitoa"

"Muistuta minua 30 sekunnin päästä juomaan vettä"
-> create_reminder with content "juomaan vettä" and delaySeconds 30

"Muistuta minua 5 minuutin päästä soittamaan äidille"
-> create_reminder with content "soittamaan äidille" and delaySeconds 300

User message:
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
          "Create a reminder after a specific amount of time.",
        parameters: {
          type: "object",
          properties: {
            content: {
              type: "string",
              description:
                "What the user wants to be reminded about.",
            },
            delaySeconds: {
              type: "number",
              description:
                "How many seconds from now the reminder should trigger.",
            },
          },
          required: [
            "content",
            "delaySeconds",
          ],
        },
      },
    ],
  });

  const functionCall = interaction.steps?.find(
    (step) => step.type === "function_call"
  );

  if (
    functionCall &&
    functionCall.type === "function_call"
  ) {
    const args = functionCall.arguments as
      | Record<string, unknown>
      | undefined;

    if (functionCall.name === "create_note") {
      const content = args?.content;

      if (
        typeof content === "string" &&
        content.trim().length > 0
      ) {
        return {
          type: "tool_call",
          tool: "create_note",
          arguments: {
            content: content.trim(),
          },
        };
      }
    }

    if (functionCall.name === "create_reminder") {
      const content = args?.content;
      const delaySeconds = args?.delaySeconds;

      if (
        typeof content === "string" &&
        content.trim().length > 0 &&
        typeof delaySeconds === "number" &&
        Number.isFinite(delaySeconds) &&
        delaySeconds > 0
      ) {
        return {
          type: "tool_call",
          tool: "create_reminder",
          arguments: {
            content: content.trim(),
            delaySeconds,
          },
        };
      }
    }
  }

  const reply = interaction.output_text?.trim();

  if (!reply) {
    throw new Error("Gemini returned an empty response");
  }

  return {
    type: "message",
    message: reply,
  };
}