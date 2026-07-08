"use client";

import { FileText } from "lucide-react";
import { EmptyState } from "@/components/ui/EmptyState";
import { documentFileUrl } from "@/lib/api";

export function PdfViewer({ documentId, page }: { documentId: string | null; page?: number }) {
  if (!documentId) {
    return (
      <div className="flex h-full min-h-64 items-center justify-center rounded-lg border border-border bg-surface-2">
        <EmptyState
          icon={FileText}
          title="No document selected"
          description="Click a citation to preview the source page here."
          className="border-none bg-transparent"
        />
      </div>
    );
  }

  return (
    <iframe
      key={`${documentId}-${page ?? 0}`}
      title="PDF citation viewer"
      src={documentFileUrl(documentId, page)}
      className="h-full min-h-64 w-full rounded-lg border border-border bg-white"
    />
  );
}
