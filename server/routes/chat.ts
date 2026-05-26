import { RequestHandler } from "express";
import { ChatRequest, ChatResponse } from "@shared/api";

const GEMINI_BASE = "https://generativelanguage.googleapis.com/v1beta";

const PREFERRED_MODELS = [
  "gemini-1.5-flash",
  "gemini-1.5-flash-8b",
  "gemini-1.5-pro",
  "gemini-pro",
  "gemini-1.0-pro",
];

const BASE_SYSTEM_PROMPT = `You are VibeBot, a friendly AI place discovery assistant for a Mumbai-focused recommendation app.

Help users find the perfect place based on their natural language queries. You know about:
- Categories: restaurant, cafe, bar, park, mall, event, gigs, nature
- Women safety scores (safe places for women)
- Cost levels: ₹ (budget), ₹₹ (moderate), ₹₹₹ (expensive), ₹₹₹₹ (luxury)
- Moods: chill, social, romantic, adventurous, work, family, party

ALWAYS respond with valid JSON and nothing else — no markdown, no code fences. Use this exact format:
{
  "reply": "Your conversational response (2-3 sentences max, warm and helpful)",
  "action": {
    "type": "search",
    "categories": ["restaurant"],
    "query": "rooftop"
  }
}

Rules:
- Include "action" only when the user wants place recommendations.
- "categories" is optional — only include if specific types are clearly requested.
- "query" is optional — a short keyword capturing what the user wants.
- Omit "action" entirely for general chat or questions.
- Output ONLY the JSON object, nothing before or after it.`;

type GeminiContent = {
  role: "user" | "model";
  parts: Array<{ text: string }>;
};

type GeminiResponse = {
  candidates?: Array<{
    content?: { parts?: Array<{ text?: string }> };
    finishReason?: string;
  }>;
  error?: { message?: string; status?: string; code?: number };
};

type GeminiModelsResponse = {
  models?: Array<{ name: string; supportedGenerationMethods?: string[] }>;
};

// Models that failed (quota/not-found) — skip these on subsequent calls
const failedModels = new Set<string>();
let cachedModel: string | null = null;
let modelsListCache: string[] | null = null;

async function getOrderedModels(apiKey: string): Promise<string[]> {
  if (modelsListCache) return modelsListCache;

  try {
    const res = await fetch(`${GEMINI_BASE}/models?key=${apiKey}`);
    if (!res.ok) {
      modelsListCache = PREFERRED_MODELS;
      return PREFERRED_MODELS;
    }

    const data = (await res.json()) as GeminiModelsResponse;
    const available = (data.models ?? [])
      .filter((m) => m.supportedGenerationMethods?.includes("generateContent"))
      .map((m) => m.name.replace("models/", ""));

    console.log("Available Gemini models:", available);

    // Build ordered list: preferred matches first, then rest
    const ordered: string[] = [];
    for (const pref of PREFERRED_MODELS) {
      const match = available.find(
        (m) => m === pref || m.startsWith(pref + "-"),
      );
      if (match && !ordered.includes(match)) ordered.push(match);
    }
    for (const m of available) {
      if (!ordered.includes(m)) ordered.push(m);
    }

    console.log("Model preference order:", ordered);
    modelsListCache = ordered.length > 0 ? ordered : PREFERRED_MODELS;
    return modelsListCache;
  } catch {
    modelsListCache = PREFERRED_MODELS;
    return PREFERRED_MODELS;
  }
}

function isRetryableError(errMsg: string): boolean {
  return (
    errMsg.includes("not found") ||
    errMsg.includes("quota") ||
    errMsg.includes("RESOURCE_EXHAUSTED") ||
    errMsg.includes("limit: 0")
  );
}

export const handleListModels: RequestHandler = async (_req, res) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    res.status(503).json({ error: "GEMINI_API_KEY not configured" });
    return;
  }
  try {
    const response = await fetch(`${GEMINI_BASE}/models?key=${apiKey}`);
    const data = (await response.json()) as GeminiModelsResponse;
    const models = (data.models ?? [])
      .filter((m) => m.supportedGenerationMethods?.includes("generateContent"))
      .map((m) => m.name.replace("models/", ""));
    res.json({ models, failed: [...failedModels], cached: cachedModel });
  } catch {
    res.status(500).json({ error: "Failed to list models" });
  }
};

export const handleChat: RequestHandler = async (req, res) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    res.status(503).json({ error: "AI chatbot not configured. Add GEMINI_API_KEY to .env." });
    return;
  }

  const { messages, context } = req.body as ChatRequest;
  if (!Array.isArray(messages) || messages.length === 0) {
    res.status(400).json({ error: "messages array required" });
    return;
  }

  const systemPrompt = context
    ? `${BASE_SYSTEM_PROMPT}\n\nUser's current context:\n- Location: ${context.location.name}\n- Time: ${context.time}\n- Weather: ${context.weather}\n- Detected intent: ${context.intent}`
    : BASE_SYSTEM_PROMPT;

  const contents: GeminiContent[] = [
    { role: "user", parts: [{ text: `Instructions for this conversation:\n\n${systemPrompt}` }] },
    { role: "model", parts: [{ text: '{"reply":"Understood. I am VibeBot and will follow these instructions."}' }] },
    ...messages.map((m) => ({
      role: (m.role === "assistant" ? "model" : "user") as "user" | "model",
      parts: [{ text: m.content }],
    })),
  ];

  const orderedModels = await getOrderedModels(apiKey);

  // Try cachedModel first, then ordered list
  const toTry = cachedModel
    ? [cachedModel, ...orderedModels.filter((m) => m !== cachedModel)]
    : orderedModels;

  for (const model of toTry) {
    if (failedModels.has(model)) continue;

    try {
      const response = await fetch(
        `${GEMINI_BASE}/models/${model}:generateContent?key=${apiKey}`,
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            contents,
            generationConfig: { maxOutputTokens: 512, temperature: 0.7 },
          }),
        },
      );

      const responseText = await response.text();
      let data: GeminiResponse;
      try {
        data = JSON.parse(responseText) as GeminiResponse;
      } catch {
        data = {};
      }

      const errMsg = data.error?.message ?? "";

      if (!response.ok || errMsg) {
        console.warn(`Model ${model} failed:`, response.status, errMsg);
        if (isRetryableError(errMsg) || response.status === 404 || response.status === 429) {
          failedModels.add(model);
          if (cachedModel === model) cachedModel = null;
          continue; // try next model
        }
        res.status(502).json({ error: errMsg || "AI service unavailable" });
        return;
      }

      // Success — cache this model
      cachedModel = model;
      const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text ?? "";

      let parsed: ChatResponse;
      try {
        const jsonMatch = rawText.match(/\{[\s\S]*\}/);
        parsed = JSON.parse(jsonMatch?.[0] ?? rawText) as ChatResponse;
      } catch {
        parsed = { reply: rawText || "Sorry, I could not generate a response." };
      }

      res.json(parsed);
      return;
    } catch (err) {
      console.warn(`Model ${model} threw:`, err);
      failedModels.add(model);
      if (cachedModel === model) cachedModel = null;
    }
  }

  // All models exhausted
  res.status(502).json({
    error:
      "No working Gemini model found for your API key. Check quota at https://ai.google.dev/gemini-api/docs/rate-limits",
  });
};
