# Quickstart: 学习报告功能

**Feature**: 003-learning-report  
**Date**: 2024-12-04

## 概述

本功能为知识空间添加学习报告生成能力。用户可以手动触发报告生成，系统异步分析聊天记录，生成包含学习进度、主题分布、知识盲点、学习建议的 Markdown 报告。

## 快速开始

### 1. 后端启动

```bash
cd backend
pip install -r requirements.txt
python -m uvicorn src.main:app --reload
```

### 2. 前端启动

```bash
cd frontend
pnpm install
pnpm dev
```

### 3. 使用流程

1. 创建知识空间并上传文档
2. 在知识空间内进行问答学习
3. 点击"生成学习报告"按钮
4. 等待报告生成完成
5. 查看 Markdown 格式的学习报告

## API 使用示例

### 获取轻量统计

```bash
curl http://localhost:8000/api/spaces/{spaceId}/report/stats
```

响应：

```json
{
  "spaceId": "xxx",
  "sessionCount": 5,
  "messageCount": 42,
  "lastActivity": "2024-12-04T10:30:00Z"
}
```

### 触发报告生成

```bash
curl -X POST http://localhost:8000/api/spaces/{spaceId}/report/generate
```

响应（202 Accepted）：

```json
{
  "id": "task-uuid",
  "spaceId": "xxx",
  "status": "processing",
  "createdAt": "2024-12-04T10:30:00Z"
}
```

### 查询任务状态

```bash
curl http://localhost:8000/api/spaces/{spaceId}/report/task
```

响应：

```json
{
  "id": "task-uuid",
  "spaceId": "xxx",
  "status": "completed",
  "createdAt": "2024-12-04T10:30:00Z",
  "completedAt": "2024-12-04T10:31:00Z"
}
```

### 获取报告内容

```bash
curl http://localhost:8000/api/spaces/{spaceId}/report
```

响应：

```json
{
  "id": "report-uuid",
  "spaceId": "xxx",
  "content": "# 学习报告：xxx\n\n## 学习概览\n...",
  "messageCount": 42,
  "updatedAt": "2024-12-04T10:31:00Z"
}
```

## 前端组件使用

### ReportPage

报告页面入口，显示统计和报告内容：

```tsx
import ReportPage from '@/pages/ReportPage'

// 路由配置
<Route path="/spaces/:spaceId/report" element={<ReportPage />} />
```

### ReportStore

MobX Store 管理报告状态：

```tsx
import { reportStore } from '@/stores/ReportStore'

// 加载统计
await reportStore.loadStats(spaceId)

// 触发生成
await reportStore.generateReport(spaceId)

// 轮询状态
reportStore.pollTaskStatus(spaceId)

// 加载报告
await reportStore.loadReport(spaceId)
```

## 数据库迁移

新增三张表：

```sql
-- report_tasks: 任务状态
-- learning_reports: 报告内容
-- progress_summaries: 增量分析摘要
```

启动后端时自动创建表结构。

## 配置项

无需额外配置，使用现有的 LLM 配置（`OPENAI_API_KEY`, `LLM_MODEL`）。

## 注意事项

1. **并发限制**：同一知识空间同时只能有一个报告生成任务
2. **最小数据量**：至少需要 5 条消息才能生成有意义的报告
3. **生成时间**：首次全量分析约 30-60 秒，增量分析约 10-30 秒
4. **报告覆盖**：每次生成会覆盖上一次的报告
