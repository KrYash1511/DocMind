import logging
from typing import Iterable

import requests

from docmind.core.config import get_settings

logger = logging.getLogger(__name__)


class OpenRouterError(RuntimeError):
    pass


class OpenRouterClient:
    def __init__(self):
        settings = get_settings()
        if not settings.openrouter_api_key:
            raise OpenRouterError("OPENROUTER_API_KEY is required")
        self.api_key = settings.openrouter_api_key
        self.base_url = settings.openrouter_base_url.rstrip("/")
        self.embedding_model = settings.openrouter_embedding_model
        self.chat_model = settings.openrouter_chat_model

    @property
    def headers(self) -> dict[str, str]:
        return {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json",
            "HTTP-Referer": "http://localhost:8000",
            "X-Title": "DocMindAI",
        }

    def embed(self, texts: Iterable[str], batch_size: int = 24) -> list[list[float]]:
        embeddings: list[list[float]] = []
        items = list(texts)
        for start in range(0, len(items), batch_size):
            batch = items[start : start + batch_size]
            response = requests.post(
                f"{self.base_url}/embeddings",
                headers=self.headers,
                json={"model": self.embedding_model, "input": batch, "encoding_format": "float"},
                timeout=90,
            )
            if response.status_code >= 400:
                logger.error("OpenRouter embedding failed: %s", response.text[:500])
                raise OpenRouterError("Embedding request failed")
            payload = response.json()
            embeddings.extend(item["embedding"] for item in payload["data"])
        return embeddings

    def chat(self, messages: list[dict[str, str]], temperature: float = 0.2) -> str:
        response = requests.post(
            f"{self.base_url}/chat/completions",
            headers=self.headers,
            json={"model": self.chat_model, "messages": messages, "temperature": temperature},
            timeout=120,
        )
        if response.status_code >= 400:
            logger.error("OpenRouter chat failed: %s", response.text[:500])
            raise OpenRouterError("Chat completion request failed")
        return response.json()["choices"][0]["message"]["content"].strip()
