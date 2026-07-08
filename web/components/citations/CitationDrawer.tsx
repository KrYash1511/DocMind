"use client";

import { AnimatePresence } from "framer-motion";
import { Quote } from "lucide-react";
import { CitationCard } from "@/components/citations/CitationCard";
import { PdfViewer } from "@/components/citations/PdfViewer";
import { EmptyState } from "@/components/ui/EmptyState";
import type { Citation } from "@/types/api";

export function CitationDrawer({
  citations,
  active,
  onSelect,
}: {
  citations: Citation[];
  active: Citation | null;
  onSelect: (citation: Citation) => void;
}) {
  return (
    <div className="flex h-full min-h-0 flex-col gap-3">
      <h2 className="text-xs font-semibold uppercase tracking-wide text-muted">Sources</h2>
      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto pr-0.5">
        {citations.length === 0 ? (
          <EmptyState
            icon={Quote}
            title="No citations yet"
            description="Cited pages will appear here after you ask a question."
          />
        ) : (
          <AnimatePresence initial={false}>
            {citations.map((citation) => (
              <CitationCard
                key={`${citation.document_id}-${citation.page}-${citation.source_id}`}
                citation={citation}
                active={active?.document_id === citation.document_id && active?.page === citation.page}
                onClick={() => onSelect(citation)}
              />
            ))}
          </AnimatePresence>
        )}
      </div>
      <div className="h-64 shrink-0 sm:h-72">
        <PdfViewer documentId={active?.document_id ?? null} page={active?.page} />
      </div>
    </div>
  );
}
