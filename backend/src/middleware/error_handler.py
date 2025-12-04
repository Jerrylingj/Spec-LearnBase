"""错误处理中间件"""
from fastapi import Request, HTTPException
from fastapi.responses import JSONResponse
from loguru import logger


async def error_handler(request: Request, call_next):
    """全局错误处理中间件"""
    try:
        response = await call_next(request)
        return response
    except HTTPException as e:
        logger.warning(f"HTTP异常: {e.status_code} - {e.detail}")
        return JSONResponse(
            status_code=e.status_code,
            content={
                "success": False,
                "code": f"HTTP_{e.status_code}",
                "message": e.detail,
            },
        )
    except Exception as e:
        logger.exception(f"未处理的异常: {str(e)}")
        return JSONResponse(
            status_code=500,
            content={
                "success": False,
                "code": "INTERNAL_ERROR",
                "message": "服务器内部错误",
                "details": {"error": str(e)} if True else None,  # debug模式下显示详情
            },
        )


class AppException(Exception):
    """应用自定义异常"""

    def __init__(
        self,
        code: str,
        message: str,
        status_code: int = 400,
        details: dict | None = None,
    ):
        self.code = code
        self.message = message
        self.status_code = status_code
        self.details = details
        super().__init__(message)


# 常用异常
class DocumentNotFoundError(AppException):
    def __init__(self, document_id: str):
        super().__init__(
            code="DOCUMENT_NOT_FOUND",
            message=f"文档不存在: {document_id}",
            status_code=404,
        )


class DocumentProcessingError(AppException):
    def __init__(self, message: str):
        super().__init__(
            code="DOCUMENT_PROCESSING_ERROR",
            message=message,
            status_code=500,
        )


class FileTooLargeError(AppException):
    def __init__(self, max_size: int):
        super().__init__(
            code="FILE_TOO_LARGE",
            message=f"文件大小超过限制: {max_size / 1024 / 1024:.1f}MB",
            status_code=400,
        )


class InvalidFileTypeError(AppException):
    def __init__(self, file_type: str):
        super().__init__(
            code="INVALID_FILE_TYPE",
            message=f"不支持的文件类型: {file_type}",
            status_code=400,
        )
