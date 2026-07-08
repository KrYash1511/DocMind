"use client";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import { FileText, MessageSquare, Search } from "lucide-react";
import * as React from "react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/Dialog";
import { Input } from "@/components/ui/Input";
import { cn } from "@/lib/utils";
import type { DocumentRecord } from "@/types/api";

interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  documents: DocumentRecord[];
  onSelectDocument: (id: string) => void;
  onFocusComposer: () => void;
}

export function CommandPalette({
  open,
  onOpenChange,
  documents,
  onSelectDocument,
  onFocusComposer,
}: CommandPaletteProps) {
  const [query, setQuery] = React.useState("");

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return documents;
    return documents.filter((doc) => doc.file_name.toLowerCase().includes(q));
  }, [documents, query]);

  const handleOpenChange = (next: boolean) => {
    if (!next) setQuery("");
    onOpenChange(next);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-md p-0 gap-0 overflow-hidden">
        <DialogPrimitive.Description className="sr-only">
          Search documents or jump to chat
        </DialogPrimitive.Description>
        <DialogTitle className="sr-only">Command palette</DialogTitle>
        <div className="flex items-center gap-2 border-b border-border px-4 py-3">
          <Search className="h-4 w-4 text-muted" aria-hidden />
          <Input
            autoFocus
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search documents..."
            className="h-auto border-0 bg-transparent p-0 shadow-none focus-visible:ring-0"
          />
          <kbd className="rounded border border-border px-1.5 py-0.5 text-[10px] text-muted">Esc</kbd>
        </div>
        <div className="max-h-80 overflow-y-auto p-1.5">
          <button
            type="button"
            onClick={() => {
              onFocusComposer();
              onOpenChange(false);
            }}
            className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-sm hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <MessageSquare className="h-4 w-4 text-muted" aria-hidden />
            Jump to chat composer
          </button>
          {filtered.length > 0 && (
            <div className="mt-1 border-t border-border pt-1">
              <p className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-muted">
                Documents
              </p>
              {filtered.map((doc) => (
                <button
                  key={doc.id}
                  type="button"
                  onClick={() => {
                    onSelectDocument(doc.id);
                    onOpenChange(false);
                  }}
                  className={cn(
                    "flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-sm hover:bg-surface-2",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  )}
                >
                  <FileText className="h-4 w-4 shrink-0 text-muted" aria-hidden />
                  <span className="truncate">{doc.file_name}</span>
                </button>
              ))}
            </div>
          )}
          {query && filtered.length === 0 && (
            <p className="px-2.5 py-6 text-center text-xs text-muted">No documents match &ldquo;{query}&rdquo;</p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function useCommandPaletteShortcut(onOpen: () => void) {
  React.useEffect(() => {
    function handler(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        onOpen();
      }
    }
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onOpen]);
}
