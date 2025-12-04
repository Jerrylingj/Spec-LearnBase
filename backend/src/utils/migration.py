"""数据迁移工具 - 从JSON存储迁移到SQLite"""
import json
from datetime import datetime
from pathlib import Path
from typing import Optional
from uuid import uuid4

from loguru import logger
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..config import settings
from ..models.database import get_db_session
from ..models.db_models import DocumentORM, SchemaVersion
from ..models.space import KnowledgeSpaceORM


# 当前数据库版本
CURRENT_SCHEMA_VERSION = 1

# 默认知识空间ID（固定，便于迁移）
DEFAULT_SPACE_ID = "00000000-0000-0000-0000-000000000001"
DEFAULT_SPACE_NAME = "默认知识库"
DEFAULT_SPACE_ICON = "📚"


async def get_schema_version(session: AsyncSession) -> int:
    """获取当前数据库版本"""
    try:
        result = await session.execute(
            select(SchemaVersion).order_by(SchemaVersion.version.desc()).limit(1)
        )
        version_record = result.scalar_one_or_none()
        return version_record.version if version_record else 0
    except Exception:
        return 0


async def set_schema_version(session: AsyncSession, version: int):
    """设置数据库版本"""
    version_record = SchemaVersion(version=version)
    session.add(version_record)
    await session.flush()


async def ensure_default_space(session: AsyncSession) -> str:
    """确保默认知识空间存在，返回空间ID"""
    result = await session.execute(
        select(KnowledgeSpaceORM).where(KnowledgeSpaceORM.is_default == True)
    )
    default_space = result.scalar_one_or_none()
    
    if default_space:
        return default_space.id
    
    # 创建默认知识空间
    default_space = KnowledgeSpaceORM(
        id=DEFAULT_SPACE_ID,
        name=DEFAULT_SPACE_NAME,
        description="系统默认知识库，未分类的文档将存放在此处",
        icon=DEFAULT_SPACE_ICON,
        is_default=True,
    )
    session.add(default_space)
    await session.flush()
    logger.info(f"创建默认知识空间: {DEFAULT_SPACE_NAME}")
    return default_space.id


async def migrate_documents_from_json(session: AsyncSession, default_space_id: str) -> int:
    """从JSON文件迁移文档数据到SQLite"""
    documents_dir = settings.documents_dir
    if not documents_dir.exists():
        return 0
    
    migrated_count = 0
    
    for doc_dir in documents_dir.iterdir():
        if not doc_dir.is_dir():
            continue
        
        metadata_path = doc_dir / "metadata.json"
        if not metadata_path.exists():
            continue
        
        try:
            with open(metadata_path, "r", encoding="utf-8") as f:
                data = json.load(f)
            
            doc_id = data.get("id", str(uuid4()))
            
            # 检查是否已迁移
            existing = await session.execute(
                select(DocumentORM).where(DocumentORM.id == doc_id)
            )
            if existing.scalar_one_or_none():
                continue
            
            # 创建文档记录
            doc = DocumentORM(
                id=doc_id,
                space_id=default_space_id,
                filename=data.get("filename", "unknown"),
                file_path=data.get("file_path", ""),
                file_size=data.get("file_size", 0),
                status=data.get("status", "pending"),
                markdown_content=data.get("markdown_content"),
                chunk_count=data.get("chunk_count", 0),
                error_message=data.get("error_message"),
            )
            
            # 处理时间字段
            upload_time = data.get("upload_time")
            if upload_time:
                if isinstance(upload_time, str):
                    doc.upload_time = datetime.fromisoformat(upload_time.replace("Z", "+00:00"))
                else:
                    doc.upload_time = datetime.utcnow()
            
            session.add(doc)
            migrated_count += 1
            logger.info(f"迁移文档: {doc.filename} (ID: {doc.id})")
            
        except Exception as e:
            logger.error(f"迁移文档失败 {doc_dir}: {e}")
            continue
    
    return migrated_count


async def migrate_vector_store_metadata(default_space_id: str):
    """更新向量存储的metadata，添加space_id"""
    vector_store_path = settings.indexes_dir / "vector_store.json"
    if not vector_store_path.exists():
        return
    
    try:
        with open(vector_store_path, "r", encoding="utf-8") as f:
            data = json.load(f)
        
        documents = data.get("documents", {})
        updated = False
        
        for doc_id, doc_data in documents.items():
            metadata = doc_data.get("metadata", {})
            if "space_id" not in metadata:
                metadata["space_id"] = default_space_id
                doc_data["metadata"] = metadata
                updated = True
        
        if updated:
            with open(vector_store_path, "w", encoding="utf-8") as f:
                json.dump(data, f, ensure_ascii=False)
            logger.info("更新向量存储metadata，添加space_id")
    
    except Exception as e:
        logger.error(f"更新向量存储metadata失败: {e}")


async def run_migrations():
    """运行所有待执行的迁移"""
    async with get_db_session() as session:
        current_version = await get_schema_version(session)
        logger.info(f"当前数据库版本: {current_version}")
        
        if current_version >= CURRENT_SCHEMA_VERSION:
            logger.info("数据库已是最新版本，无需迁移")
            return
        
        # 迁移到版本1：从JSON迁移到SQLite
        if current_version < 1:
            logger.info("开始迁移到版本1...")
            
            # 确保默认知识空间存在
            default_space_id = await ensure_default_space(session)
            
            # 迁移文档数据
            migrated_count = await migrate_documents_from_json(session, default_space_id)
            logger.info(f"迁移完成，共迁移 {migrated_count} 个文档")
            
            # 更新向量存储metadata
            await migrate_vector_store_metadata(default_space_id)
            
            # 更新版本号
            await set_schema_version(session, 1)
            logger.info("迁移到版本1完成")
        
        await session.commit()
        logger.info(f"所有迁移完成，当前版本: {CURRENT_SCHEMA_VERSION}")
