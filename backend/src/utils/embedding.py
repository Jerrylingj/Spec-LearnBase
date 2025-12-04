"""向量嵌入工具 - 使用本地 sentence-transformers 模型"""
from typing import Optional

from loguru import logger
from sentence_transformers import SentenceTransformer

from ..config import settings


class EmbeddingService:
    """本地嵌入服务 - 使用 sentence-transformers"""

    def __init__(self):
        self._model: Optional[SentenceTransformer] = None
        self._model_name = settings.embedding_model

    @property
    def model(self) -> SentenceTransformer:
        """懒加载 SentenceTransformer 模型"""
        if self._model is None:
            logger.info(f"加载本地嵌入模型: {self._model_name}")
            self._model = SentenceTransformer(self._model_name)
            logger.info(f"模型加载完成，向量维度: {self._model.get_sentence_embedding_dimension()}")
        return self._model

    def embed_text(self, text: str) -> list[float]:
        """生成单个文本的嵌入向量"""
        try:
            embedding = self.model.encode(text, convert_to_numpy=True)
            return embedding.tolist()
        except Exception as e:
            logger.error(f"生成嵌入向量失败: {e}")
            raise

    def embed_texts(self, texts: list[str]) -> list[list[float]]:
        """批量生成文本的嵌入向量"""
        if not texts:
            return []

        try:
            embeddings = self.model.encode(texts, convert_to_numpy=True)
            return embeddings.tolist()
        except Exception as e:
            logger.error(f"批量生成嵌入向量失败: {e}")
            raise


# 全局实例
embedding_service = EmbeddingService()


def get_embedding(text: str) -> list[float]:
    """获取文本嵌入向量"""
    return embedding_service.embed_text(text)


def get_embeddings(texts: list[str]) -> list[list[float]]:
    """批量获取文本嵌入向量"""
    return embedding_service.embed_texts(texts)
