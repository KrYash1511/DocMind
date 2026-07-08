from typing import Literal

from pydantic import BaseModel, Field


DocumentStatus = Literal["queued", "indexing", "ready", "failed"]
JobStatus = Literal["queued", "started", "finished", "failed", "deferred", "unknown"]


class DocumentRecord(BaseModel):
    id: str
    file_name: str
    stored_name: str
    status: DocumentStatus = "queued"
    pages: int = 0
    chunks: int = 0
    error: str | None = None
    created_at: str
    updated_at: str


class UploadResponse(BaseModel):
    documents: list[DocumentRecord]
    job_ids: list[str]


class ChatRequest(BaseModel):
    query: str = Field(..., min_length=2, max_length=4000)
    document_ids: list[str] | None = None


class Citation(BaseModel):
    source_id: str
    document_id: str
    file_name: str
    page: int
    preview: str
    score: float | None = None


class ChatResult(BaseModel):
    answer: str
    citations: list[Citation]


class JobResponse(BaseModel):
    id: str
    status: JobStatus
    result: dict | list | str | None = None
    error: str | None = None
