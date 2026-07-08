import re
from dataclasses import dataclass
from pathlib import Path

from pypdf import PdfReader

from docmind.core.config import get_settings


@dataclass
class Chunk:
    text: str
    page: int
    chunk_index: int


def clean_text(text: str) -> str:
    return re.sub(r"\s+", " ", text or "").strip()


def read_pdf_pages(path: Path) -> list[str]:
    reader = PdfReader(str(path))
    return [clean_text(page.extract_text() or "") for page in reader.pages]


def chunk_pdf(path: Path) -> tuple[list[Chunk], int]:
    settings = get_settings()
    pages = read_pdf_pages(path)
    chunks: list[Chunk] = []
    chunk_index = 0
    step = max(1, settings.chunk_size - settings.chunk_overlap)

    for page_number, text in enumerate(pages, start=1):
        if not text:
            continue
        for start in range(0, len(text), step):
            piece = text[start : start + settings.chunk_size].strip()
            if len(piece) < 80 and chunks:
                continue
            chunks.append(Chunk(text=piece, page=page_number, chunk_index=chunk_index))
            chunk_index += 1
    return chunks, len(pages)
