import {
  Request,
  Response,
} from "express";

import {
  ChatHistoryMessage,
  getAIResponse,
} from "../services/aiService.js";

type ChatRequestBody = {
  message?: unknown;
  history?: unknown;
};

export async function chat(
  req: Request<
    {},
    {},
    ChatRequestBody
  >,
  res: Response
) {
  try {
    const {
      message,
      history,
    } = req.body;

    if (
      typeof message !== "string" ||
      message.trim().length === 0
    ) {
      return res.status(400).json({
        error: "Message is required",
      });
    }

    let parsedHistory: ChatHistoryMessage[] =
      [];

    if (Array.isArray(history)) {
      parsedHistory = history
        .filter((item) => {
          if (
            typeof item !== "object" ||
            item === null
          ) {
            return false;
          }

          const value =
            item as Record<
              string,
              unknown
            >;

          return (
            (value.role === "user" ||
              value.role ===
                "assistant") &&
            typeof value.content ===
              "string"
          );
        })
        .map((item) => {
          const value =
            item as {
              role:
                | "user"
                | "assistant";
              content: string;
            };

          return {
            role: value.role,
            content:
              value.content,
          };
        });
    }

    const result =
      await getAIResponse(
        message.trim(),
        parsedHistory
      );

    return res
      .status(200)
      .json(result);
  } catch (error) {
    console.error(
      "Chat error:",
      error
    );

    return res.status(500).json({
      error:
        "Unable to generate AI response",
    });
  }
}