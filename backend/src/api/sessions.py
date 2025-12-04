"""会话API路由"""
import json
from typing import Optional

from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel

from ..services.chat_service import chat_service

router = APIRouter()


class SessionResponse(BaseModel):
    """会话响应"""
    id: str
    spaceId: Optional[str] = None
    documentId: Optional[str] = None
    title: Optional[str] = None
    createdAt: str
    updatedAt: str
    messageCount: int = 0


class MessageResponse(BaseModel):
    """消息响应"""
    id: str
    role: str
    content: str
    sources: Optional[list] = None
    createdAt: str


class SessionDetailResponse(SessionResponse):
    """会话详情响应（含消息）"""
    messages: list[MessageResponse] = []


@router.get("", response_model=list[SessionResponse])
async def get_sessions(
    space_id: Optional[str] = Query(default=None, alias="spaceId"),
    limit: int = Query(default=50, le=100),
):
    """获取会话列表"""
    sessions = await chat_service.get_sessions_with_message_count(space_id=space_id, limit=limit)

    return [
        SessionResponse(
            id=s["id"],
            spaceId=s["space_id"],
            documentId=s["document_id"],
            title=s["title"],
            createdAt=s["created_at"].isoformat(),
            updatedAt=s["updated_at"].isoformat(),
            messageCount=s["message_count"],
        )
        for s in sessions
    ]


@router.get("/{session_id}", response_model=SessionDetailResponse)
async def get_session(session_id: str):
    """获取会话详情（含消息）"""
    session = await chat_service.get_session(session_id)
    if not session:
        raise HTTPException(status_code=404, detail="会话不存在")

    messages = []
    if session.messages:
        for msg in session.messages:
            sources = None
            if msg.sources:
                try:
                    sources = json.loads(msg.sources)
                except:
                    pass

            messages.append(MessageResponse(
                id=msg.id,
                role=msg.role,
                content=msg.content,
                sources=sources,
                createdAt=msg.created_at.isoformat(),
            ))

    return SessionDetailResponse(
        id=session.id,
        spaceId=session.space_id,
        documentId=session.document_id,
        title=session.title,
        createdAt=session.created_at.isoformat(),
        updatedAt=session.updated_at.isoformat(),
        messageCount=len(messages),
        messages=messages,
    )


@router.delete("/{session_id}", status_code=204)
async def delete_session(session_id: str):
    """删除会话"""
    success = await chat_service.delete_session(session_id)
    if not success:
        raise HTTPException(status_code=404, detail="会话不存在")
