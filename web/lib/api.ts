import type { ChatResult, DocumentRecord, JobResponse, UploadResponse } from "@/types/api";

export class ApiError extends Error {}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(path, options);
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new ApiError(payload?.detail || `Request failed (${response.status})`);
  }
  return payload as T;
}

export function listDocuments(): Promise<DocumentRecord[]> {
  return request<DocumentRecord[]>("/api/documents");
}

export function submitChat(query: string, documentIds: string[]): Promise<JobResponse> {
  return request<JobResponse>("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query, document_ids: documentIds }),
  });
}

export function getJob(jobId: string): Promise<JobResponse> {
  return request<JobResponse>(`/api/jobs/${jobId}`);
}

export async function pollJob(
  jobId: string,
  { intervalMs = 1200, signal }: { intervalMs?: number; signal?: AbortSignal } = {},
): Promise<ChatResult> {
  for (;;) {
    if (signal?.aborted) throw new ApiError("Cancelled");
    const job = await getJob(jobId);
    if (job.status === "finished") return job.result as ChatResult;
    if (job.status === "failed") throw new ApiError(job.error || "Job failed");
    await new Promise((resolve) => setTimeout(resolve, intervalMs));
  }
}

export function documentFileUrl(documentId: string, page?: number): string {
  return `/api/documents/${documentId}/file${page ? `#page=${page}` : ""}`;
}

export interface UploadProgress {
  loaded: number;
  total: number;
  startedAt: number;
}

export function uploadDocuments(
  files: File[],
  {
    onProgress,
    signal,
  }: { onProgress?: (progress: UploadProgress) => void; signal?: AbortSignal } = {},
): Promise<UploadResponse> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const startedAt = Date.now();
    const data = new FormData();
    files.forEach((file) => data.append("files", file));

    xhr.open("POST", "/api/documents");
    xhr.responseType = "json";

    xhr.upload.onprogress = (event) => {
      if (!event.lengthComputable || !onProgress) return;
      onProgress({ loaded: event.loaded, total: event.total, startedAt });
    };

    xhr.onload = () => {
      const ok = xhr.status >= 200 && xhr.status < 300;
      const payload = xhr.response ?? {};
      if (ok) resolve(payload as UploadResponse);
      else reject(new ApiError(payload?.detail || `Upload failed (${xhr.status})`));
    };

    xhr.onerror = () => reject(new ApiError("Network error during upload"));
    xhr.onabort = () => reject(new ApiError("Upload cancelled"));

    if (signal) {
      if (signal.aborted) {
        xhr.abort();
        return;
      }
      signal.addEventListener("abort", () => xhr.abort());
    }

    xhr.send(data);
  });
}
