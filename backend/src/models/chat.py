"""聊天相关数据模型"""
from datetime import datetime
from typing import Optional
from uuid import UUID, uuid4

from pydantic import BaseModel, Field


class Source(BaseModel):
    """引用来源"""
    chunk_id: str = Field(alias="chunkId")
    excerpt: str
    relevance_score: float = Field(alias="relevanceScore", ge=0.0, le=1.0)

    class Config:
        populate_by_name = True


class Query(BaseModel):
    """查询模型"""
    id: UUID = Field(default_factory=uuid4)
    session_id: UUID
    original_text: str
    expanded_queries: Optional[list[str]] = None
    hypothetical_answer: Optional[str] = None
    retrieved_chunks: Optional[list[str]] = None
    timestamp: datetime = Field(default_factory=datetime.utcnow)

    class Config:
        from_attributes = True


class Answer(BaseModel):
    """回答模型"""
    id: UUID = Field(default_factory=uuid4)
    query_id: UUID
    content: str
    sources: list[Source] = Field(default_factory=list)
    confidence: float = Field(ge=0.0, le=1.0, default=0.0)
    generation_time: int = Field(ge=0, default=0)  # 毫秒
    timestamp: datetime = Field(default_factory=datetime.utcnow)

    class Config:
        from_attributes = True


# API请求/响应模型
class ChatRequest(BaseModel):
    """聊天请求"""
    document_id: Optional[UUID] = Field(default=None, alias="documentId")
    space_id: Optional[str] = Field(default=None, alias="spaceId")
    session_id: Optional[UUID] = Field(default=None, alias="sessionId")
    message: str = Field(min_length=1)
    use_hyde: bool = Field(default=True, alias="useHyde")
    use_mqe: bool = Field(default=True, alias="useMqe")

    class Config:
        populate_by_name = True


class ChatMessage(BaseModel):
    """聊天消息"""
    id: UUID
    role: str  # "user" | "assistant"
    content: str
    sources: Optional[list[Source]] = None
    timestamp: datetime

    class Config:
        from_attributes = True
