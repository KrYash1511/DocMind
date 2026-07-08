"use client";

import { motion } from "framer-motion";
import { Copy, FileText, Layers, MoreVertical, SquareStack } from "lucide-react";
import * as React from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/Badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/DropdownMenu";
import { documentFileUrl } from "@/lib/api";
import { cn, formatRelativeTime } from "@/lib/utils";
import type { DocumentRecord } from "@/types/api";

const statusVariant: Record<DocumentRecord["status"], "neutral" | "accent" | "success" | "danger"> = {
  queued: "neutral",
  indexing: "accent",
  ready: "success",
  failed: "danger",
};

export function DocumentCard({
  document,
  selected,
  onToggle,
  view,
}: {
  document: DocumentRecord;
  selected: boolean;
  onToggle: () => void;
  view: "grid" | "list";
}) {
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.15 }}
      className={cn(
        "group relative rounded-lg border p-3 text-left transition-colors",
        selected ? "border-accent bg-accent/5" : "border-border bg-surface hover:bg-surface-2",
        view === "grid" ? "flex flex-col gap-2" : "flex items-center gap-3",
      )}
    >
      <button
        type="button"
        onClick={onToggle}
        disabled={document.status !== "ready"}
        aria-pressed={selected}
        className={cn(
          "flex min-w-0 flex-1 items-start gap-2.5 text-left disabled:cursor-not-allowed",
          view === "list" && "items-center",
        )}
      >
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-surface-2 text-muted">
          <FileText className="h-4 w-4" aria-hidden />
        </div>
        <div className="min-w-0 flex-1 space-y-1">
          <p className="truncate text-sm font-medium leading-tight" title={document.file_name}>
            {document.file_name}
          </p>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-muted">
            <Badge variant={statusVariant[document.status]}>{document.status}</Badge>
            <span className="inline-flex items-center gap-1">
              <SquareStack className="h-3 w-3" /> {document.pages} pages
            </span>
            <span className="inline-flex items-center gap-1">
              <Layers className="h-3 w-3" /> {document.chunks} chunks
            </span>
            <span>{formatRelativeTime(document.updated_at)}</span>
          </div>
          {document.error && <p className="truncate text-[11px] text-danger">{document.error}</p>}
        </div>
      </button>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label={`Actions for ${document.file_name}`}
            className="shrink-0 rounded-md p-1.5 text-muted opacity-0 transition-opacity hover:bg-surface-2 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring group-hover:opacity-100"
          >
            <MoreVertical className="h-4 w-4" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem asChild>
            <a href={documentFileUrl(document.id)} target="_blank" rel="noopener noreferrer">
              Open PDF in new tab
            </a>
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={() => {
              navigator.clipboard.writeText(document.id);
              toast.success("Document ID copied");
            }}
          >
            <Copy className="mr-1 h-3.5 w-3.5" /> Copy document ID
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </motion.div>
  );
}
