"""向量存储服务 - 简单的基于NumPy的实现（避免ChromaDB的onnxruntime依赖问题）"""
import json
from pathlib import Path
from typing import Optional

import numpy as np
from loguru import logger

from ..config import settings
from ..utils.embedding import get_embeddings


class VectorStore:
    """简单的向量存储服务 - 基于NumPy实现"""

    def __init__(self):
        self._documents: dict[str, dict] = {}  # id -> {content, metadata, embedding}
        self._persist_path: Optional[Path] = None
        self._loaded = False

    def _ensure_loaded(self):
        """确保数据已加载"""
        if self._loaded:
            return
        
        self._persist_path = settings.indexes_dir / "vector_store.json"
        settings.indexes_dir.mkdir(parents=True, exist_ok=True)
        
        if self._persist_path.exists():
            try:
                with open(self._persist_path, "r", encoding="utf-8") as f:
                    data = json.load(f)
                    self._documents = data.get("documents", {})
                logger.info(f"加载向量存储: {len(self._documents)} 个文档块")
            except Exception as e:
                logger.error(f"加载向量存储失败: {e}")
                self._documents = {}
        
        self._loaded = True

    def _save(self):
        """保存到磁盘"""
        if self._persist_path:
            try:
                with open(self._persist_path, "w", encoding="utf-8") as f:
                    json.dump({"documents": self._documents}, f, ensure_ascii=False)
            except Exception as e:
                logger.error(f"保存向量存储失败: {e}")

    def add_documents(
        self,
        texts: list[str],
        metadatas: list[dict],
        ids: list[str],
    ):
        """添加文档到向量存储"""
        self._ensure_loaded()
        
        if not texts:
            return

        try:
            # 生成嵌入向量
            embeddings = get_embeddings(texts)

            # 添加到存储
            for i, doc_id in enumerate(ids):
                self._documents[doc_id] = {
                    "content": texts[i],
                    "metadata": metadatas[i],
                    "embedding": embeddings[i],
                }

            self._save()
            logger.info(f"添加 {len(texts)} 个文档块到向量存储")
        except Exception as e:
            logger.error(f"添加文档到向量存储失败: {e}")
            raise

    def _cosine_similarity(self, a: list[float], b: list[float]) -> float:
        """计算余弦相似度"""
        a_np = np.array(a)
        b_np = np.array(b)
        return float(np.dot(a_np, b_np) / (np.linalg.norm(a_np) * np.linalg.norm(b_np)))

    def search(
        self,
        query: str,
        n_results: int = 5,
        document_id: Optional[str] = None,
        space_id: Optional[str] = None,
    ) -> list[dict]:
        """搜索相似文档
        
        Args:
            query: 查询文本
            n_results: 返回结果数量
            document_id: 按文档ID过滤（可选）
            space_id: 按知识空间ID过滤（可选）
        """
        self._ensure_loaded()
        
        try:
            # 生成查询向量
            query_embedding = get_embeddings([query])[0]

            # 计算相似度
            results = []
            for doc_id, doc in self._documents.items():
                metadata = doc.get("metadata", {})
                
                # 按文档ID过滤
                if document_id and metadata.get("document_id") != document_id:
                    continue
                
                # 按知识空间ID过滤
                if space_id and metadata.get("space_id") != space_id:
                    continue
                
                similarity = self._cosine_similarity(query_embedding, doc["embedding"])
                distance = 1 - similarity  # 转换为距离
                
                results.append({
                    "id": doc_id,
                    "content": doc["content"],
                    "metadata": metadata,
                    "distance": distance,
                })

            # 按距离排序
            results.sort(key=lambda x: x["distance"])
            return results[:n_results]
        except Exception as e:
            logger.error(f"向量搜索失败: {e}")
            raise

    def search_with_multiple_queries(
        self,
        queries: list[str],
        n_results: int = 5,
        document_id: Optional[str] = None,
        space_id: Optional[str] = None,
    ) -> list[dict]:
        """使用多个查询进行搜索并合并结果
        
        Args:
            queries: 查询文本列表
            n_results: 返回结果数量
            document_id: 按文档ID过滤（可选）
            space_id: 按知识空间ID过滤（可选）
        """
        all_results: dict[str, dict] = {}

        for query in queries:
            results = self.search(query, n_results, document_id, space_id)
            for result in results:
                doc_id = result["id"]
                if doc_id not in all_results:
                    all_results[doc_id] = result
                else:
                    # 取最小距离（最相似）
                    if result["distance"] < all_results[doc_id]["distance"]:
                        all_results[doc_id] = result

        # 按距离排序并返回前n个
        sorted_results = sorted(all_results.values(), key=lambda x: x["distance"])
        return sorted_results[:n_results]

    def delete_by_document(self, document_id: str):
        """删除指定文档的所有向量"""
        self._ensure_loaded()
        
        try:
            to_delete = [
                doc_id for doc_id, doc in self._documents.items()
                if doc["metadata"].get("document_id") == document_id
            ]
            for doc_id in to_delete:
                del self._documents[doc_id]
            
            self._save()
            logger.info(f"删除文档向量: {document_id}, 共 {len(to_delete)} 个块")
        except Exception as e:
            logger.error(f"删除文档向量失败: {e}")
            raise

    def delete_by_space(self, space_id: str):
        """删除指定知识空间的所有向量"""
        self._ensure_loaded()
        
        try:
            to_delete = [
                doc_id for doc_id, doc in self._documents.items()
                if doc["metadata"].get("space_id") == space_id
            ]
            for doc_id in to_delete:
                del self._documents[doc_id]
            
            self._save()
            logger.info(f"删除知识空间向量: {space_id}, 共 {len(to_delete)} 个块")
        except Exception as e:
            logger.error(f"删除知识空间向量失败: {e}")
            raise

    def update_space_id(self, document_id: str, new_space_id: str):
        """更新文档的知识空间ID"""
        self._ensure_loaded()
        
        try:
            updated_count = 0
            for doc_id, doc in self._documents.items():
                if doc["metadata"].get("document_id") == document_id:
                    doc["metadata"]["space_id"] = new_space_id
                    updated_count += 1
            
            if updated_count > 0:
                self._save()
                logger.info(f"更新文档空间ID: {document_id} -> {new_space_id}, 共 {updated_count} 个块")
        except Exception as e:
            logger.error(f"更新文档空间ID失败: {e}")
            raise

    def persist(self):
        """持久化数据"""
        self._save()


# 全局实例
vector_store = VectorStore()
