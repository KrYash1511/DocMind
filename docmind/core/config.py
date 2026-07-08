from functools import lru_cache
from pathlib import Path

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    app_name: str = "DocMindAI"
    app_env: str = "development"
    openrouter_api_key: str = Field(default="", validation_alias="OPENROUTER_API_KEY")
    openrouter_base_url: str = "https://openrouter.ai/api/v1"
    openrouter_embedding_model: str = "nvidia/llama-nemotron-embed-vl-1b-v2:free"
    openrouter_chat_model: str = "nvidia/nemotron-3-nano-30b-a3b:free"
    qdrant_url: str = "http://localhost:6333"
    qdrant_collection: str = "docmind_chunks"
    redis_url: str = "redis://localhost:6379/0"
    storage_dir: Path = Path("storage")
    chunk_size: int = 1200
    chunk_overlap: int = 220
    retrieval_limit: int = 7
    max_upload_mb: int = 40

    @property
    def upload_dir(self) -> Path:
        return self.storage_dir / "uploads"

    @property
    def document_dir(self) -> Path:
        return self.storage_dir / "documents"

    @property
    def metadata_path(self) -> Path:
        return self.storage_dir / "documents.json"


@lru_cache
def get_settings() -> Settings:
    settings = Settings()
    settings.upload_dir.mkdir(parents=True, exist_ok=True)
    settings.document_dir.mkdir(parents=True, exist_ok=True)
    return settings
