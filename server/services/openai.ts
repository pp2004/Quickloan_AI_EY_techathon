import OpenAI from "openai";

let client: OpenAI | null = null;

if (process.env.OPENAI_API_KEY) {
  client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  console.log("[OpenAI] Initialized with API key");
} else {
  console.warn("[OpenAI] OPENAI_API_KEY not set - AI features will use fallback responses");
}

export const isOpenAIConfigured = (): boolean => client !== null;

export interface ChatMessage {
  role: "user" | "model";
  parts: { text: string }[];
}

export interface OpenAIChatOptions {
  systemInstruction?: string;
  history?: ChatMessage[];
  jsonResponse?: boolean;
  maxRetries?: number;
  timeoutMs?: number;
}

export class TimeoutError extends Error {
  constructor(timeoutMs: number) {
    super(`Request timed out after ${timeoutMs}ms`);
    this.name = 'TimeoutError';
  }
}

async function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export async function generateChatResponse(
  userMessage: string,
  options: OpenAIChatOptions = {}
): Promise<string> {
  if (!client) {
    throw new Error("OpenAI not configured - OPENAI_API_KEY required");
  }

  const { systemInstruction, history = [], jsonResponse = false, maxRetries = 3, timeoutMs = 30000 } = options;

  const messages: OpenAI.ChatCompletionMessageParam[] = [];
  
  if (systemInstruction) {
    messages.push({ role: "system", content: systemInstruction });
  }
  
  for (const msg of history) {
    messages.push({
      role: msg.role === "user" ? "user" : "assistant",
      content: msg.parts.map(p => p.text).join("\n")
    });
  }
  
  messages.push({ role: "user", content: userMessage });

  let lastError: unknown = null;
  
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
    
    try {
      const response = await client.chat.completions.create({
        model: "gpt-4o-mini",
        messages,
        ...(jsonResponse && { response_format: { type: "json_object" } }),
      }, { signal: controller.signal });

      clearTimeout(timeoutId);
      return response.choices[0]?.message?.content || "";
    } catch (error: unknown) {
      clearTimeout(timeoutId);
      lastError = error;
      const errorObj = error as { status?: number; message?: string; name?: string };
      
      // Check for abort/timeout or rate limit
      const isAborted = errorObj.name === 'AbortError' || controller.signal.aborted;
      const isRateLimited = errorObj.status === 429;
      
      if (isRateLimited || isAborted) {
        const retryDelay = Math.pow(2, attempt) * 1000 + Math.random() * 1000;
        const reason = isRateLimited ? 'Rate limited' : 'Timed out';
        console.log(`[OpenAI] ${reason}, retrying in ${Math.round(retryDelay)}ms (attempt ${attempt + 1}/${maxRetries})`);
        await sleep(retryDelay);
        continue;
      }
      
      throw error;
    }
  }
  
  // All retries exhausted - throw a timeout error that can be caught by caller
  throw new TimeoutError(timeoutMs);
}

export async function generateContent(prompt: string): Promise<string> {
  if (!client) {
    throw new Error("OpenAI not configured - OPENAI_API_KEY required");
  }

  const response = await client.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [{ role: "user", content: prompt }],
  });

  return response.choices[0]?.message?.content || "";
}
