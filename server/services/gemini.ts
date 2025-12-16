import { GoogleGenAI } from "@google/genai";

// DON'T DELETE THIS COMMENT
// Follow these instructions when using this blueprint:
// - Note that the newest Gemini model series is "gemini-2.5-flash" or gemini-2.5-pro"
//   - do not change this unless explicitly requested by the user

let ai: GoogleGenAI | null = null;

if (process.env.GEMINI_API_KEY) {
  ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  console.log("[Gemini AI] Initialized with API key");
} else {
  console.warn("[Gemini AI] GEMINI_API_KEY not set - AI features will use fallback responses");
}

export const isGeminiConfigured = (): boolean => ai !== null;

export interface ChatMessage {
  role: "user" | "model";
  parts: { text: string }[];
}

export interface GeminiChatOptions {
  systemInstruction?: string;
  history?: ChatMessage[];
  jsonResponse?: boolean;
  maxRetries?: number;
}

async function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function parseRetryDelay(error: unknown): number | null {
  if (error && typeof error === 'object' && 'message' in error) {
    const message = String((error as { message: string }).message);
    const match = message.match(/retry in (\d+(?:\.\d+)?)/i);
    if (match) {
      return Math.ceil(parseFloat(match[1]) * 1000);
    }
  }
  return null;
}

export async function generateChatResponse(
  userMessage: string,
  options: GeminiChatOptions = {}
): Promise<string> {
  if (!ai) {
    throw new Error("Gemini AI not configured - GEMINI_API_KEY required");
  }

  const { systemInstruction, history = [], jsonResponse = false, maxRetries = 3 } = options;

  const contents = [
    ...history,
    { role: "user" as const, parts: [{ text: userMessage }] }
  ];

  let lastError: unknown = null;
  
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents,
        config: {
          systemInstruction,
          ...(jsonResponse && { responseMimeType: "application/json" }),
        },
      });

      return response.text || "";
    } catch (error: unknown) {
      lastError = error;
      const errorObj = error as { status?: number };
      
      if (errorObj.status === 429) {
        const retryDelay = parseRetryDelay(error) || (Math.pow(2, attempt) * 1000 + Math.random() * 1000);
        console.log(`[Gemini AI] Rate limited, retrying in ${Math.round(retryDelay)}ms (attempt ${attempt + 1}/${maxRetries})`);
        await sleep(retryDelay);
        continue;
      }
      
      throw error;
    }
  }
  
  throw lastError;
}

export async function generateContent(prompt: string): Promise<string> {
  if (!ai) {
    throw new Error("Gemini AI not configured - GEMINI_API_KEY required");
  }

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: prompt,
  });

  return response.text || "";
}
