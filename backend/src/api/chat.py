"""聊天API路由"""
import json
from datetime import datetime
from uuid import UUID, uuid4

from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse
from loguru import logger

from ..models.document import DocumentStatus
from ..models.chat import ChatRequest, ChatMessage, Source
from ..services.document_service import document_service
from ..services.rag_service import rag_service
from ..services.chat_service import chat_service

router = APIRouter()


@router.post("")
async def chat(request: ChatRequest):
    """发送问题并获取回答（SSE流式）
    
    支持两种检索模式：
    1. 按文档检索：指定 document_id
    2. 按知识空间检索：指定 space_id（检索空间内所有文档）
    """
    # 验证参数：必须指定 document_id 或 space_id
    if not request.document_id and not request.space_id:
        raise HTTPException(status_code=400, detail="必须指定 documentId 或 spaceId")

    # 如果指定了文档，验证文档状态
    document_id_str = None
    if request.document_id:
        document = await document_service.get_document(request.document_id)
        if not document:
            raise HTTPException(status_code=404, detail="文档不存在")
        if document.status != DocumentStatus.READY:
            raise HTTPException(status_code=400, detail="文档尚未处理完成")
        document_id_str = str(request.document_id)

    space_id = request.space_id

    # 获取或创建会话（持久化到数据库）
    db_session = await chat_service.get_or_create_session(
        session_id=str(request.session_id) if request.session_id else None,
        space_id=space_id,
        document_id=document_id_str,
    )
    session_id = db_session.id

    # 获取历史消息用于对话上下文
    history_messages = await chat_service.get_session_messages(session_id, limit=10)

    async def generate():
        try:
            # 检索相关内容
            expanded_queries = []
            hypothetical_answer = None

            if request.use_mqe and request.use_hyde:
                # 同时使用MQE和HyDE
                chunks_mqe, expanded_queries = rag_service.retrieve_with_mqe(
                    query=request.message,
                    document_id=document_id_str,
                    space_id=space_id,
                    top_k=3,
                )
                chunks_hyde, hypothetical_answer = rag_service.retrieve_with_hyde(
                    query=request.message,
                    document_id=document_id_str,
                    space_id=space_id,
                    top_k=3,
                )
                # 合并结果
                seen_ids = set()
                context_chunks = []
                for chunk in chunks_mqe + chunks_hyde:
                    if chunk["id"] not in seen_ids:
                        seen_ids.add(chunk["id"])
                        context_chunks.append(chunk)
                context_chunks = context_chunks[:5]
            elif request.use_mqe:
                context_chunks, expanded_queries = rag_service.retrieve_with_mqe(
                    query=request.message,
                    document_id=document_id_str,
                    space_id=space_id,
                )
            elif request.use_hyde:
                context_chunks, hypothetical_answer = rag_service.retrieve_with_hyde(
                    query=request.message,
                    document_id=document_id_str,
                    space_id=space_id,
                )
            else:
                context_chunks = rag_service.retrieve(
                    query=request.message,
                    document_id=document_id_str,
                    space_id=space_id,
                )

            # 构建对话历史（从数据库获取）
            conversation_history = [
                {"role": msg.role, "content": msg.content}
                for msg in history_messages
            ]

            # 发送元数据
            metadata = {
                "session_id": str(session_id),
                "expanded_queries": expanded_queries,
                "hypothetical_answer": hypothetical_answer,
                "sources": [
                    {
                        "chunkId": chunk["id"],
                        "excerpt": chunk["content"][:200],
                        "relevanceScore": max(0, 1 - chunk.get("distance", 1)),
                    }
                    for chunk in context_chunks
                ],
            }
            yield f"data: {json.dumps({'type': 'metadata', 'data': metadata})}\n\n"

            # 流式生成回答
            full_response = ""
            async for token in rag_service.generate_answer(
                query=request.message,
                context_chunks=context_chunks,
                conversation_history=conversation_history,
            ):
                full_response += token
                yield f"data: {json.dumps({'type': 'token', 'data': token})}\n\n"

            # 保存消息到数据库
            sources = rag_service.format_sources(context_chunks)
            
            await chat_service.add_message(
                session_id=session_id,
                role="user",
                content=request.message,
            )
            assistant_msg = await chat_service.add_message(
                session_id=session_id,
                role="assistant",
                content=full_response,
                sources=sources,
            )

            # 发送完成信号
            yield f"data: {json.dumps({'type': 'done', 'data': {'message_id': assistant_msg.id, 'session_id': session_id}})}\n\n"

        except Exception as e:
            logger.error(f"聊天处理失败: {e}")
            yield f"data: {json.dumps({'type': 'error', 'data': str(e)})}\n\n"

    return StreamingResponse(
        generate(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
        },
    )


@router.get("/history")
async def get_chat_history(session_id: str, limit: int = 20):
    """获取对话历史"""
    messages = await chat_service.get_session_messages(session_id, limit=limit)

    result = []
    for msg in messages:
        sources = None
        if msg.sources:
            try:
                sources = json.loads(msg.sources)
            except:
                pass

        result.append({
            "id": msg.id,
            "role": msg.role,
            "content": msg.content,
            "sources": sources,
            "timestamp": msg.created_at.isoformat(),
        })

    return result
