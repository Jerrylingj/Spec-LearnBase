"""数据库连接和会话管理"""
from contextlib import asynccontextmanager
from pathlib import Path
from typing import AsyncGenerator

from sqlalchemy import event, text
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.orm import DeclarativeBase

from ..config import settings


class Base(DeclarativeBase):
    """SQLAlchemy ORM基类"""
    pass


# 数据库文件路径
DATABASE_PATH = settings.data_dir / "app.db"
DATABASE_URL = f"sqlite+aiosqlite:///{DATABASE_PATH}"

# 创建异步引擎
engine = create_async_engine(
    DATABASE_URL,
    echo=settings.debug,  # 开发模式下打印SQL
    future=True,
)

# 创建异步会话工厂
async_session_factory = async_sessionmaker(
    engine,
    class_=AsyncSession,
    expire_on_commit=False,
)


async def init_db():
    """初始化数据库，创建所有表"""
    # 确保数据目录存在
    DATABASE_PATH.parent.mkdir(parents=True, exist_ok=True)
    
    async with engine.begin() as conn:
        # 启用外键约束（SQLite默认关闭）
        await conn.execute(text("PRAGMA foreign_keys=ON"))
        # 创建所有表
        await conn.run_sync(Base.metadata.create_all)


async def close_db():
    """关闭数据库连接"""
    await engine.dispose()


@asynccontextmanager
async def get_db_session() -> AsyncGenerator[AsyncSession, None]:
    """获取数据库会话的上下文管理器"""
    async with async_session_factory() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise


async def get_db() -> AsyncGenerator[AsyncSession, None]:
    """FastAPI依赖注入用的数据库会话"""
    async with async_session_factory() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise
