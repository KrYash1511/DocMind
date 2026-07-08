export type DocumentStatus = "queued" | "indexing" | "ready" | "failed";
export type JobStatus = "queued" | "started" | "finished" | "failed" | "deferred" | "unknown";

export interface DocumentRecord {
  id: string;
  file_name: string;
  stored_name: string;
  status: DocumentStatus;
  pages: number;
  chunks: number;
  error: string | null;
  created_at: string;
  updated_at: string;
}

export interface UploadResponse {
  documents: DocumentRecord[];
  job_ids: string[];
}

export interface Citation {
  source_id: string;
  document_id: string;
  file_name: string;
  page: number;
  preview: string;
  score: number | null;
}

export interface ChatResult {
  answer: string;
  citations: Citation[];
}

export interface JobResponse {
  id: string;
  status: JobStatus;
  result?: ChatResult | unknown;
  error?: string | null;
}
