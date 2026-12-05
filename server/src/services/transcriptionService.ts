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

export async function transcribeAudio(
  audioBuffer: Buffer,
  mimeType: string
): Promise<string> {
  const ai = getGeminiClient();

  const model =
    process.env.GEMINI_MODEL || "gemini-3.8-flash";

  const audioBase64 = audioBuffer.toString("base64");

  const response = await ai.models.generateContent({
    model,
    contents: [
      {
        text: `
Transcribe the spoken audio accurately.

Rules:
- Return only the spoken words.
- Keep the original language.
- Do not translate.
- Do not add explanations.
`,
      },
      {
        inlineData: {
          mimeType,
          data: audioBase64,
        },
      },
    ],
  });

  const transcription = response.text?.trim();

  if (!transcription) {
    throw new Error(
      "Gemini returned an empty transcription"
    );
  }

  return transcription;
}