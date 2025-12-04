"""学习报告 API 路由"""
from fastapi import APIRouter, HTTPException, status

from ..models.report import (
    LearningReportResponse,
    ReportStatsResponse,
    ReportTaskResponse,
)
from ..services.report_service import report_service

router = APIRouter()


@router.get("/{space_id}/report/stats", response_model=ReportStatsResponse)
async def get_report_stats(space_id: str):
    """获取轻量统计（即时计算）"""
    try:
        stats = await report_service.get_stats(space_id)
        return stats
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(e),
        )


@router.post(
    "/{space_id}/report/generate",
    response_model=ReportTaskResponse,
    status_code=status.HTTP_202_ACCEPTED,
)
async def generate_report(space_id: str):
    """触发报告生成"""
    try:
        # 检查消息数量是否足够
        stats = await report_service.get_stats(space_id)
        if stats.message_count < 5:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail={
                    "code": "INSUFFICIENT_DATA",
                    "message": f"学习记录不足（当前 {stats.message_count} 条），至少需要 5 条消息才能生成有意义的报告",
                },
            )

        task = await report_service.start_generation(space_id)
        return task
    except HTTPException:
        raise
    except ValueError as e:
        error_msg = str(e)
        if "正在生成中" in error_msg:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail={"code": "TASK_IN_PROGRESS", "message": error_msg},
            )
        elif "暂无学习记录" in error_msg:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail={"code": "NO_MESSAGES", "message": error_msg},
            )
        else:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail={"code": "BAD_REQUEST", "message": error_msg},
            )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(e),
        )


@router.get("/{space_id}/report/task", response_model=ReportTaskResponse)
async def get_report_task(space_id: str):
    """获取当前任务状态"""
    task = await report_service.get_task_status(space_id)
    if not task:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "NOT_FOUND", "message": "无任务记录"},
        )
    return task


@router.get("/{space_id}/report", response_model=LearningReportResponse)
async def get_report(space_id: str):
    """获取学习报告"""
    report = await report_service.get_report(space_id)
    if not report:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "NOT_FOUND", "message": "报告不存在"},
        )
    return report
