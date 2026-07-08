"use client";

import { motion } from "framer-motion";
import { Check, Copy, RotateCw } from "lucide-react";
import * as React from "react";
import { toast } from "sonner";
import { MarkdownRenderer } from "@/components/chat/MarkdownRenderer";
import { TypingIndicator } from "@/components/chat/TypingIndicator";
import { Button } from "@/components/ui/Button";
import type { ChatMessage } from "@/hooks/useChat";
import { cn, formatTime } from "@/lib/utils";
import type { Citation } from "@/types/api";

export function MessageBubble({
  message,
  isLastAssistant,
  onRegenerate,
  onCitationClick,
}: {
  message: ChatMessage;
  isLastAssistant: boolean;
  onRegenerate: () => void;
  onCitationClick: (citation: Citation) => void;
}) {
  const [copied, setCopied] = React.useState(false);
  const isUser = message.role === "user";

  const handleCopy = async () => {
    await navigator.clipboard.writeText(message.content);
    setCopied(true);
    toast.success("Copied to clipboard");
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className={cn("flex", isUser ? "justify-end" : "justify-start")}
    >
      <div className={cn("max-w-[min(720px,88%)] space-y-1.5", isUser && "flex flex-col items-end")}>
        <div
          className={cn(
            "rounded-2xl px-4 py-3 shadow-sm",
            isUser ? "bg-accent text-accent-foreground" : "border border-border bg-surface",
          )}
        >
          {message.status === "pending" ? (
            <TypingIndicator />
          ) : isUser ? (
            <p className="whitespace-pre-wrap text-sm leading-relaxed">{message.content}</p>
          ) : (
            <MarkdownRenderer content={message.content} />
          )}
        </div>

        {message.status !== "pending" && message.citations && message.citations.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {message.citations.map((citation) => (
              <button
                key={`${citation.document_id}-${citation.page}-${citation.source_id}`}
                type="button"
                onClick={() => onCitationClick(citation)}
                className="rounded-full border border-border bg-surface-2 px-2.5 py-1 text-[11px] font-medium text-muted transition-colors hover:border-accent hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {citation.source_id} &middot; p.{citation.page}
              </button>
            ))}
          </div>
        )}

        <div className={cn("flex items-center gap-1.5 text-[11px] text-muted", isUser && "flex-row-reverse")}>
          <span>{formatTime(message.createdAt)}</span>
          {!isUser && message.status === "done" && (
            <>
              <Button variant="ghost" size="icon" className="h-6 w-6" aria-label="Copy answer" onClick={handleCopy}>
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              </Button>
              {isLastAssistant && (
                <Button variant="ghost" size="icon" className="h-6 w-6" aria-label="Regenerate answer" onClick={onRegenerate}>
                  <RotateCw className="h-3.5 w-3.5" />
                </Button>
              )}
            </>
          )}
        </div>
      </div>
    </motion.div>
  );
}
