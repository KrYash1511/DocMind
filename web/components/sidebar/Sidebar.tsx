"use client";

import { DocumentLibrary } from "@/components/sidebar/DocumentLibrary";
import { UploadZone } from "@/components/sidebar/UploadZone";
import type { UploadItem } from "@/hooks/useUpload";
import type { DocumentRecord } from "@/types/api";

export interface SidebarProps {
  documents: DocumentRecord[];
  documentsLoading: boolean;
  documentsError: string | null;
  selectedIds: Set<string>;
  onToggleDocument: (id: string) => void;
  onRefreshDocuments: () => void;
  uploadItems: UploadItem[];
  onUpload: (files: File[]) => void;
  onCancelUpload: (id: string) => void;
  onRetryUpload: (id: string) => void;
  onDismissUpload: (id: string) => void;
}

export function Sidebar({
  documents,
  documentsLoading,
  documentsError,
  selectedIds,
  onToggleDocument,
  onRefreshDocuments,
  uploadItems,
  onUpload,
  onCancelUpload,
  onRetryUpload,
  onDismissUpload,
}: SidebarProps) {
  return (
    <div className="flex h-full min-h-0 flex-col gap-4">
      <UploadZone
        items={uploadItems}
        onUpload={onUpload}
        onCancel={onCancelUpload}
        onRetry={onRetryUpload}
        onDismiss={onDismissUpload}
      />
      <DocumentLibrary
        documents={documents}
        loading={documentsLoading}
        error={documentsError}
        selectedIds={selectedIds}
        onToggle={onToggleDocument}
        onRefresh={onRefreshDocuments}
      />
    </div>
  );
}
