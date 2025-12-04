"""知识空间API路由"""
from typing import Optional

from fastapi import APIRouter, HTTPException, Query

from ..models.space import (
    CreateSpaceRequest,
    UpdateSpaceRequest,
    SpaceResponse,
    KnowledgeSpace,
)
from ..models.document import DocumentResponse, DocumentStatusResponse
from ..services.space_service import space_service
from ..services.document_service import document_service

router = APIRouter()


def space_to_response(space: KnowledgeSpace) -> SpaceResponse:
    """将KnowledgeSpace转换为SpaceResponse"""
    return SpaceResponse(
        id=space.id,
        name=space.name,
        description=space.description,
        icon=space.icon,
        is_default=space.is_default,
        document_count=space.document_count,
        created_at=space.created_at,
        updated_at=space.updated_at,
    )


@router.post("", response_model=SpaceResponse, status_code=201)
async def create_space(request: CreateSpaceRequest):
    """创建知识空间"""
    space = await space_service.create_space(
        name=request.name,
        description=request.description,
        icon=request.icon,
    )
    return space_to_response(space)


@router.get("", response_model=list[SpaceResponse])
async def get_spaces():
    """获取所有知识空间"""
    spaces = await space_service.get_spaces()
    return [space_to_response(space) for space in spaces]


@router.get("/{space_id}", response_model=SpaceResponse)
async def get_space(space_id: str):
    """获取知识空间详情"""
    space = await space_service.get_space(space_id)
    if not space:
        raise HTTPException(status_code=404, detail="知识空间不存在")
    return space_to_response(space)


@router.put("/{space_id}", response_model=SpaceResponse)
async def update_space(space_id: str, request: UpdateSpaceRequest):
    """更新知识空间"""
    space = await space_service.update_space(
        space_id=space_id,
        name=request.name,
        description=request.description,
        icon=request.icon,
    )
    if not space:
        raise HTTPException(status_code=404, detail="知识空间不存在")
    return space_to_response(space)


@router.delete("/{space_id}", status_code=204)
async def delete_space(
    space_id: str,
    delete_documents: bool = Query(default=False, alias="deleteDocuments"),
):
    """删除知识空间
    
    Args:
        space_id: 空间ID
        delete_documents: 是否同时删除空间内的文档，默认False（移动到默认空间）
    """
    # 检查是否为默认空间
    space = await space_service.get_space(space_id)
    if not space:
        raise HTTPException(status_code=404, detail="知识空间不存在")
    
    if space.is_default:
        raise HTTPException(status_code=400, detail="不能删除默认知识空间")

    success = await space_service.delete_space(space_id, delete_documents)
    if not success:
        raise HTTPException(status_code=404, detail="知识空间不存在")


@router.get("/{space_id}/documents", response_model=list[DocumentResponse])
async def get_space_documents(space_id: str):
    """获取知识空间内的文档列表"""
    # 验证空间存在
    space = await space_service.get_space(space_id)
    if not space:
        raise HTTPException(status_code=404, detail="知识空间不存在")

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
