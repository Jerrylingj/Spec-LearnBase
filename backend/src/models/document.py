"""文档相关数据模型"""
from datetime import datetime
from enum import Enum
from typing import Optional
from uuid import UUID, uuid4

from pydantic import BaseModel, Field


class DocumentStatus(str, Enum):
    """文档处理状态"""
    PENDING = "pending"
    PROCESSING = "processing"
    READY = "ready"
    ERROR = "error"


class Document(BaseModel):
    """文档模型"""
    id: UUID = Field(default_factory=uuid4)
    space_id: Optional[str] = None  # 所属知识空间ID
    filename: str
    file_path: str
    file_size: int = Field(gt=0)
    upload_time: datetime = Field(default_factory=datetime.utcnow)
    status: DocumentStatus = DocumentStatus.PENDING
    markdown_content: Optional[str] = None
    chunk_count: int = 0
    error_message: Optional[str] = None
    updated_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class DocumentChunk(BaseModel):
    """文档块模型"""
    id: UUID = Field(default_factory=uuid4)
    document_id: UUID
    content: str
    chunk_index: int = Field(ge=0)
    section_title: Optional[str] = None
    page_number: Optional[int] = None
    start_char: int = Field(ge=0)
    end_char: int = Field(gt=0)
    # embedding 存储在向量数据库中，不在此模型中

    class Config:
        from_attributes = True


# API请求/响应模型
class DocumentUploadResponse(BaseModel):
    """文档上传响应"""
    document_id: UUID = Field(alias="documentId")
    message: str

    class Config:
        populate_by_name = True


class DocumentStatusResponse(BaseModel):
    """文档状态响应"""
    status: DocumentStatus
    progress: int = Field(ge=0, le=100)
    message: Optional[str] = None


class DocumentResponse(BaseModel):
    """文档信息响应"""
    id: UUID
    space_id: Optional[str] = Field(default=None, alias="spaceId")
    filename: str
    file_size: int = Field(alias="fileSize")
    upload_time: datetime = Field(alias="uploadTime")
    status: DocumentStatusResponse
    chunk_count: int = Field(alias="chunkCount")
    error_message: Optional[str] = Field(default=None, alias="errorMessage")

    class Config:
        populate_by_name = True
