"""RAG检索服务"""
from typing import AsyncGenerator, Optional
from uuid import UUID

from openai import OpenAI
from loguru import logger

from ..config import settings
from ..models.chat import Source
from .vector_store import vector_store


class RAGService:
    """RAG检索增强生成服务"""

    def __init__(self):
        self._client: Optional[OpenAI] = None

    @property
    def client(self) -> OpenAI:
        """懒加载OpenAI客户端"""
        if self._client is None:
            self._client = OpenAI(
                api_key=settings.openai_api_key,
                base_url=settings.openai_base_url,
            )
        return self._client

    def retrieve(
        self,
        query: str,
        document_id: Optional[str] = None,
        space_id: Optional[str] = None,
        top_k: int = 5,
    ) -> list[dict]:
        """检索相关文档块
        
        Args:
            query: 查询文本
            document_id: 按文档ID过滤（可选）
            space_id: 按知识空间ID过滤（可选）
            top_k: 返回结果数量
        """
        results = vector_store.search(
            query=query,
            n_results=top_k,
            document_id=document_id,
            space_id=space_id,
        )
        return results

    def retrieve_with_mqe(
        self,
        query: str,
        document_id: Optional[str] = None,
        space_id: Optional[str] = None,
        top_k: int = 5,
        num_queries: int = 3,
    ) -> tuple[list[dict], list[str]]:
        """使用多查询扩展进行检索
        
        Args:
            query: 查询文本
            document_id: 按文档ID过滤（可选）
            space_id: 按知识空间ID过滤（可选）
            top_k: 返回结果数量
            num_queries: 扩展查询数量
        """
        # 生成扩展查询
        expanded_queries = self._expand_query(query, num_queries)
        all_queries = [query] + expanded_queries

        # 使用所有查询进行检索
        results = vector_store.search_with_multiple_queries(
            queries=all_queries,
            n_results=top_k,
            document_id=document_id,
            space_id=space_id,
        )

        return results, expanded_queries

    def retrieve_with_hyde(
        self,
        query: str,
        document_id: Optional[str] = None,
        space_id: Optional[str] = None,
        top_k: int = 5,
    ) -> tuple[list[dict], str]:
        """使用假设文档嵌入进行检索
        
        Args:
            query: 查询文本
            document_id: 按文档ID过滤（可选）
            space_id: 按知识空间ID过滤（可选）
            top_k: 返回结果数量
        """
        # 生成假设答案
        hypothetical_answer = self._generate_hypothetical_answer(query)

        # 使用假设答案进行检索
        results = vector_store.search(
            query=hypothetical_answer,
            n_results=top_k,
            document_id=document_id,
            space_id=space_id,
        )

        return results, hypothetical_answer

    def _expand_query(self, query: str, num_queries: int = 3) -> list[str]:
        """扩展查询为多个语义相关的查询"""
        try:
            response = self.client.chat.completions.create(
                model=settings.llm_model,
                messages=[
                    {
                        "role": "system",
                        "content": f"将用户的问题改写为{num_queries}个不同表述但含义相同的问题。每行一个问题，不要编号。",
                    },
                    {"role": "user", "content": query},
                ],
                temperature=0.7,
                max_tokens=200,
            )

            expanded = response.choices[0].message.content.strip().split("\n")
            return [q.strip() for q in expanded if q.strip()][:num_queries]
        except Exception as e:
            logger.error(f"查询扩展失败: {e}")
            return []

    def _generate_hypothetical_answer(self, query: str) -> str:
        """生成假设答案用于HyDE"""
        try:
            response = self.client.chat.completions.create(
                model=settings.llm_model,
                messages=[
                    {
                        "role": "system",
                        "content": "请假设你知道答案，直接回答以下问题。回答应该简洁、专业。",
                    },
                    {"role": "user", "content": query},
                ],
                temperature=0.5,
                max_tokens=300,
            )

            return response.choices[0].message.content.strip()
        except Exception as e:
            logger.error(f"生成假设答案失败: {e}")
            return query

    async def generate_answer(
        self,
        query: str,
        context_chunks: list[dict],
        conversation_history: Optional[list[dict]] = None,
    ) -> AsyncGenerator[str, None]:
        """基于检索结果生成回答（流式）"""
        # 构建上下文
        context = "\n\n".join([
            f"[来源 {i+1}]\n{chunk['content']}"
            for i, chunk in enumerate(context_chunks)
        ])

        # 构建消息
        messages = [
            {
                "role": "system",
                "content": """你是一个专业的学习助手，基于提供的文档内容回答用户问题。

规则：
1. 只基于提供的文档内容回答
2. 如果文档中没有相关信息，明确告知用户
3. 引用具体来源时使用[来源 N]标注
4. 回答要准确、简洁、有条理""",
            },
            {
                "role": "user",
                "content": f"文档内容：\n{context}\n\n问题：{query}",
            },
        ]

        # 添加对话历史
        if conversation_history:
            # 插入到system和当前问题之间
            for msg in conversation_history[-10:]:  # 最多保留10轮
                messages.insert(-1, msg)

        try:
            response = self.client.chat.completions.create(
                model=settings.llm_model,
                messages=messages,
                temperature=0.7,
                max_tokens=1000,
                stream=True,
            )

            for chunk in response:
                if chunk.choices[0].delta.content:
                    yield chunk.choices[0].delta.content

        except Exception as e:
            logger.error(f"生成回答失败: {e}")
            yield f"抱歉，生成回答时出错：{str(e)}"

    def format_sources(self, chunks: list[dict]) -> list[Source]:
        """格式化引用来源"""
        sources = []
        for chunk in chunks:
            # 计算相关性分数（距离转换为相似度）
            distance = chunk.get("distance", 1.0)
            relevance = max(0, 1 - distance)

            sources.append(Source(
                chunk_id=chunk["id"],
                excerpt=chunk["content"][:200] + "..." if len(chunk["content"]) > 200 else chunk["content"],
                relevance_score=relevance,
            ))

        return sources


# 全局实例
rag_service = RAGService()
