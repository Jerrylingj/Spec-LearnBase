"""基础Pydantic模型"""
from datetime import datetime
from typing import Optional
from uuid import UUID, uuid4

from pydantic import BaseModel, Field


class BaseSchema(BaseModel):
    """基础模型"""

    class Config:
        from_attributes = True


class TimestampMixin(BaseModel):
    """时间戳混入"""

    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: Optional[datetime] = None


class IDMixin(BaseModel):
    """ID混入"""

    id: UUID = Field(default_factory=uuid4)


class APIResponse(BaseModel):
    """统一API响应格式"""

    success: bool = True
    message: str = "操作成功"
    data: Optional[dict] = None


class ErrorResponse(BaseModel):
    """错误响应格式"""

    success: bool = False
    code: str
    message: str
    details: Optional[dict] = None
