import { Request, Response } from "express";

import { transcribeAudio } from "../services/transcriptionService.js";

type MulterRequest = Request & {
  file?: {
    buffer: Buffer;
    mimetype: string;
  };
};

export async function transcribe(
  req: MulterRequest,
  res: Response
) {
  try {
    if (!req.file) {
      return res.status(400).json({
        error: "Audio file is required",
      });
    }

    const text = await transcribeAudio(
      req.file.buffer,
      req.file.mimetype
    );

    return res.status(200).json({
      text,
    });
  } catch (error) {
    console.error("Transcription error:", error);

    return res.status(500).json({
      error: "Unable to transcribe audio",
    });
  }
}