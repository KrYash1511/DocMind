"use client";

import * as React from "react";
import { toast } from "sonner";
import { ChatPanel, type ChatPanelHandle } from "@/components/chat/ChatPanel";
import { CitationDrawer } from "@/components/citations/CitationDrawer";
import { AppShell, type AppShellHandle } from "@/components/layout/AppShell";
import { CommandPalette, useCommandPaletteShortcut } from "@/components/layout/CommandPalette";
import { Sidebar } from "@/components/sidebar/Sidebar";
import { useChat } from "@/hooks/useChat";
import { useDocuments } from "@/hooks/useDocuments";
import { useUpload } from "@/hooks/useUpload";
import type { Citation } from "@/types/api";

export default function Home() {
  const { documents, loading, error, refresh, selectedIds, toggleSelect, selectOnly } = useDocuments();
  const { items: uploadItems, startUpload, cancel, retry, dismiss } = useUpload(refresh);
  const { messages, busy, sendMessage, regenerate, canRegenerate } = useChat();

  const [activeCitation, setActiveCitation] = React.useState<Citation | null>(null);
  const [commandPaletteOpen, setCommandPaletteOpen] = React.useState(false);
  const chatPanelRef = React.useRef<ChatPanelHandle>(null);
  const appShellRef = React.useRef<AppShellHandle>(null);

  useCommandPaletteShortcut(() => setCommandPaletteOpen(true));

  const hasReadyDocuments = documents.some((doc) => doc.status === "ready");
  const lastAssistant = [...messages].reverse().find((message) => message.role === "assistant");
  const allCitations = lastAssistant?.status === "done" ? lastAssistant.citations ?? [] : [];

  const handleSend = (query: string) => {
    if (!hasReadyDocuments) {
      toast.error("Upload and index at least one PDF first");
      return;
    }
    sendMessage(query, Array.from(selectedIds));
  };

  const handleCitationClick = (citation: Citation) => {
    setActiveCitation(citation);
    appShellRef.current?.openDrawer();
  };

  let statusLabel = "Ready";
  let statusTone: "ready" | "busy" | "error" = "ready";
  if (error) {
    statusLabel = "Offline";
    statusTone = "error";
  } else if (busy) {
    statusLabel = "Thinking";
    statusTone = "busy";
  } else if (uploadItems.some((item) => item.status === "uploading" || item.status === "indexing")) {
    statusLabel = "Indexing";
    statusTone = "busy";
  }

  return (
    <>
      <AppShell
        ref={appShellRef}
        statusLabel={statusLabel}
        statusTone={statusTone}
        onOpenCommandPalette={() => setCommandPaletteOpen(true)}
        sidebar={
          <Sidebar
            documents={documents}
            documentsLoading={loading}
            documentsError={error}
            selectedIds={selectedIds}
            onToggleDocument={toggleSelect}
            onRefreshDocuments={refresh}
            uploadItems={uploadItems}
            onUpload={startUpload}
            onCancelUpload={cancel}
            onRetryUpload={retry}
            onDismissUpload={dismiss}
          />
        }
        chat={
          <ChatPanel
            ref={chatPanelRef}
            messages={messages}
            busy={busy}
            canRegenerate={canRegenerate}
            hasReadyDocuments={hasReadyDocuments}
            onSend={handleSend}
            onRegenerate={() => regenerate(Array.from(selectedIds))}
            onCitationClick={handleCitationClick}
          />
        }
        drawer={<CitationDrawer citations={allCitations} active={activeCitation} onSelect={setActiveCitation} />}
      />

      <CommandPalette
        open={commandPaletteOpen}
        onOpenChange={setCommandPaletteOpen}
        documents={documents}
        onSelectDocument={(id) => {
          selectOnly(id);
          chatPanelRef.current?.focusComposer();
        }}
        onFocusComposer={() => chatPanelRef.current?.focusComposer()}
      />
    </>
  );
}
