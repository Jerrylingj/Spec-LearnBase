"""文档处理服务"""
import shutil
from datetime import datetime
from pathlib import Path
from typing import Optional
from uuid import UUID, uuid4

from loguru import logger
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..config import settings
from ..models.document import Document, DocumentChunk, DocumentStatus
from ..models.db_models import DocumentORM
from ..models.database import get_db_session
from ..utils.chunking import chunk_document, TextChunk
from .vector_store import vector_store


# 默认知识空间ID
DEFAULT_SPACE_ID = "00000000-0000-0000-0000-000000000001"


class DocumentService:
    """文档服务 - 使用SQLite持久化"""

    def __init__(self):
        # 内存缓存（可选，用于快速访问）
        self._cache: dict[str, Document] = {}

    def _orm_to_pydantic(self, orm: DocumentORM) -> Document:
        """将ORM对象转换为Pydantic模型"""
        return Document(
            id=UUID(orm.id),
            space_id=orm.space_id,
            filename=orm.filename,
            file_path=orm.file_path,
            file_size=orm.file_size,
            upload_time=orm.upload_time,
            status=DocumentStatus(orm.status),
            markdown_content=orm.markdown_content,
            chunk_count=orm.chunk_count,
            error_message=orm.error_message,
            updated_at=orm.updated_at,
        )

    async def upload_document(
        self,
        filename: str,
        content: bytes,
        file_size: int,
        space_id: Optional[str] = None,
    ) -> Document:
        """上传文档"""
        # 使用默认空间如果未指定
        if not space_id:
            space_id = DEFAULT_SPACE_ID

        doc_id = str(uuid4())

        # 保存文件到磁盘
        doc_dir = settings.documents_dir / doc_id
        doc_dir.mkdir(parents=True, exist_ok=True)

        file_path = doc_dir / filename
        with open(file_path, "wb") as f:
            f.write(content)

        # 保存到数据库
        async with get_db_session() as session:
            doc_orm = DocumentORM(
                id=doc_id,
                space_id=space_id,
                filename=filename,
                file_path=str(file_path),
                file_size=file_size,
                status=DocumentStatus.PENDING.value,
            )
            session.add(doc_orm)
            await session.flush()

            document = self._orm_to_pydantic(doc_orm)

        logger.info(f"文档上传成功: {document.id} - {filename}")
        return document

    async def process_document(self, document_id: UUID) -> Document:
        """处理文档：转换、分块、向量化"""
        document = await self.get_document(document_id)
        if not document:
            raise ValueError(f"文档不存在: {document_id}")

        try:
            # 更新状态为处理中
            await self._update_document(document_id, status=DocumentStatus.PROCESSING.value)

            # 1. PDF转Markdown
            markdown_content = await self._convert_to_markdown(document.file_path)

            # 保存Markdown内容到文件
            doc_dir = settings.documents_dir / str(document.id)
            md_path = doc_dir / "content.md"
            with open(md_path, "w", encoding="utf-8") as f:
                f.write(markdown_content)

            # 2. 智能分块
            chunks = chunk_document(markdown_content)

            # 3. 向量化并存储（包含space_id）
            await self._store_chunks(document.id, document.space_id, chunks)

            # 更新状态为就绪
            await self._update_document(
                document_id,
                status=DocumentStatus.READY.value,
                markdown_content=markdown_content,
                chunk_count=len(chunks),
            )

            logger.info(f"文档处理完成: {document.id}, {len(chunks)} 个分块")
            return await self.get_document(document_id)

        except Exception as e:
            logger.error(f"文档处理失败: {document_id} - {e}")
            await self._update_document(
                document_id,
                status=DocumentStatus.ERROR.value,
                error_message=str(e),
            )
            raise

    async def _update_document(self, document_id: UUID, **kwargs):
        """更新文档字段"""
        async with get_db_session() as session:
            result = await session.execute(
                select(DocumentORM).where(DocumentORM.id == str(document_id))
            )
            doc_orm = result.scalar_one_or_none()
            if doc_orm:
                for key, value in kwargs.items():
                    setattr(doc_orm, key, value)
                doc_orm.updated_at = datetime.utcnow()

    async def _convert_to_markdown(self, file_path: str) -> str:
        """将PDF转换为Markdown"""
        try:
            from markitdown import MarkItDown

            md = MarkItDown()
            result = md.convert(file_path)
            return result.text_content
        except ImportError:
            logger.warning("MarkItDown未安装，使用简单文本提取")
            # 简单的后备方案
            return f"[PDF内容提取需要MarkItDown库]\n文件: {file_path}"
        except Exception as e:
            logger.error(f"PDF转换失败: {e}")
            raise

    async def _store_chunks(self, document_id: UUID, space_id: Optional[str], chunks: list[TextChunk]):
        """存储文档块到向量数据库"""
        if not chunks:
            return

        # 准备数据（包含space_id用于后续过滤）
        texts = [chunk.content for chunk in chunks]
        metadatas = [
            {
                "document_id": str(document_id),
                "space_id": space_id or DEFAULT_SPACE_ID,
                "chunk_index": chunk.metadata.chunk_index,
                "section_title": chunk.metadata.section_title or "",
                "start_char": chunk.metadata.start_char,
                "end_char": chunk.metadata.end_char,
            }
            for chunk in chunks
        ]
        ids = [f"{document_id}_{chunk.metadata.chunk_index}" for chunk in chunks]

        # 存储到向量数据库
        vector_store.add_documents(texts, metadatas, ids)

    async def get_document(self, document_id: UUID) -> Optional[Document]:
        """获取文档"""
        async with get_db_session() as session:
            result = await session.execute(
                select(DocumentORM).where(DocumentORM.id == str(document_id))
            )
            doc_orm = result.scalar_one_or_none()
            if doc_orm:
                return self._orm_to_pydantic(doc_orm)
            return None

    async def get_all_documents(self, space_id: Optional[str] = None) -> list[Document]:
        """获取所有文档，可按知识空间过滤"""
        async with get_db_session() as session:
            query = select(DocumentORM)
            if space_id:
                query = query.where(DocumentORM.space_id == space_id)
            query = query.order_by(DocumentORM.upload_time.desc())
            
            result = await session.execute(query)
            docs = result.scalars().all()
            return [self._orm_to_pydantic(doc) for doc in docs]

    async def get_document_status(self, document_id: UUID) -> Optional[dict]:
        """获取文档处理状态"""
        document = await self.get_document(document_id)
        if not document:
            return None

        progress = 0
        message = ""

        if document.status == DocumentStatus.PENDING:
            progress = 0
            message = "等待处理"
        elif document.status == DocumentStatus.PROCESSING:
            progress = 50
            message = "正在处理"
        elif document.status == DocumentStatus.READY:
            progress = 100
            message = "处理完成"
        elif document.status == DocumentStatus.ERROR:
            progress = 0
            message = document.error_message or "处理失败"

        return {
            "status": document.status,
            "progress": progress,
            "message": message,
        }

    async def delete_document(self, document_id: UUID) -> bool:
        """删除文档"""
        document = await self.get_document(document_id)
        if not document:
            return False

        # 删除向量数据
        vector_store.delete_by_document(str(document_id))

        # 删除数据库记录
        async with get_db_session() as session:
            result = await session.execute(
                select(DocumentORM).where(DocumentORM.id == str(document_id))
            )
            doc_orm = result.scalar_one_or_none()
            if doc_orm:
                await session.delete(doc_orm)

        # 删除文件
        doc_dir = settings.documents_dir / str(document_id)
        if doc_dir.exists():
            shutil.rmtree(doc_dir)

        logger.info(f"文档删除成功: {document_id}")
        return True

    async def move_document(self, document_id: UUID, target_space_id: str) -> Optional[Document]:
        """移动文档到其他知识空间"""
        async with get_db_session() as session:
            result = await session.execute(
                select(DocumentORM).where(DocumentORM.id == str(document_id))
            )
            doc_orm = result.scalar_one_or_none()
            if not doc_orm:
                return None

            old_space_id = doc_orm.space_id
            doc_orm.space_id = target_space_id
            doc_orm.updated_at = datetime.utcnow()

            # 更新向量存储中的space_id
            vector_store.update_space_id(str(document_id), target_space_id)

            logger.info(f"文档移动成功: {document_id} 从 {old_space_id} 到 {target_space_id}")
            return self._orm_to_pydantic(doc_orm)


# 全局实例
document_service = DocumentService()
