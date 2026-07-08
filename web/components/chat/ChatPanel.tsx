"use client";

import { AnimatePresence } from "framer-motion";
import { ArrowDown, MessageSquare } from "lucide-react";
import * as React from "react";
import { Composer } from "@/components/chat/Composer";
import { MessageBubble } from "@/components/chat/MessageBubble";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import type { ChatMessage } from "@/hooks/useChat";
import type { Citation } from "@/types/api";

export interface ChatPanelHandle {
  focusComposer: () => void;
}

export const ChatPanel = React.forwardRef<
  ChatPanelHandle,
  {
    messages: ChatMessage[];
    busy: boolean;
    canRegenerate: boolean;
    hasReadyDocuments: boolean;
    onSend: (query: string) => void;
    onRegenerate: () => void;
    onCitationClick: (citation: Citation) => void;
  }
>(({ messages, busy, canRegenerate, hasReadyDocuments, onSend, onRegenerate, onCitationClick }, ref) => {
  const scrollRef = React.useRef<HTMLDivElement>(null);
  const composerRef = React.useRef<HTMLTextAreaElement>(null);
  const [showScrollButton, setShowScrollButton] = React.useState(false);

  React.useImperativeHandle(ref, () => ({
    focusComposer: () => composerRef.current?.focus(),
  }));

  const scrollToBottom = React.useCallback((behavior: ScrollBehavior = "smooth") => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior });
  }, []);

  React.useEffect(() => {
    scrollToBottom();
  }, [messages.length, scrollToBottom]);

  const lastAssistantId = React.useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i -= 1) {
      if (messages[i].role === "assistant") return messages[i].id;
    }
    return null;
  }, [messages]);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div
        ref={scrollRef}
        onScroll={(event) => {
          const el = event.currentTarget;
          const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
          setShowScrollButton(distanceFromBottom > 240);
        }}
        className="relative flex-1 space-y-4 overflow-y-auto px-4 py-6 sm:px-6"
      >
        {messages.length === 0 ? (
          <div className="flex h-full items-center justify-center">
            <EmptyState
              icon={MessageSquare}
              title={hasReadyDocuments ? "Ask your first question" : "Upload a PDF to get started"}
              description={
                hasReadyDocuments
                  ? "Ask anything about your indexed documents — answers include page citations."
                  : "Once a document finishes indexing, you can ask precise, cited questions about it."
              }
              className="border-none"
            />
          </div>
        ) : (
          <AnimatePresence initial={false}>
            {messages.map((message) => (
              <MessageBubble
                key={message.id}
                message={message}
                isLastAssistant={message.id === lastAssistantId}
                onRegenerate={onRegenerate}
                onCitationClick={onCitationClick}
              />
            ))}
          </AnimatePresence>
        )}
      </div>

      {showScrollButton && (
        <div className="pointer-events-none relative">
          <Button
            variant="secondary"
            size="icon"
            aria-label="Scroll to latest message"
            onClick={() => scrollToBottom()}
            className="pointer-events-auto absolute -top-14 right-4 rounded-full shadow-md"
          >
            <ArrowDown className="h-4 w-4" />
          </Button>
        </div>
      )}

      <Composer ref={composerRef} onSend={onSend} disabled={busy} />
      {canRegenerate && busy && (
        <p className="px-4 pb-2 text-[11px] text-muted sm:px-6" aria-live="polite">
          Thinking through your documents…
        </p>
      )}
    </div>
  );
});
ChatPanel.displayName = "ChatPanel";
