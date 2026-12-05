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
- Use the create_note tool when the user asks you to save, create, add or remember something as a note.
- Do not use create_note for normal questions.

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
                "The actual content that should be saved as the note.",
            },
          },
          required: ["content"],
        },
      },
    ],
  });

  const functionCall = interaction.steps?.find(
    (step) => step.type === "function_call"
  );

  if (
    functionCall &&
    functionCall.type === "function_call" &&
    functionCall.name === "create_note"
  ) {
    const content =
      functionCall.arguments?.content;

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

  const reply = interaction.output_text?.trim();

  if (!reply) {
    throw new Error("Gemini returned an empty response");
  }

  return {
    type: "message",
    message: reply,
  };
}