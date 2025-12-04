"""聊天会话服务"""
import json
from datetime import datetime
from typing import Optional
from uuid import uuid4

from loguru import logger
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from ..models.database import get_db_session
from ..models.db_models import ChatSessionORM, ChatMessageORM
from ..models.chat import Source


class ChatService:
    """聊天会话服务"""

    async def create_session(
        self,
        space_id: Optional[str] = None,
        document_id: Optional[str] = None,
        title: Optional[str] = None,
    ) -> ChatSessionORM:
        """创建聊天会话"""
        session_id = str(uuid4())
        now = datetime.utcnow()

        async with get_db_session() as db:
            session = ChatSessionORM(
                id=session_id,
                space_id=space_id,
                document_id=document_id,
                title=title or "新会话",
                created_at=now,
                updated_at=now,
            )
            db.add(session)
            await db.commit()  # 立即提交确保持久化
            
            # 重新查询以获取完整的 detached 对象
            await db.refresh(session)

            logger.info(f"创建聊天会话: {session_id}")
            return session

    async def get_sessions(
        self,
        space_id: Optional[str] = None,
        limit: int = 50,
    ) -> list[ChatSessionORM]:
        """获取会话列表"""
        async with get_db_session() as db:
            query = select(ChatSessionORM).order_by(ChatSessionORM.updated_at.desc())

            if space_id:
                query = query.where(ChatSessionORM.space_id == space_id)

            query = query.limit(limit)

            result = await db.execute(query)
            return list(result.scalars().all())

    async def get_sessions_with_message_count(
        self,
        space_id: Optional[str] = None,
        limit: int = 50,
    ) -> list[dict]:
        """获取会话列表（含消息数量）"""
        async with get_db_session() as db:
            # 使用子查询获取消息数量
            message_count_subquery = (
                select(
                    ChatMessageORM.session_id,
                    func.count(ChatMessageORM.id).label("message_count")
                )
                .group_by(ChatMessageORM.session_id)
                .subquery()
            )

            query = (
                select(
                    ChatSessionORM.id,
                    ChatSessionORM.space_id,
                    ChatSessionORM.document_id,
                    ChatSessionORM.title,
                    ChatSessionORM.created_at,
                    ChatSessionORM.updated_at,
                    func.coalesce(message_count_subquery.c.message_count, 0).label("message_count")
                )
                .outerjoin(
                    message_count_subquery,
                    ChatSessionORM.id == message_count_subquery.c.session_id
                )
                .order_by(ChatSessionORM.updated_at.desc())
            )

            if space_id:
                query = query.where(ChatSessionORM.space_id == space_id)

            query = query.limit(limit)

            result = await db.execute(query)
            rows = result.all()
            
            return [
                {
                    "id": row.id,
                    "space_id": row.space_id,
                    "document_id": row.document_id,
                    "title": row.title,
                    "created_at": row.created_at,
                    "updated_at": row.updated_at,
                    "message_count": row.message_count,
                }
                for row in rows
            ]

    async def get_session(self, session_id: str) -> Optional[ChatSessionORM]:
        """获取会话详情（含消息）"""
        async with get_db_session() as db:
            query = (
                select(ChatSessionORM)
                .options(selectinload(ChatSessionORM.messages))
                .where(ChatSessionORM.id == session_id)
            )

            result = await db.execute(query)
            return result.scalar_one_or_none()

    async def get_session_messages(
        self,
        session_id: str,
        limit: int = 100,
    ) -> list[ChatMessageORM]:
        """获取会话消息"""
        async with get_db_session() as db:
            query = (
                select(ChatMessageORM)
                .where(ChatMessageORM.session_id == session_id)
                .order_by(ChatMessageORM.created_at.asc())
                .limit(limit)
            )

            result = await db.execute(query)
            return list(result.scalars().all())

    async def add_message(
        self,
        session_id: str,
        role: str,
        content: str,
        sources: Optional[list[Source]] = None,
    ) -> ChatMessageORM:
        """添加消息到会话"""
        message_id = str(uuid4())
        now = datetime.utcnow()

        async with get_db_session() as db:
            # 序列化 sources
            sources_json = None
            if sources:
                sources_json = json.dumps([s.model_dump(by_alias=True) for s in sources])

            message = ChatMessageORM(
                id=message_id,
                session_id=session_id,
                role=role,
                content=content,
                sources=sources_json,
                created_at=now,
            )
            db.add(message)

            # 更新会话的 updated_at 和标题
            session_result = await db.execute(
                select(ChatSessionORM).where(ChatSessionORM.id == session_id)
            )
            session = session_result.scalar_one_or_none()

            if session:
                session.updated_at = now
                # 如果是第一条用户消息，更新标题
                if role == "user" and session.title == "新会话":
                    session.title = content[:30] + ("..." if len(content) > 30 else "")

            await db.commit()  # 立即提交确保持久化
            await db.refresh(message)

            logger.debug(f"添加消息到会话 {session_id}: {role}")
            return message

    async def delete_session(self, session_id: str) -> bool:
        """删除会话"""
        async with get_db_session() as db:
            result = await db.execute(
                select(ChatSessionORM).where(ChatSessionORM.id == session_id)
            )
            session = result.scalar_one_or_none()

            if not session:
                return False

            await db.delete(session)
            logger.info(f"删除聊天会话: {session_id}")
            return True

    async def get_or_create_session(
        self,
        session_id: Optional[str] = None,
        space_id: Optional[str] = None,
        document_id: Optional[str] = None,
    ) -> ChatSessionORM:
        """获取或创建会话"""
        logger.debug(f"get_or_create_session: session_id={session_id}, space_id={space_id}, document_id={document_id}")
        
        if session_id:
            session = await self.get_session(session_id)
            if session:
                logger.debug(f"找到已存在的会话: {session.id}")
                return session
            else:
                logger.warning(f"未找到会话: {session_id}，将创建新会话")

        # 创建新会话
        new_session = await self.create_session(
            space_id=space_id,
            document_id=document_id,
        )
        logger.debug(f"创建新会话: {new_session.id}")
        return new_session


# 全局实例
chat_service = ChatService()
