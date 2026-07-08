import { useCallback, useRef, useState } from "react";
import { ApiError, getJob, uploadDocuments } from "@/lib/api";

export type UploadItemStatus = "uploading" | "indexing" | "ready" | "failed" | "cancelled";

export interface UploadItem {
  id: string;
  file: File;
  status: UploadItemStatus;
  loaded: number;
  total: number;
  startedAt: number;
  documentId?: string;
  jobId?: string;
  error?: string;
}

const POLL_INTERVAL_MS = 1200;

export function useUpload(onIndexed?: () => void) {
  const [items, setItems] = useState<UploadItem[]>([]);
  const controllers = useRef<Map<string, AbortController>>(new Map());

  const patch = useCallback((id: string, patchFn: (item: UploadItem) => UploadItem) => {
    setItems((prev) => prev.map((item) => (item.id === id ? patchFn(item) : item)));
  }, []);

  const runIndexing = useCallback(
    async (id: string, jobId: string, controller: AbortController) => {
      try {
        for (;;) {
          if (controller.signal.aborted) return;
          const job = await getJob(jobId);
          if (job.status === "finished") {
            patch(id, (item) => ({ ...item, status: "ready" }));
            onIndexed?.();
            return;
          }
          if (job.status === "failed") {
            patch(id, (item) => ({ ...item, status: "failed", error: job.error || "Indexing failed" }));
            onIndexed?.();
            return;
          }
          await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));
        }
      } catch (err) {
        patch(id, (item) => ({
          ...item,
          status: "failed",
          error: err instanceof Error ? err.message : "Indexing failed",
        }));
      }
    },
    [onIndexed, patch],
  );

  const uploadOne = useCallback(
    async (id: string, file: File) => {
      const controller = new AbortController();
      controllers.current.set(id, controller);
      patch(id, (item) => ({ ...item, status: "uploading", loaded: 0, total: file.size, error: undefined }));

      try {
        const result = await uploadDocuments([file], {
          signal: controller.signal,
          onProgress: ({ loaded, total, startedAt }) => {
            patch(id, (item) => ({ ...item, loaded, total, startedAt }));
          },
        });
        const documentId = result.documents[0]?.id;
        const jobId = result.job_ids[0];
        patch(id, (item) => ({ ...item, status: "indexing", documentId, jobId, loaded: file.size, total: file.size }));
        onIndexed?.();
        if (jobId) await runIndexing(id, jobId, controller);
      } catch (err) {
        const cancelled = err instanceof ApiError && err.message === "Upload cancelled";
        patch(id, (item) => ({
          ...item,
          status: cancelled ? "cancelled" : "failed",
          error: cancelled ? undefined : err instanceof Error ? err.message : "Upload failed",
        }));
      } finally {
        controllers.current.delete(id);
      }
    },
    [onIndexed, patch, runIndexing],
  );

  const startUpload = useCallback(
    (files: File[]) => {
      const newItems: UploadItem[] = files.map((file) => ({
        id: `${file.name}-${file.size}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        file,
        status: "uploading",
        loaded: 0,
        total: file.size,
        startedAt: Date.now(),
      }));
      setItems((prev) => [...newItems, ...prev]);
      newItems.forEach((item) => {
        void uploadOne(item.id, item.file);
      });
    },
    [uploadOne],
  );

  const cancel = useCallback((id: string) => {
    controllers.current.get(id)?.abort();
  }, []);

  const retry = useCallback(
    (id: string) => {
      const item = items.find((entry) => entry.id === id);
      if (item) void uploadOne(id, item.file);
    },
    [items, uploadOne],
  );

  const dismiss = useCallback((id: string) => {
    controllers.current.get(id)?.abort();
    controllers.current.delete(id);
    setItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  return { items, startUpload, cancel, retry, dismiss };
}
