"""PDF智能学习助手 - FastAPI后端入口"""
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from loguru import logger

from .config import settings
from .api import api_router
from .utils.logger import setup_logger
from .models.database import init_db, close_db
from .utils.migration import run_migrations


@asynccontextmanager
async def lifespan(app: FastAPI):
    """应用生命周期管理"""
    # 启动时
    setup_logger()
    logger.info("正在启动应用...")

    # 确保数据目录存在
    settings.data_dir.mkdir(parents=True, exist_ok=True)
    settings.documents_dir.mkdir(parents=True, exist_ok=True)
    settings.indexes_dir.mkdir(parents=True, exist_ok=True)
    settings.user_data_dir.mkdir(parents=True, exist_ok=True)

    # 初始化数据库
    logger.info("初始化数据库...")
    await init_db()

    # 运行数据迁移
    logger.info("检查数据迁移...")
    await run_migrations()

    logger.info("应用启动完成")
    yield

    # 关闭时
    logger.info("正在关闭应用...")
    await close_db()
    logger.info("应用已关闭")


app = FastAPI(
    title=settings.app_name,
    description="基于PDF文档的智能学习助手API",
    version="0.1.0",
    lifespan=lifespan,
)

# 配置CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 注册API路由
app.include_router(api_router, prefix="/api")


@app.get("/health")
async def health_check():
    """健康检查端点"""
    return {"status": "healthy", "app": settings.app_name}


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        "src.main:app",
        host=settings.host,
        port=settings.port,
        reload=settings.debug,
    )
