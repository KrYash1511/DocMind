import hashlib
from uuid import NAMESPACE_URL, uuid5

from qdrant_client import QdrantClient
from qdrant_client.http.models import Distance, FieldCondition, Filter, MatchAny, PointStruct, VectorParams

from docmind.core.config import get_settings
from docmind.services.openrouter import OpenRouterClient
from docmind.services.pdf_processing import Chunk


class VectorStore:
    def __init__(self):
        self.settings = get_settings()
        self.client = QdrantClient(url=self.settings.qdrant_url)
        self.openrouter = OpenRouterClient()

    def ensure_collection(self, vector_size: int) -> None:
        collections = self.client.get_collections().collections
        exists = any(item.name == self.settings.qdrant_collection for item in collections)
        if not exists:
            self.client.create_collection(
                collection_name=self.settings.qdrant_collection,
                vectors_config=VectorParams(size=vector_size, distance=Distance.COSINE),
            )

    def upsert_chunks(self, document_id: str, file_name: str, chunks: list[Chunk]) -> int:
        if not chunks:
            return 0
        vectors = self.openrouter.embed([chunk.text for chunk in chunks])
        self.ensure_collection(len(vectors[0]))
        points = []
        for chunk, vector in zip(chunks, vectors, strict=True):
            stable = hashlib.sha1(f"{document_id}:{chunk.chunk_index}".encode("utf-8")).hexdigest()
            points.append(
                PointStruct(
                    id=str(uuid5(NAMESPACE_URL, stable)),
                    vector=vector,
                    payload={
                        "document_id": document_id,
                        "file_name": file_name,
                        "page": chunk.page,
                        "chunk_index": chunk.chunk_index,
                        "text": chunk.text,
                    },
                )
            )
        self.client.upsert(collection_name=self.settings.qdrant_collection, points=points)
        return len(points)

    def search(self, query: str, document_ids: list[str] | None = None) -> list[dict]:
        query_vector = self.openrouter.embed([query])[0]
        query_filter = None
        if document_ids:
            query_filter = Filter(must=[FieldCondition(key="document_id", match=MatchAny(any=document_ids))])
        hits = self.client.query_points(
            collection_name=self.settings.qdrant_collection,
            query=query_vector,
            query_filter=query_filter,
            limit=self.settings.retrieval_limit,
            with_payload=True,
        ).points
        return [{"score": hit.score, **(hit.payload or {})} for hit in hits]
