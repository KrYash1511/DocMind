import { useCallback, useState } from "react";
import { ApiError, pollJob, submitChat } from "@/lib/api";
import type { Citation } from "@/types/api";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  citations?: Citation[];
  status: "pending" | "done" | "error";
  createdAt: string;
}

function makeId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function useChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [busy, setBusy] = useState(false);
  const [lastQuery, setLastQuery] = useState<string | null>(null);

  const patch = useCallback((id: string, fields: Partial<ChatMessage>) => {
    setMessages((prev) => prev.map((message) => (message.id === id ? { ...message, ...fields } : message)));
  }, []);

  const run = useCallback(
    async (query: string, documentIds: string[]) => {
      setBusy(true);
      const assistantId = makeId();
      setMessages((prev) => [
        ...prev,
        {
          id: assistantId,
          role: "assistant",
          content: "",
          status: "pending",
          createdAt: new Date().toISOString(),
        },
      ]);

      try {
        const job = await submitChat(query, documentIds);
        const result = await pollJob(job.id);
        patch(assistantId, { content: result.answer, citations: result.citations, status: "done" });
      } catch (err) {
        patch(assistantId, {
          content: err instanceof ApiError ? err.message : "Something went wrong. Please try again.",
          status: "error",
        });
      } finally {
        setBusy(false);
      }
    },
    [patch],
  );

  const sendMessage = useCallback(
    (query: string, documentIds: string[]) => {
      const trimmed = query.trim();
      if (!trimmed || busy) return;
      setLastQuery(trimmed);
      setMessages((prev) => [
        ...prev,
        { id: makeId(), role: "user", content: trimmed, status: "done", createdAt: new Date().toISOString() },
      ]);
      void run(trimmed, documentIds);
    },
    [busy, run],
  );

  const regenerate = useCallback(
    (documentIds: string[]) => {
      if (!lastQuery || busy) return;
      void run(lastQuery, documentIds);
    },
    [busy, lastQuery, run],
  );

  return { messages, busy, sendMessage, regenerate, canRegenerate: Boolean(lastQuery) };
}
