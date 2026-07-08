"use client";

import { AnimatePresence } from "framer-motion";
import { FileSearch, LayoutGrid, List, RefreshCw } from "lucide-react";
import * as React from "react";
import { DocumentCard } from "@/components/sidebar/DocumentCard";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Input";
import { Skeleton } from "@/components/ui/Skeleton";
import { useDebounce } from "@/hooks/useDebounce";
import { cn } from "@/lib/utils";
import type { DocumentRecord } from "@/types/api";

type SortKey = "recent" | "name" | "status";

export function DocumentLibrary({
  documents,
  loading,
  error,
  selectedIds,
  onToggle,
  onRefresh,
}: {
  documents: DocumentRecord[];
  loading: boolean;
  error: string | null;
  selectedIds: Set<string>;
  onToggle: (id: string) => void;
  onRefresh: () => void;
}) {
  const [query, setQuery] = React.useState("");
  const [sort, setSort] = React.useState<SortKey>("recent");
  const [view, setView] = React.useState<"grid" | "list">("list");
  const debouncedQuery = useDebounce(query, 200);

  const filtered = React.useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase();
    const list = q ? documents.filter((doc) => doc.file_name.toLowerCase().includes(q)) : documents;
    const sorted = [...list];
    if (sort === "name") sorted.sort((a, b) => a.file_name.localeCompare(b.file_name));
    else if (sort === "status") sorted.sort((a, b) => a.status.localeCompare(b.status));
    else sorted.sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime());
    return sorted;
  }, [documents, debouncedQuery, sort]);

  return (
    <div className="flex flex-1 flex-col gap-3 min-h-0">
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-muted">Documents</h2>
        <Button variant="ghost" size="icon" aria-label="Refresh documents" onClick={onRefresh}>
          <RefreshCw className="h-3.5 w-3.5" />
        </Button>
      </div>

      <div className="flex items-center gap-2">
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search documents..."
          aria-label="Search documents"
          className="h-8 text-xs"
        />
        <select
          value={sort}
          onChange={(event) => setSort(event.target.value as SortKey)}
          aria-label="Sort documents"
          className="h-8 rounded-md border border-border bg-surface px-2 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <option value="recent">Recent</option>
          <option value="name">Name</option>
          <option value="status">Status</option>
        </select>
        <div className="flex shrink-0 items-center gap-0.5 rounded-md bg-surface-2 p-0.5">
          <button
            type="button"
            aria-label="Grid view"
            aria-pressed={view === "grid"}
            onClick={() => setView("grid")}
            className={cn("rounded-sm p-1.5", view === "grid" ? "bg-surface shadow-sm" : "text-muted")}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            aria-label="List view"
            aria-pressed={view === "list"}
            onClick={() => setView("list")}
            className={cn("rounded-sm p-1.5", view === "list" ? "bg-surface shadow-sm" : "text-muted")}
          >
            <List className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto pr-0.5">
        {loading && (
          <div className={cn("gap-2", view === "grid" ? "grid grid-cols-2" : "flex flex-col")}>
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-16 w-full" />
            ))}
          </div>
        )}

        {!loading && error && (
          <EmptyState icon={FileSearch} title="Couldn't load documents" description={error} action={
            <Button size="sm" variant="outline" onClick={onRefresh}>
              Try again
            </Button>
          } />
        )}

        {!loading && !error && filtered.length === 0 && (
          <EmptyState
            icon={FileSearch}
            title={documents.length === 0 ? "No documents yet" : "No matches"}
            description={
              documents.length === 0
                ? "Upload a PDF above to get started."
                : `Nothing matches "${debouncedQuery}".`
            }
          />
        )}

        {!loading && !error && filtered.length > 0 && (
          <div className={cn("gap-2", view === "grid" ? "grid grid-cols-2" : "flex flex-col")}>
            <AnimatePresence initial={false}>
              {filtered.map((doc) => (
                <DocumentCard
                  key={doc.id}
                  document={doc}
                  view={view}
                  selected={selectedIds.has(doc.id)}
                  onToggle={() => onToggle(doc.id)}
                />
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>
    </div>
  );
}
