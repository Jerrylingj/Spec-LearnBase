"""学习报告服务"""
import asyncio
import json
from datetime import datetime
from typing import Optional
from uuid import uuid4

from loguru import logger
from sqlalchemy import func, select

from ..models import (
    ChatMessageORM,
    ChatSessionORM,
    LearningReportORM,
    ProgressSummaryORM,
    ReportTaskORM,
    get_db_session,
)
from ..models.report import (
    LearningReportResponse,
    ReportStatsResponse,
    ReportTaskResponse,
)
from ..utils.report_generator import ReportGenerator


class ReportService:
    """学习报告服务"""

    def __init__(self):
        self._generator = ReportGenerator()
        self._running_tasks: dict[str, asyncio.Task] = {}

    async def get_stats(self, space_id: str) -> ReportStatsResponse:
        """获取知识空间的轻量统计（即时计算）"""
        async with get_db_session() as db:
            # 查询会话数
            session_count_result = await db.execute(
                select(func.count(ChatSessionORM.id)).where(
                    ChatSessionORM.space_id == space_id
                )
            )
            session_count = session_count_result.scalar() or 0

            # 查询消息数
            message_count_result = await db.execute(
                select(func.count(ChatMessageORM.id))
                .join(ChatSessionORM, ChatMessageORM.session_id == ChatSessionORM.id)
                .where(ChatSessionORM.space_id == space_id)
            )
            message_count = message_count_result.scalar() or 0

            # 查询最后活跃时间
            last_activity_result = await db.execute(
                select(func.max(ChatMessageORM.created_at))
                .join(ChatSessionORM, ChatMessageORM.session_id == ChatSessionORM.id)
                .where(ChatSessionORM.space_id == space_id)
            )
            last_activity = last_activity_result.scalar()

            return ReportStatsResponse(
                space_id=space_id,
                session_count=session_count,
                message_count=message_count,
                last_activity=last_activity,
            )

    async def start_generation(self, space_id: str) -> ReportTaskResponse:
        """
        启动报告生成任务
        
        Returns:
            ReportTaskResponse: 任务信息
            
        Raises:
            ValueError: 如果已有任务正在执行或没有聊天记录
        """
        async with get_db_session() as db:
            # 检查是否有正在执行的任务（并发锁）
            existing_task = await db.execute(
                select(ReportTaskORM)
                .where(ReportTaskORM.space_id == space_id)
                .where(ReportTaskORM.status.in_(["pending", "processing"]))
            )
            if existing_task.scalar_one_or_none():
                raise ValueError("该知识空间已有报告正在生成中")

            # 检查是否有聊天记录
            stats = await self.get_stats(space_id)
            if stats.message_count == 0:
                raise ValueError("暂无学习记录，请先开始学习")

            # 创建新任务
            task = ReportTaskORM(
                id=str(uuid4()),
                space_id=space_id,
                status="pending",
                created_at=datetime.utcnow(),
            )
            db.add(task)
            await db.commit()
            await db.refresh(task)

            task_id = task.id
            logger.info(f"创建报告生成任务: {task_id} for space {space_id}")

        # 启动后台任务
        asyncio_task = asyncio.create_task(self._generate_report_task(task_id, space_id))
        self._running_tasks[task_id] = asyncio_task

        return ReportTaskResponse(
            id=task_id,
            space_id=space_id,
            status="pending",
            error_message=None,
            created_at=task.created_at,
            completed_at=None,
        )

    async def get_task_status(self, space_id: str) -> Optional[ReportTaskResponse]:
        """获取最新的任务状态"""
        async with get_db_session() as db:
            result = await db.execute(
                select(ReportTaskORM)
                .where(ReportTaskORM.space_id == space_id)
                .order_by(ReportTaskORM.created_at.desc())
                .limit(1)
            )
            task = result.scalar_one_or_none()

            if not task:
                return None

            return ReportTaskResponse(
                id=task.id,
                space_id=task.space_id,
                status=task.status,
                error_message=task.error_message,
                created_at=task.created_at,
                completed_at=task.completed_at,
            )

    async def get_report(self, space_id: str) -> Optional[LearningReportResponse]:
        """获取学习报告"""
        async with get_db_session() as db:
            result = await db.execute(
                select(LearningReportORM).where(LearningReportORM.space_id == space_id)
            )
            report = result.scalar_one_or_none()

            if not report:
                return None

            return LearningReportResponse(
                id=report.id,
                space_id=report.space_id,
                content=report.content,
                message_count=report.message_count,
                updated_at=report.updated_at,
            )

    async def _generate_report_task(self, task_id: str, space_id: str) -> None:
        """后台报告生成任务（支持增量分析）"""
        try:
            # 更新状态为 processing
            async with get_db_session() as db:
                result = await db.execute(
                    select(ReportTaskORM).where(ReportTaskORM.id == task_id)
                )
                task = result.scalar_one()
                task.status = "processing"
                await db.commit()

            logger.info(f"开始生成报告: task={task_id}, space={space_id}")

            # 检查是否有进度摘要（增量分析）
            progress_summary = await self.get_progress_summary(space_id)
            
            if progress_summary and progress_summary.get("last_message_id"):
                # 增量分析：获取新增消息
                messages = await self.get_new_messages(
                    space_id, progress_summary["last_message_id"]
                )
                previous_summary = progress_summary.get("summary")
                logger.info(f"增量分析: 新增 {len(messages)} 条消息")
            else:
                # 全量分析
                messages = await self._get_all_messages(space_id)
                previous_summary = None
                logger.info(f"全量分析: 共 {len(messages)} 条消息")
            
            if not messages:
                # 无新增消息，直接返回
                async with get_db_session() as db:
                    task_result = await db.execute(
                        select(ReportTaskORM).where(ReportTaskORM.id == task_id)
                    )
                    task = task_result.scalar_one()
                    task.status = "completed"
                    task.completed_at = datetime.utcnow()
                    await db.commit()
                logger.info(f"无新增消息，跳过生成: task={task_id}")
                return

            # 调用 AI 生成报告（5分钟超时）
            try:
                report_content = await asyncio.wait_for(
                    self._generator.generate(
                        space_id=space_id,
                        messages=messages,
                        progress_summary=previous_summary,
                    ),
                    timeout=300.0,  # 5 minutes
                )
            except asyncio.TimeoutError:
                raise RuntimeError("AI 分析超时，请稍后重试")

            # 生成进度摘要（用于下次增量分析）
            try:
                summary_data = await asyncio.wait_for(
                    self._generator.generate_summary(
                        messages=messages,
                        previous_summary=previous_summary,
                    ),
                    timeout=60.0,  # 1 minute
                )
            except asyncio.TimeoutError:
                logger.warning("生成进度摘要超时，跳过")
                summary_data = {"summary": "", "topics_covered": [], "knowledge_gaps": []}

            # 保存报告和进度摘要
            async with get_db_session() as db:
                # 查找或创建报告
                result = await db.execute(
                    select(LearningReportORM).where(LearningReportORM.space_id == space_id)
                )
                report = result.scalar_one_or_none()

                # 计算总消息数
                total_messages = len(messages)
                if progress_summary:
                    # 增量分析时，累加之前的消息数
                    existing_report = await db.execute(
                        select(LearningReportORM).where(LearningReportORM.space_id == space_id)
                    )
                    existing = existing_report.scalar_one_or_none()
                    if existing:
                        total_messages += existing.message_count

                if report:
                    report.content = report_content
                    report.message_count = total_messages
                    report.updated_at = datetime.utcnow()
                else:
                    report = LearningReportORM(
                        id=str(uuid4()),
                        space_id=space_id,
                        content=report_content,
                        message_count=total_messages,
                        updated_at=datetime.utcnow(),
                    )
                    db.add(report)

                # 更新任务状态为完成
                task_result = await db.execute(
                    select(ReportTaskORM).where(ReportTaskORM.id == task_id)
                )
                task = task_result.scalar_one()
                task.status = "completed"
                task.completed_at = datetime.utcnow()

                await db.commit()

            # 保存进度摘要（在事务外，避免嵌套）
            if messages and summary_data.get("summary"):
                last_message_id = messages[-1]["id"]
                await self.save_progress_summary(
                    space_id=space_id,
                    summary=summary_data["summary"],
                    last_message_id=last_message_id,
                    topics_covered=summary_data.get("topics_covered", []),
                    knowledge_gaps=summary_data.get("knowledge_gaps", []),
                )

            logger.info(f"报告生成完成: task={task_id}")

        except Exception as e:
            logger.error(f"报告生成失败: task={task_id}, error={e}")
            # 更新任务状态为失败
            async with get_db_session() as db:
                result = await db.execute(
                    select(ReportTaskORM).where(ReportTaskORM.id == task_id)
                )
                task = result.scalar_one_or_none()
                if task:
                    task.status = "failed"
                    task.error_message = str(e)
                    task.completed_at = datetime.utcnow()
                    await db.commit()

        finally:
            # 清理运行中的任务引用
            self._running_tasks.pop(task_id, None)

    async def _get_all_messages(self, space_id: str) -> list[dict]:
        """获取知识空间的所有聊天消息"""
        async with get_db_session() as db:
            result = await db.execute(
                select(ChatMessageORM)
                .join(ChatSessionORM, ChatMessageORM.session_id == ChatSessionORM.id)
                .where(ChatSessionORM.space_id == space_id)
                .order_by(ChatMessageORM.created_at.asc())
            )
            messages = result.scalars().all()

            return [
                {
                    "id": msg.id,
                    "role": msg.role,
                    "content": msg.content,
                    "created_at": msg.created_at.isoformat(),
                }
                for msg in messages
            ]

    # ==================== 增量分析相关方法（Phase 6 实现）====================

    async def get_progress_summary(self, space_id: str) -> Optional[dict]:
        """获取进度摘要"""
        async with get_db_session() as db:
            result = await db.execute(
                select(ProgressSummaryORM).where(ProgressSummaryORM.space_id == space_id)
            )
            summary = result.scalar_one_or_none()

            if not summary:
                return None

            return {
                "id": summary.id,
                "space_id": summary.space_id,
                "summary": summary.summary,
                "last_message_id": summary.last_message_id,
                "topics_covered": json.loads(summary.topics_covered),
                "knowledge_gaps": json.loads(summary.knowledge_gaps),
                "updated_at": summary.updated_at.isoformat(),
            }

    async def save_progress_summary(
        self,
        space_id: str,
        summary: str,
        last_message_id: str,
        topics_covered: list[str],
        knowledge_gaps: list[str],
    ) -> None:
        """保存进度摘要"""
        async with get_db_session() as db:
            result = await db.execute(
                select(ProgressSummaryORM).where(ProgressSummaryORM.space_id == space_id)
            )
            existing = result.scalar_one_or_none()

            if existing:
                existing.summary = summary
                existing.last_message_id = last_message_id
                existing.topics_covered = json.dumps(topics_covered)
                existing.knowledge_gaps = json.dumps(knowledge_gaps)
                existing.updated_at = datetime.utcnow()
            else:
                new_summary = ProgressSummaryORM(
                    id=str(uuid4()),
                    space_id=space_id,
                    summary=summary,
                    last_message_id=last_message_id,
                    topics_covered=json.dumps(topics_covered),
                    knowledge_gaps=json.dumps(knowledge_gaps),
                    updated_at=datetime.utcnow(),
                )
                db.add(new_summary)

            await db.commit()

    async def get_new_messages(self, space_id: str, after_message_id: str) -> list[dict]:
        """获取指定消息之后的新消息"""
        async with get_db_session() as db:
            # 先获取参考消息的创建时间
            ref_result = await db.execute(
                select(ChatMessageORM.created_at).where(ChatMessageORM.id == after_message_id)
            )
            ref_time = ref_result.scalar_one_or_none()

            if not ref_time:
                # 如果参考消息不存在，返回所有消息
                return await self._get_all_messages(space_id)

            # 查询之后的消息
            result = await db.execute(
                select(ChatMessageORM)
                .join(ChatSessionORM, ChatMessageORM.session_id == ChatSessionORM.id)
                .where(ChatSessionORM.space_id == space_id)
                .where(ChatMessageORM.created_at > ref_time)
                .order_by(ChatMessageORM.created_at.asc())
            )
            messages = result.scalars().all()

            return [
                {
                    "id": msg.id,
                    "role": msg.role,
                    "content": msg.content,
                    "created_at": msg.created_at.isoformat(),
                }
                for msg in messages
            ]


# 全局服务实例
report_service = ReportService()
