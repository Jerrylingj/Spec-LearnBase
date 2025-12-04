# Implementation Plan: 学习报告功能

**Branch**: `003-learning-report` | **Date**: 2024-12-04 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/003-learning-report/spec.md`

## Summary

实现以知识空间为维度的学习报告功能。用户可手动触发报告生成，系统异步分析该空间下的聊天记录，生成包含学习进度总结、主题分布、知识盲点识别、学习建议的 Markdown 格式报告。采用渐进式摘要（Progressive Summarization）方案支持增量分析，避免重复处理全量历史数据。

## Technical Context

**Language/Version**: Python 3.10+ (后端), TypeScript 5.6 (前端)  
**Primary Dependencies**: FastAPI, SQLAlchemy, OpenAI SDK, React 18, MobX, TailwindCSS  
**Storage**: SQLite (结构化数据), 本地文件 (向量索引)  
**Testing**: pytest (后端), vitest (前端)  
**Target Platform**: 本地 Web 应用 (localhost)  
**Project Type**: Web 应用 (前后端分离)  
**Performance Goals**: 基础统计 <1s, 首次全量分析 <60s (100条消息), 增量分析 <30s  
**Constraints**: 进度摘要 <2000 tokens, 单用户场景, 本地优先  
**Scale/Scope**: 单用户, <20 知识空间, <500 文档, <10000 消息

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 原则 | 状态 | 说明 |
|------|------|------|
| I. 前后端分离架构 | ✅ PASS | 报告 API 通过 RESTful 接口提供，前端独立展示 |
| II. 本地优先存储 | ✅ PASS | 报告数据存储在 SQLite，无外部依赖 |
| III. 模块化设计 | ✅ PASS | 新增 report_service 模块，与现有模块解耦 |
| IV. 状态管理规范 | ✅ PASS | 前端使用 MobX Store 管理报告状态 |
| V. 简洁优先 | ⚠️ REVIEW | 任务队列引入新依赖，需评估是否必要 |

**简洁优先评估**：

- 规格要求使用 Celery/RQ 任务队列
- 但当前单用户场景，可先使用 Python asyncio 后台任务
- **决策**：Phase 1 使用 asyncio.create_task，后续如需扩展再引入 Celery

## Project Structure

### Documentation (this feature)

```text
specs/003-learning-report/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/           # Phase 1 output (OpenAPI)
│   └── openapi.yaml
└── tasks.md             # Phase 2 output (/speckit.tasks)
```

### Source Code (repository root)

```text
backend/
├── src/
│   ├── api/
│   │   └── reports.py           # 新增：报告 API 路由
│   ├── models/
│   │   └── report.py            # 新增：ReportTask, LearningReport, ProgressSummary ORM
│   ├── services/
│   │   └── report_service.py    # 新增：报告生成服务
│   └── utils/
│       └── report_generator.py  # 新增：AI 报告生成器
└── tests/
    └── test_report_service.py   # 新增：报告服务测试

frontend/
├── src/
│   ├── components/
│   │   └── report/              # 新增：报告相关组件
│   │       ├── ReportViewer.tsx     # Markdown 渲染 + 目录导航
│   │       ├── ReportStats.tsx      # 轻量统计卡片
│   │       └── ReportStatus.tsx     # 状态指示器
│   ├── pages/
│   │   └── ReportPage.tsx       # 修改：完善报告页面
│   ├── stores/
│   │   └── ReportStore.ts       # 新增：报告状态管理
│   └── services/
│       └── api.ts               # 修改：添加报告 API
└── tests/
```

**Structure Decision**: 采用现有的前后端分离结构，新增报告模块。后端新增 `report_service.py` 处理报告生成逻辑，前端新增 `ReportStore.ts` 管理报告状态。

## Complexity Tracking

| 决策 | 理由 | 被拒绝的替代方案 |
|------|------|------------------|
| 使用 asyncio 替代 Celery | 单用户场景，简化部署，符合简洁优先原则 | Celery 需要 Redis，增加运维复杂度 |
| 报告存储在 SQLite | 与现有数据库一致，无需新增存储组件 | 文件存储需要额外的文件管理逻辑 |

## Constitution Check (Post-Design)

*Re-check after Phase 1 design completion.*

| 原则 | 状态 | 说明 |
|------|------|------|
| I. 前后端分离架构 | ✅ PASS | API 设计完成，前后端通过 RESTful 接口通信 |
| II. 本地优先存储 | ✅ PASS | 新增 3 张 SQLite 表，无外部依赖 |
| III. 模块化设计 | ✅ PASS | report_service 独立模块，清晰的接口边界 |
| IV. 状态管理规范 | ✅ PASS | ReportStore 使用 MobX，遵循响应式模式 |
| V. 简洁优先 | ✅ PASS | 使用 asyncio 替代 Celery，减少依赖 |

**所有 Constitution 检查通过，可进入实现阶段。**

## Generated Artifacts

| 文件 | 描述 |
|------|------|
| [research.md](./research.md) | 技术研究和决策记录 |
| [data-model.md](./data-model.md) | 数据模型定义 |
| [contracts/openapi.yaml](./contracts/openapi.yaml) | API 契约 |
| [quickstart.md](./quickstart.md) | 快速开始指南 |

## Next Steps

运行 `/speckit.tasks` 生成具体的实现任务列表。
