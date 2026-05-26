import { ChatMessage, ChatResponse, UserContext } from "@shared/api";

export async function sendChatMessage(
  messages: ChatMessage[],
  context?: UserContext,
): Promise<ChatResponse> {
  const res = await fetch("/api/chat", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ messages, context }),
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error ?? "Failed to get AI response");
  }
  return res.json() as Promise<ChatResponse>;
}
