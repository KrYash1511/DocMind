from pathlib import Path
from shutil import copyfile
from uuid import uuid4

from docmind.core.config import get_settings
from docmind.schemas import DocumentRecord
from docmind.services.metadata_store import MetadataStore
from docmind.workers.tasks import index_document


if __name__ == "__main__":
    source = Path(__file__).parent / "nodejs.pdf"
    settings = get_settings()
    store = MetadataStore()
    document_id = str(uuid4())
    target = settings.upload_dir / f"{document_id}.pdf"
    copyfile(source, target)
    now = store.now()
    store.upsert_document(
        DocumentRecord(
            id=document_id,
            file_name=source.name,
            stored_name=str(target),
            status="queued",
            created_at=now,
            updated_at=now,
        )
    )
    print(index_document(document_id))
