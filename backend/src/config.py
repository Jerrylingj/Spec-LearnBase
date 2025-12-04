"""应用配置加载器"""
import os
from pathlib import Path
from typing import Optional

import yaml
from pydantic import Field
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    """应用配置"""

    # OpenAI配置（兼容DeepSeek等API）
    openai_api_key: str = Field(default="", env="OPENAI_API_KEY")
    openai_base_url: str = Field(
        default="https://api.openai.com/v1", env="OPENAI_BASE_URL"
    )
    # LLM模型名称（DeepSeek用 deepseek-chat，OpenAI用 gpt-3.5-turbo 或 gpt-4）
    llm_model: str = Field(default="deepseek-chat", env="LLM_MODEL")

    # 应用配置
    app_name: str = "PDF智能学习助手"
    app_env: str = Field(default="development", env="APP_ENV")
    debug: bool = Field(default=True, env="DEBUG")

    # 数据目录
    data_dir: Path = Field(default=Path("../data"), env="DATA_DIR")
    documents_dir: Path = Field(default=Path("../data/documents"), env="DOCUMENTS_DIR")
    indexes_dir: Path = Field(default=Path("../data/indexes"), env="INDEXES_DIR")
    user_data_dir: Path = Field(default=Path("../data/user"), env="USER_DATA_DIR")

    # 文件上传限制
    max_file_size: int = Field(default=52428800, env="MAX_FILE_SIZE")  # 50MB

    # 向量存储配置
    chroma_persist_dir: Path = Field(
        default=Path("../data/indexes"), env="CHROMA_PERSIST_DIR"
    )
    # 使用本地 sentence-transformers 模型（支持中文）
    embedding_model: str = Field(
        default="paraphrase-multilingual-MiniLM-L12-v2", env="EMBEDDING_MODEL"
    )

    # 服务器配置
    host: str = Field(default="0.0.0.0", env="HOST")
    port: int = Field(default=8000, env="PORT")

    # CORS配置
    cors_origins: list[str] = ["http://localhost:5173", "http://127.0.0.1:5173"]

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"


def load_yaml_config(config_path: Optional[Path] = None) -> dict:
    """加载YAML配置文件"""
    if config_path is None:
        config_path = Path(__file__).parent.parent.parent / "config" / "settings.yaml"

    if not config_path.exists():
        return {}

    with open(config_path, "r", encoding="utf-8") as f:
        return yaml.safe_load(f) or {}


# 全局配置实例
settings = Settings()
yaml_config = load_yaml_config()
