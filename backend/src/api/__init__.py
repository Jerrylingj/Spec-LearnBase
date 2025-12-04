"""API路由模块"""
from fastapi import APIRouter

from .documents import router as documents_router
from .chat import router as chat_router
from .spaces import router as spaces_router
from .sessions import router as sessions_router
from .reports import router as reports_router

api_router = APIRouter()

# 注册路由
api_router.include_router(spaces_router, prefix="/spaces", tags=["spaces"])
api_router.include_router(documents_router, prefix="/documents", tags=["documents"])
api_router.include_router(chat_router, prefix="/chat", tags=["chat"])
api_router.include_router(sessions_router, prefix="/sessions", tags=["sessions"])
# 报告路由挂载在 /spaces 下，因为报告是知识空间的子资源
api_router.include_router(reports_router, prefix="/spaces", tags=["reports"])

# 后续添加
# from .memory import router as memory_router
# from .learning import router as learning_router
# api_router.include_router(memory_router, prefix="/memory", tags=["memory"])
# api_router.include_router(learning_router, prefix="/learning", tags=["learning"])
