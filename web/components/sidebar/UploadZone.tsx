"use client";

import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, CheckCircle2, RotateCw, UploadCloud, X } from "lucide-react";
import * as React from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { ProgressBar } from "@/components/ui/ProgressBar";
import type { UploadItem } from "@/hooks/useUpload";
import { formatBytes, formatDuration } from "@/lib/utils";

const MAX_UPLOAD_MB = 40;

interface UploadZoneProps {
  items: UploadItem[];
  onUpload: (files: File[]) => void;
  onCancel: (id: string) => void;
  onRetry: (id: string) => void;
  onDismiss: (id: string) => void;
}

export function UploadZone({ items, onUpload, onCancel, onRetry, onDismiss }: UploadZoneProps) {
  const [dragActive, setDragActive] = React.useState(false);
  const inputRef = React.useRef<HTMLInputElement>(null);

  const acceptFiles = React.useCallback(
    (fileList: FileList | null) => {
      if (!fileList) return;
      const files = Array.from(fileList);
      const valid: File[] = [];
      for (const file of files) {
        if (!file.name.toLowerCase().endsWith(".pdf")) {
          toast.error(`${file.name} was skipped`, { description: "Only PDF files are supported." });
          continue;
        }
        if (file.size > MAX_UPLOAD_MB * 1024 * 1024) {
          toast.error(`${file.name} was skipped`, { description: `Exceeds the ${MAX_UPLOAD_MB}MB upload limit.` });
          continue;
        }
        valid.push(file);
      }
      if (valid.length) onUpload(valid);
    },
    [onUpload],
  );

  return (
    <div className="space-y-3">
      <div
        onDragOver={(event) => {
          event.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragActive(false);
          acceptFiles(event.dataTransfer.files);
        }}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") inputRef.current?.click();
        }}
        role="button"
        tabIndex={0}
        aria-label="Upload PDF documents"
        className={`group flex cursor-pointer flex-col items-center gap-2 rounded-lg border-2 border-dashed px-4 py-6 text-center transition-colors ${
          dragActive ? "border-accent bg-accent/5" : "border-border hover:border-accent/50 hover:bg-surface-2"
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept="application/pdf"
          multiple
          className="hidden"
          onChange={(event) => {
            acceptFiles(event.target.files);
            event.target.value = "";
          }}
        />
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-accent/10 text-accent transition-transform group-hover:scale-105">
          <UploadCloud className="h-5 w-5" aria-hidden />
        </div>
        <p className="text-sm font-medium">Drop PDFs here or click to browse</p>
        <p className="text-xs text-muted">Up to {MAX_UPLOAD_MB}MB per file, multiple files supported</p>
      </div>

      <AnimatePresence initial={false}>
        {items.map((item) => (
          <motion.div
            key={item.id}
            layout
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.18 }}
            className="overflow-hidden rounded-lg border border-border bg-surface p-3"
          >
            <UploadRow item={item} onCancel={onCancel} onRetry={onRetry} onDismiss={onDismiss} />
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

function UploadRow({
  item,
  onCancel,
  onRetry,
  onDismiss,
}: {
  item: UploadItem;
  onCancel: (id: string) => void;
  onRetry: (id: string) => void;
  onDismiss: (id: string) => void;
}) {
  const [now, setNow] = React.useState(() => item.startedAt);

  React.useEffect(() => {
    if (item.status !== "uploading") return;
    const timer = setInterval(() => setNow(Date.now()), 400);
    return () => clearInterval(timer);
  }, [item.status]);

  const elapsedSec = (now - item.startedAt) / 1000;
  const speedBps = item.loaded / Math.max(elapsedSec, 0.5);
  const remainingBytes = Math.max(item.total - item.loaded, 0);
  const etaSec = speedBps > 0 ? remainingBytes / speedBps : 0;
  const percent = item.total ? (item.loaded / item.total) * 100 : 0;

  return (
    <div className="space-y-2">
      <div className="flex items-start justify-between gap-2">
        <p className="min-w-0 truncate text-xs font-medium" title={item.file.name}>
          {item.file.name}
        </p>
        <div className="flex shrink-0 items-center gap-1">
          {item.status === "uploading" && (
            <Button variant="ghost" size="icon" className="h-6 w-6" aria-label="Cancel upload" onClick={() => onCancel(item.id)}>
              <X className="h-3.5 w-3.5" />
            </Button>
          )}
          {item.status === "failed" && (
            <Button variant="ghost" size="icon" className="h-6 w-6" aria-label="Retry upload" onClick={() => onRetry(item.id)}>
              <RotateCw className="h-3.5 w-3.5" />
            </Button>
          )}
          {(item.status === "ready" || item.status === "failed" || item.status === "cancelled") && (
            <Button variant="ghost" size="icon" className="h-6 w-6" aria-label="Dismiss" onClick={() => onDismiss(item.id)}>
              <X className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>
      </div>

      {item.status === "uploading" && (
        <>
          <ProgressBar value={percent} />
          <div className="flex justify-between text-[11px] text-muted">
            <span>
              {formatBytes(item.loaded)} / {formatBytes(item.total)}
            </span>
            <span>
              {formatBytes(speedBps)}/s &middot; {formatDuration(etaSec)} left
            </span>
          </div>
        </>
      )}

      {item.status === "indexing" && (
        <>
          <ProgressBar indeterminate tone="accent" />
          <p className="text-[11px] text-muted">Indexing document…</p>
        </>
      )}

      {item.status === "ready" && (
        <p className="flex items-center gap-1 text-[11px] text-success">
          <CheckCircle2 className="h-3.5 w-3.5" /> Ready to use
        </p>
      )}

      {item.status === "failed" && (
        <p className="flex items-center gap-1 text-[11px] text-danger">
          <AlertCircle className="h-3.5 w-3.5" /> {item.error || "Upload failed"}
        </p>
      )}

      {item.status === "cancelled" && <p className="text-[11px] text-muted">Cancelled</p>}
    </div>
  );
}
