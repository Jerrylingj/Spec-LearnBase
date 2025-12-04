"""知识空间数据模型"""
from datetime import datetime
from typing import TYPE_CHECKING, Optional
from uuid import uuid4

from pydantic import BaseModel, Field
from sqlalchemy import Boolean, DateTime, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .database import Base

if TYPE_CHECKING:
    from .db_models import DocumentORM, ChatSessionORM


class KnowledgeSpaceORM(Base):
    """知识空间 SQLAlchemy ORM 模型"""
    __tablename__ = "knowledge_spaces"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid4()))
    name: Mapped[str] = mapped_column(String(50), nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    icon: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    is_default: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime, default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, default=func.now(), onupdate=func.now(), nullable=False
    )

    # Relationships
    documents: Mapped[list["DocumentORM"]] = relationship(
        "DocumentORM", back_populates="space", cascade="all, delete-orphan"
    )
    sessions: Mapped[list["ChatSessionORM"]] = relationship(
        "ChatSessionORM", back_populates="space"
    )


# Pydantic 模型 (API用)
class KnowledgeSpace(BaseModel):
    """知识空间 Pydantic 模型"""
    id: str = Field(default_factory=lambda: str(uuid4()))
    name: str = Field(min_length=1, max_length=50)
    description: Optional[str] = Field(default=None, max_length=500)
    icon: Optional[str] = Field(default="📚", max_length=50)
    is_default: bool = False
    document_count: int = 0
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    class Config:
        from_attributes = True


class CreateSpaceRequest(BaseModel):
    """创建知识空间请求"""
    name: str = Field(min_length=1, max_length=50)
    description: Optional[str] = Field(default=None, max_length=500)
    icon: Optional[str] = Field(default="📚", max_length=50)


class UpdateSpaceRequest(BaseModel):
    """更新知识空间请求"""
    name: Optional[str] = Field(default=None, min_length=1, max_length=50)
    description: Optional[str] = Field(default=None, max_length=500)
    icon: Optional[str] = Field(default=None, max_length=50)


class SpaceResponse(BaseModel):
    """知识空间响应"""
    id: str
    name: str
    description: Optional[str] = None
    icon: Optional[str] = None
    is_default: bool = Field(alias="isDefault")
    document_count: int = Field(alias="documentCount")
    created_at: datetime = Field(alias="createdAt")
    updated_at: datetime = Field(alias="updatedAt")

    class Config:
        populate_by_name = True
        from_attributes = True
