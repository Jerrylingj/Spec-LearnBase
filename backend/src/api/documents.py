"""文档API路由"""
from typing import Optional
from uuid import UUID

from fastapi import APIRouter, File, UploadFile, HTTPException, BackgroundTasks, Body, Form
from loguru import logger
from pydantic import BaseModel

from ..config import settings
from ..models.document import (
    DocumentResponse,
    DocumentStatusResponse,
    DocumentUploadResponse,
)
from ..services.document_service import document_service

router = APIRouter()


class MoveDocumentRequest(BaseModel):
    """移动文档请求"""
    target_space_id: str


@router.post("/upload", response_model=DocumentUploadResponse, status_code=202)
async def upload_document(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    space_id: Optional[str] = Form(default=None),
):
    """上传PDF文档
    
    Args:
        file: PDF文件
        space_id: 目标知识空间ID（可选，默认上传到默认空间）
    """
    # 验证文件类型
    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="只支持PDF文件")

    # 读取文件内容
    content = await file.read()
    file_size = len(content)

    # 验证文件大小
    if file_size > settings.max_file_size:
        max_mb = settings.max_file_size / 1024 / 1024
        raise HTTPException(status_code=400, detail=f"文件大小超过限制: {max_mb:.1f}MB")

    # 上传文档
    document = await document_service.upload_document(
        filename=file.filename,
        content=content,
        file_size=file_size,
        space_id=space_id,
    )

    # 后台处理文档
    background_tasks.add_task(process_document_task, document.id)

    return DocumentUploadResponse(
        document_id=document.id,
        message="文档上传成功，正在处理中",
    )


async def process_document_task(document_id: UUID):
    """后台处理文档任务"""
    try:
        await document_service.process_document(document_id)
    except Exception as e:
        logger.error(f"后台处理文档失败: {document_id} - {e}")


@router.get("/{document_id}", response_model=DocumentResponse)
async def get_document(document_id: UUID):
    """获取文档信息"""
    document = await document_service.get_document(document_id)
    if not document:
        raise HTTPException(status_code=404, detail="文档不存在")

    status = await document_service.get_document_status(document_id)

    return DocumentResponse(
        id=document.id,
        space_id=document.space_id,
        filename=document.filename,
        file_size=document.file_size,
        upload_time=document.upload_time,
        status=DocumentStatusResponse(**status),
        chunk_count=document.chunk_count,
        error_message=document.error_message,
    )


@router.get("/{document_id}/status", response_model=DocumentStatusResponse)
async def get_document_status(document_id: UUID):
    """获取文档处理状态"""
    status = await document_service.get_document_status(document_id)
    if not status:
        raise HTTPException(status_code=404, detail="文档不存在")

    return DocumentStatusResponse(**status)


@router.delete("/{document_id}", status_code=204)
async def delete_document(document_id: UUID):
    """删除文档"""
    success = await document_service.delete_document(document_id)
    if not success:
        raise HTTPException(status_code=404, detail="文档不存在")


@router.put("/{document_id}/move", response_model=DocumentResponse)
async def move_document(document_id: UUID, request: MoveDocumentRequest):
    """移动文档到其他知识空间"""
    document = await document_service.move_document(document_id, request.target_space_id)
    if not document:
        raise HTTPException(status_code=404, detail="文档不存在")

    status = await document_service.get_document_status(document_id)

    return DocumentResponse(
        id=document.id,
        space_id=document.space_id,
        filename=document.filename,
        file_size=document.file_size,
        upload_time=document.upload_time,
        status=DocumentStatusResponse(**status),
        chunk_count=document.chunk_count,
        error_message=document.error_message,
    )


@router.get("", response_model=list[DocumentResponse])
async def get_all_documents(space_id: Optional[str] = None):
    """获取所有文档列表
    
    Args:
        space_id: 按知识空间过滤（可选）
    """
    documents = await document_service.get_all_documents(space_id=space_id)

    return [
        DocumentResponse(
            id=doc.id,
            space_id=doc.space_id,
            filename=doc.filename,
            file_size=doc.file_size,
            upload_time=doc.upload_time,
            status=DocumentStatusResponse(
                status=doc.status,
                progress=100 if doc.status.value == "ready" else 0,
                message="处理完成" if doc.status.value == "ready" else doc.error_message,
            ),
            chunk_count=doc.chunk_count,
            error_message=doc.error_message,
        )
        for doc in documents
    ]
