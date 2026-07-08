from docmind.schemas import ChatResult, Citation
from docmind.services.openrouter import OpenRouterClient
from docmind.services.vector_store import VectorStore


def build_context(hits: list[dict]) -> tuple[str, list[Citation]]:
    blocks: list[str] = []
    citations: list[Citation] = []
    seen: set[tuple[str, int]] = set()

    for index, hit in enumerate(hits, start=1):
        source_id = f"S{index}"
        text = str(hit.get("text", ""))
        page = int(hit.get("page") or 1)
        file_name = str(hit.get("file_name") or "Unknown PDF")
        document_id = str(hit.get("document_id") or "")
        blocks.append(f"[{source_id}] File: {file_name}\nPage: {page}\nContent: {text}")
        key = (document_id, page)
        if key not in seen:
            citations.append(
                Citation(
                    source_id=source_id,
                    document_id=document_id,
                    file_name=file_name,
                    page=page,
                    preview=text[:260],
                    score=float(hit["score"]) if hit.get("score") is not None else None,
                )
            )
            seen.add(key)
    return "\n\n".join(blocks), citations


def answer_question(query: str, document_ids: list[str] | None = None) -> ChatResult:
    hits = VectorStore().search(query=query, document_ids=document_ids)
    if not hits:
        return ChatResult(
            answer="I could not find relevant PDF context for that question. Upload or index a document first, then try again.",
            citations=[],
        )

    context, citations = build_context(hits)
    system = (
        "You are DocMindAI, a careful PDF research assistant. Answer only from the provided context. "
        "When a fact comes from the context, cite it inline using bracketed source ids like [S1]. "
        "If the context does not answer the question, say so plainly and suggest what document detail is missing. "
        "Be concise, accurate, and avoid inventing page numbers."
    )
    user = f"Question: {query}\n\nRetrieved PDF context:\n{context}"
    answer = OpenRouterClient().chat(
        [{"role": "system", "content": system}, {"role": "user", "content": user}]
    )
    return ChatResult(answer=answer, citations=citations)
