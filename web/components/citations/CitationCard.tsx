"use client";

import { motion } from "framer-motion";
import { FileText } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Citation } from "@/types/api";

export function CitationCard({
  citation,
  active,
  onClick,
}: {
  citation: Citation;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      layout
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        "w-full rounded-lg border p-3 text-left text-sm transition-colors",
        active ? "border-accent bg-accent/5" : "border-border bg-surface hover:bg-surface-2",
      )}
    >
      <div className="flex items-center gap-2 text-xs font-semibold">
        <FileText className="h-3.5 w-3.5 shrink-0 text-muted" />
        <span className="truncate">{citation.file_name}</span>
      </div>
      <div className="mt-1 flex items-center gap-2 text-[11px] text-muted">
        <span>{citation.source_id}</span>
        <span>&middot;</span>
        <span>Page {citation.page}</span>
        {citation.score != null && (
          <>
            <span>&middot;</span>
            <span>{Math.round(citation.score * 100)}% match</span>
          </>
        )}
      </div>
      <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-muted">{citation.preview}</p>
    </motion.button>
  );
}
