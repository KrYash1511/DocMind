import { useCallback, useEffect, useRef, useState } from "react";
import { listDocuments } from "@/lib/api";
import type { DocumentRecord } from "@/types/api";

export function useDocuments() {
  const [documents, setDocuments] = useState<DocumentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const hasAutoSelected = useRef(false);

  const refresh = useCallback(async () => {
    try {
      const docs = await listDocuments();
      setError(null);
      setDocuments(docs);
      if (!hasAutoSelected.current) {
        const readyIds = docs.filter((doc) => doc.status === "ready").map((doc) => doc.id);
        if (readyIds.length) {
          setSelectedIds(new Set(readyIds));
          hasAutoSelected.current = true;
        }
      }
      return docs;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load documents");
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Initial fetch on mount; refresh() only touches state after its internal await.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refresh();
  }, [refresh]);

  const toggleSelect = useCallback((id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const selectOnly = useCallback((id: string) => {
    setSelectedIds(new Set([id]));
  }, []);

  return { documents, loading, error, refresh, selectedIds, toggleSelect, selectOnly };
}
