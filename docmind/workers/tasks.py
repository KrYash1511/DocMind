import logging
from pathlib import Path

from docmind.schemas import ChatResult
from docmind.services.metadata_store import MetadataStore
from docmind.services.pdf_processing import chunk_pdf
from docmind.services.rag import answer_question
from docmind.services.vector_store import VectorStore

logger = logging.getLogger(__name__)


def index_document(document_id: str) -> dict:
    store = MetadataStore()
    record = store.get_document(document_id)
    if record is None:
        raise ValueError(f"Document {document_id} not found")

    try:
        store.patch_document(document_id, status="indexing", error=None)
        chunks, page_count = chunk_pdf(Path(record.stored_name))
        chunk_count = VectorStore().upsert_chunks(record.id, record.file_name, chunks)
        updated = store.patch_document(
            document_id,
            status="ready",
            pages=page_count,
            chunks=chunk_count,
            error=None,
        )
        return updated.model_dump()
    except Exception as exc:
        logger.exception("Indexing failed for %s", document_id)
        store.patch_document(document_id, status="failed", error=str(exc))
        raise


def answer_chat(query: str, document_ids: list[str] | None = None) -> dict:
    result: ChatResult = answer_question(query, document_ids)
    return result.model_dump()
