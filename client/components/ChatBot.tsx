import { useState, useRef, useEffect, KeyboardEvent } from "react";
import { X, Send, Sparkles, ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { sendChatMessage } from "@/lib/chat";
import { ChatMessage, ChatAction, UserContext } from "@shared/api";
import { useNavigate } from "react-router-dom";

interface ChatBotProps {
  context?: UserContext;
}

const QUICK_PROMPTS = [
  "Quiet cafe to work",
  "Rooftop bars nearby",
  "Romantic dinner spot",
  "Family-friendly restaurants",
];

function TypingIndicator() {
  return (
    <div className="flex items-start">
      <div className="bg-muted/50 border border-white/5 px-4 py-3 rounded-2xl rounded-bl-md flex gap-1.5">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="w-1.5 h-1.5 bg-muted-foreground rounded-full animate-bounce"
            style={{ animationDelay: `${i * 0.15}s` }}
          />
        ))}
      </div>
    </div>
  );
}

export default function ChatBot({ context }: ChatBotProps) {
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [pendingActions, setPendingActions] = useState<Map<number, ChatAction>>(new Map());
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) setTimeout(() => inputRef.current?.focus(), 50);
  }, [isOpen]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  const sendMessage = async (text?: string) => {
    const content = (text ?? input).trim();
    if (!content || isLoading) return;

    const userMsg: ChatMessage = { role: "user", content };
    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput("");
    setError(null);
    setIsLoading(true);

    try {
      const response = await sendChatMessage(nextMessages, context);
      const assistantIdx = nextMessages.length;
      setMessages((prev) => [...prev, { role: "assistant", content: response.reply }]);
      if (response.action) {
        setPendingActions((prev) => new Map(prev).set(assistantIdx, response.action!));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: "Sorry, I couldn't connect. Please try again." },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const applyAction = (action: ChatAction) => {
    const params = new URLSearchParams();
    if (action.query) params.set("q", action.query);
    if (action.categories?.length) params.set("categories", action.categories.join(","));
    navigate(`/?${params.toString()}`);
    setIsOpen(false);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void sendMessage();
    }
  };

  return (
    <>
      {/* Floating trigger button */}
      <button
        onClick={() => setIsOpen(true)}
        className={cn(
          "fixed bottom-24 right-5 md:bottom-8 md:right-8 z-50 w-14 h-14 bg-primary text-primary-foreground rounded-full shadow-2xl shadow-primary/40 flex items-center justify-center transition-all duration-300 hover:scale-110 active:scale-95",
          isOpen && "opacity-0 pointer-events-none scale-90",
        )}
        aria-label="Open AI chatbot"
      >
        <Sparkles size={22} />
      </button>

      {/* Chat panel */}
      <div
        className={cn(
          "fixed z-50 flex flex-col glass border border-white/10 shadow-2xl overflow-hidden transition-all duration-300",
          "bottom-0 right-0 w-full md:bottom-8 md:right-8 md:w-[380px] md:rounded-[2rem] rounded-t-[2rem]",
          isOpen
            ? "h-[72vh] md:h-[520px] opacity-100 translate-y-0"
            : "h-0 opacity-0 translate-y-4 pointer-events-none",
        )}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10 bg-primary/10 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center shrink-0">
              <Sparkles size={14} className="text-primary-foreground" />
            </div>
            <div>
              <p className="text-sm font-black leading-tight">VibeBot</p>
              <p className="text-[10px] text-muted-foreground uppercase tracking-widest leading-tight">
                AI Place Advisor
              </p>
            </div>
          </div>
          <button
            onClick={() => setIsOpen(false)}
            className="text-muted-foreground hover:text-foreground transition-colors p-1 rounded-lg hover:bg-white/5"
          >
            <X size={18} />
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 min-h-0">
          {messages.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full text-center gap-3 px-4">
              <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center">
                <Sparkles size={22} className="text-primary" />
              </div>
              <p className="font-black text-sm">Ask me anything!</p>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Try asking for restaurants, vibes, or hidden gems near{" "}
                {context?.location.name?.split(",")[0] ?? "you"}.
              </p>
              <div className="flex flex-wrap gap-2 justify-center mt-1">
                {QUICK_PROMPTS.map((q) => (
                  <button
                    key={q}
                    onClick={() => void sendMessage(q)}
                    className="text-xs px-3 py-1.5 rounded-full glass border border-white/10 text-muted-foreground hover:text-foreground hover:border-primary/30 transition-all"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((msg, i) => (
            <div
              key={i}
              className={cn("flex flex-col gap-1", msg.role === "user" ? "items-end" : "items-start")}
            >
              <div
                className={cn(
                  "max-w-[82%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed",
                  msg.role === "user"
                    ? "bg-primary text-primary-foreground rounded-br-md"
                    : "bg-muted/50 text-foreground rounded-bl-md border border-white/5",
                )}
              >
                {msg.content}
              </div>
              {msg.role === "assistant" && pendingActions.has(i) && (
                <button
                  onClick={() => applyAction(pendingActions.get(i)!)}
                  className="flex items-center gap-1.5 text-xs font-bold text-primary hover:text-primary/80 transition-colors px-1"
                >
                  <ArrowRight size={12} />
                  Show me these places
                </button>
              )}
            </div>
          ))}

          {isLoading && <TypingIndicator />}

          {error && (
            <p className="text-xs text-destructive text-center px-4">{error}</p>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <div className="p-3 border-t border-white/10 shrink-0">
          <div className="flex gap-2">
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask for recommendations..."
              disabled={isLoading}
              className="flex-1 bg-muted/30 border border-white/10 rounded-2xl px-4 py-2.5 text-sm outline-none focus:border-primary/50 transition-colors placeholder:text-muted-foreground/50 disabled:opacity-50"
            />
            <button
              onClick={() => void sendMessage()}
              disabled={!input.trim() || isLoading}
              className="w-10 h-10 bg-primary text-primary-foreground rounded-2xl flex items-center justify-center disabled:opacity-40 disabled:cursor-not-allowed transition-all hover:bg-primary/90 active:scale-95 shrink-0"
            >
              <Send size={15} />
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
