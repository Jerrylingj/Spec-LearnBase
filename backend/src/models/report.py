"""学习报告相关的 ORM 和 Pydantic 模型"""
from datetime import datetime
from typing import Optional
from uuid import uuid4

from pydantic import BaseModel, Field
from sqlalchemy import DateTime, ForeignKey, Index, Integer, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column

from .database import Base


# ==================== ORM Models ====================

class ReportTaskORM(Base):
    """报告生成任务 SQLAlchemy ORM 模型"""
    __tablename__ = "report_tasks"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid4()))
    space_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("knowledge_spaces.id", ondelete="CASCADE"), nullable=False
    )
    status: Mapped[str] = mapped_column(
        String(20), nullable=False, default="pending"
    )  # pending/processing/completed/failed
    error_message: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime, default=func.now(), nullable=False
    )
    completed_at: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)

    __table_args__ = (
        Index("idx_report_task_space_status", "space_id", "status"),
    )


class LearningReportORM(Base):
    """学习报告 SQLAlchemy ORM 模型"""
    __tablename__ = "learning_reports"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid4()))
    space_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("knowledge_spaces.id", ondelete="CASCADE"), nullable=False, unique=True
    )
    content: Mapped[str] = mapped_column(Text, nullable=False)
    message_count: Mapped[int] = mapped_column(Integer, default=0)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, default=func.now(), onupdate=func.now(), nullable=False
    )


class ProgressSummaryORM(Base):
    """进度摘要 SQLAlchemy ORM 模型（用于增量分析）"""
    __tablename__ = "progress_summaries"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid4()))
    space_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("knowledge_spaces.id", ondelete="CASCADE"), nullable=False, unique=True
    )
    summary: Mapped[str] = mapped_column(Text, nullable=False)
    last_message_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("chat_messages.id", ondelete="SET NULL"), nullable=True
    )
    topics_covered: Mapped[str] = mapped_column(Text, default="[]")  # JSON array
    knowledge_gaps: Mapped[str] = mapped_column(Text, default="[]")  # JSON array
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, default=func.now(), onupdate=func.now(), nullable=False
    )


# ==================== Pydantic Models ====================

class ReportTaskResponse(BaseModel):
    """报告任务响应模型"""
    id: str
    space_id: str = Field(alias="spaceId")
    status: str  # pending/processing/completed/failed
    error_message: Optional[str] = Field(None, alias="errorMessage")
    created_at: datetime = Field(alias="createdAt")
    completed_at: Optional[datetime] = Field(None, alias="completedAt")

    class Config:
        populate_by_name = True
        from_attributes = True


class LearningReportResponse(BaseModel):
    """学习报告响应模型"""
    id: str
    space_id: str = Field(alias="spaceId")
    content: str  # Markdown
    message_count: int = Field(alias="messageCount")
    updated_at: datetime = Field(alias="updatedAt")

    class Config:
        populate_by_name = True
        from_attributes = True


class ReportStatsResponse(BaseModel):
    """轻量统计响应模型（即时计算）"""
    space_id: str = Field(alias="spaceId")
    session_count: int = Field(alias="sessionCount")
    message_count: int = Field(alias="messageCount")
    last_activity: Optional[datetime] = Field(None, alias="lastActivity")

    class Config:
        populate_by_name = True
