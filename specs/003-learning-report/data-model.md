# Data Model: 学习报告功能

**Feature**: 003-learning-report  
**Date**: 2024-12-04  
**Source**: [spec.md](./spec.md) Key Entities

## Entity Definitions

### ReportTask (报告任务)

异步任务记录，跟踪报告生成状态。

| Field | Type | Description | Constraints |
|-------|------|-------------|-------------|
| id | string | 唯一标识符 | UUID格式, PK |
| space_id | string | 知识空间ID | FK → knowledge_spaces.id, NOT NULL |
| status | enum | 任务状态 | pending/processing/completed/failed |
| error_message | string | 错误信息 | 可选，失败时填充 |
| created_at | datetime | 创建时间 | ISO8601, NOT NULL |
| completed_at | datetime | 完成时间 | 可选 |

**State Transitions**:

```text
pending → processing → completed
                    ↘ failed
```

**Indexes**:

- `idx_report_task_space_status` ON (space_id, status)

---

### LearningReport (学习报告)

生成的报告内容。每个知识空间最多一份报告，新生成覆盖旧报告。

| Field | Type | Description | Constraints |
|-------|------|-------------|-------------|
| id | string | 唯一标识符 | UUID格式, PK |
| space_id | string | 知识空间ID | FK → knowledge_spaces.id, UNIQUE |
| content | text | Markdown报告内容 | NOT NULL |
| message_count | integer | 分析的消息数量 | >= 0 |
| updated_at | datetime | 更新时间 | ISO8601, NOT NULL |

**Relationships**:

- KnowledgeSpace 1:1 LearningReport

---

### ProgressSummary (进度摘要)

增量分析的中间状态，用于避免重复处理全量历史。

| Field | Type | Description | Constraints |
|-------|------|-------------|-------------|
| id | string | 唯一标识符 | UUID格式, PK |
| space_id | string | 知识空间ID | FK → knowledge_spaces.id, UNIQUE |
| summary | text | AI生成的进度摘要 | NOT NULL, < 2000 tokens |
| last_message_id | string | 上次分析到的消息ID | FK → chat_messages.id |
| topics_covered | text | 已覆盖主题列表 | JSON数组 |
| knowledge_gaps | text | 已识别知识盲点 | JSON数组 |
| updated_at | datetime | 更新时间 | ISO8601, NOT NULL |

**Relationships**:

- KnowledgeSpace 1:1 ProgressSummary

---

## Entity Relationship Diagram

```text
┌─────────────────────┐
│  KnowledgeSpace     │
│  (existing)         │
└─────────────────────┘
         │
         │ 1:1
         ▼
┌─────────────────────┐       ┌─────────────────────┐
│   LearningReport    │       │   ProgressSummary   │
│                     │       │                     │
│ - content (MD)      │       │ - summary           │
│ - message_count     │       │ - last_message_id   │
│ - updated_at        │       │ - topics_covered    │
└─────────────────────┘       │ - knowledge_gaps    │
                              └─────────────────────┘
         │
         │ N:1
         ▼
┌─────────────────────┐
│    ReportTask       │
│                     │
│ - status            │
│ - error_message     │
└─────────────────────┘
```

---

## Database Schema (SQLite)

```sql
-- 报告任务表
CREATE TABLE report_tasks (
    id TEXT PRIMARY KEY,
    space_id TEXT NOT NULL REFERENCES knowledge_spaces(id) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'processing', 'completed', 'failed')),
    error_message TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    completed_at TIMESTAMP
);

CREATE INDEX idx_report_task_space_status ON report_tasks(space_id, status);

-- 学习报告表
CREATE TABLE learning_reports (
    id TEXT PRIMARY KEY,
    space_id TEXT NOT NULL UNIQUE REFERENCES knowledge_spaces(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    message_count INTEGER DEFAULT 0,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- 进度摘要表
CREATE TABLE progress_summaries (
    id TEXT PRIMARY KEY,
    space_id TEXT NOT NULL UNIQUE REFERENCES knowledge_spaces(id) ON DELETE CASCADE,
    summary TEXT NOT NULL,
    last_message_id TEXT REFERENCES chat_messages(id) ON DELETE SET NULL,
    topics_covered TEXT DEFAULT '[]',
    knowledge_gaps TEXT DEFAULT '[]',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
);
```

---

## Storage Mapping

| Entity | Storage Location | Format |
|--------|-----------------|--------|
| ReportTask | data/app.db | SQLite |
| LearningReport | data/app.db | SQLite |
| ProgressSummary | data/app.db | SQLite |

---

## API Response Models (Pydantic)

```python
from datetime import datetime
from typing import Optional
from pydantic import BaseModel

class ReportTaskResponse(BaseModel):
    id: str
    space_id: str
    status: str  # pending/processing/completed/failed
    error_message: Optional[str] = None
    created_at: datetime
    completed_at: Optional[datetime] = None

class LearningReportResponse(BaseModel):
    id: str
    space_id: str
    content: str  # Markdown
    message_count: int
    updated_at: datetime

class ReportStatsResponse(BaseModel):
    """轻量统计（即时计算）"""
    space_id: str
    session_count: int
    message_count: int
    last_activity: Optional[datetime] = None
```
