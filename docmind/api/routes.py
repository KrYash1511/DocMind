from pathlib import Path
from uuid import uuid4

from fastapi import APIRouter, File, HTTPException, UploadFile
from fastapi.responses import FileResponse
from rq.job import Job

from docmind.core.config import get_settings
from docmind.core.rq import get_queue
from docmind.schemas import ChatRequest, DocumentRecord, JobResponse, UploadResponse
from docmind.services.metadata_store import MetadataStore
from docmind.workers.tasks import answer_chat, index_document

router = APIRouter(prefix="/api")


@router.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok", "app": get_settings().app_name}


@router.get("/documents", response_model=list[DocumentRecord])
def list_documents() -> list[DocumentRecord]:
    return MetadataStore().list_documents()


@router.post("/documents", response_model=UploadResponse)
async def upload_documents(files: list[UploadFile] = File(...)) -> UploadResponse:
    settings = get_settings()
    store = MetadataStore()
    queue = get_queue()
    records: list[DocumentRecord] = []
    job_ids: list[str] = []

    for file in files:
        if not file.filename or not file.filename.lower().endswith(".pdf"):
            raise HTTPException(status_code=400, detail="Only PDF files are supported")
        content = await file.read()
        if len(content) > settings.max_upload_mb * 1024 * 1024:
            raise HTTPException(status_code=413, detail=f"{file.filename} exceeds upload limit")

        document_id = str(uuid4())
        safe_name = Path(file.filename).name
        stored_path = settings.upload_dir / f"{document_id}.pdf"
        stored_path.write_bytes(content)
        now = store.now()
        record = DocumentRecord(
            id=document_id,
            file_name=safe_name,
            stored_name=str(stored_path),
            status="queued",
            created_at=now,
            updated_at=now,
        )
        store.upsert_document(record)
        job = queue.enqueue(index_document, document_id, job_timeout=900)
        records.append(record)
        job_ids.append(job.id)
    return UploadResponse(documents=records, job_ids=job_ids)


@router.post("/chat", response_model=JobResponse)
def chat(request: ChatRequest) -> JobResponse:
    ready_ids = {doc.id for doc in MetadataStore().list_documents() if doc.status == "ready"}
    requested = request.document_ids or list(ready_ids)
    if not ready_ids:
        raise HTTPException(status_code=400, detail="Upload and index at least one PDF first")
    if requested and not set(requested).issubset(ready_ids):
        raise HTTPException(status_code=400, detail="One or more selected documents are not ready")
    job = get_queue().enqueue(answer_chat, request.query, requested, job_timeout=900)
    return JobResponse(id=job.id, status="queued")


@router.get("/jobs/{job_id}", response_model=JobResponse)
def job_status(job_id: str) -> JobResponse:
    try:
        job = Job.fetch(job_id, connection=get_queue().connection)
    except Exception as exc:
        raise HTTPException(status_code=404, detail="Job not found") from exc
    if job.is_finished:
        return JobResponse(id=job.id, status="finished", result=job.result)
    if job.is_failed:
        message = str(job.exc_info).splitlines()[-1] if job.exc_info else "Job failed"
        return JobResponse(id=job.id, status="failed", error=message)
    if job.is_started:
        return JobResponse(id=job.id, status="started")
    if job.is_deferred:
        return JobResponse(id=job.id, status="deferred")
    if job.is_queued:
        return JobResponse(id=job.id, status="queued")
    return JobResponse(id=job.id, status="unknown")


@router.get("/documents/{document_id}/file")
def document_file(document_id: str) -> FileResponse:
    record = MetadataStore().get_document(document_id)
    if record is None:
        raise HTTPException(status_code=404, detail="Document not found")
    path = Path(record.stored_name)
    if not path.exists():
        raise HTTPException(status_code=404, detail="PDF file missing from storage")
    return FileResponse(path, media_type="application/pdf", filename=record.file_name)
