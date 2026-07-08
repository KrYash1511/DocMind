import json
from datetime import UTC, datetime
from pathlib import Path
from threading import Lock

from docmind.core.config import get_settings
from docmind.schemas import DocumentRecord


class MetadataStore:
    def __init__(self, path: Path | None = None):
        self.path = path or get_settings().metadata_path
        self.path.parent.mkdir(parents=True, exist_ok=True)
        self._lock = Lock()

    def _read(self) -> dict[str, dict]:
        if not self.path.exists():
            return {}
        return json.loads(self.path.read_text(encoding="utf-8") or "{}")

    def _write(self, data: dict[str, dict]) -> None:
        self.path.write_text(json.dumps(data, indent=2), encoding="utf-8")

    @staticmethod
    def now() -> str:
        return datetime.now(UTC).isoformat()

    def list_documents(self) -> list[DocumentRecord]:
        with self._lock:
            records = [DocumentRecord(**item) for item in self._read().values()]
        return sorted(records, key=lambda item: item.created_at, reverse=True)

    def get_document(self, document_id: str) -> DocumentRecord | None:
        with self._lock:
            payload = self._read().get(document_id)
        return DocumentRecord(**payload) if payload else None

    def upsert_document(self, record: DocumentRecord) -> DocumentRecord:
        with self._lock:
            data = self._read()
            data[record.id] = record.model_dump()
            self._write(data)
        return record

    def patch_document(self, document_id: str, **updates) -> DocumentRecord:
        with self._lock:
            data = self._read()
            if document_id not in data:
                raise KeyError(f"Document {document_id} not found")
            data[document_id].update(updates)
            data[document_id]["updated_at"] = self.now()
            self._write(data)
            return DocumentRecord(**data[document_id])
