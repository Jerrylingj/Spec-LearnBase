# Data Model: 知识空间与数据持久化

**Feature**: 002-knowledge-space-persistence  
**Date**: 2024-12-04  
**Source**: [spec.md](./spec.md) Key Entities

## Entity Definitions

### KnowledgeSpace (知识空间)

用户创建的知识分类容器，用于组织和管理相关文档。

| Field | Type | Description | Constraints |
|-------|------|-------------|-------------|
| id | string | 唯一标识符 | UUID格式 |
| name | string | 空间名称 | 必填, 1-50字符 |
| description | string | 空间描述 | 可选, <=500字符 |
| icon | string | 图标标识 | 可选, emoji或图标名 |
| is_default | boolean | 是否为默认空间 | 系统仅一个默认空间 |
| document_count | integer | 文档数量 | 计算字段, >=0 |
| created_at | datetime | 创建时间 | ISO8601 |
| updated_at | datetime | 更新时间 | ISO8601 |

**Business Rules**:

- 系统启动时自动创建默认知识空间（如不存在）
- 默认空间不可删除
- 空间名称在用户范围内唯一

---

### Document (文档) - 扩展

在原有Document基础上增加知识空间关联。

| Field | Type | Description | Constraints |
|-------|------|-------------|-------------|
| id | string | 唯一标识符 | UUID格式 |
| space_id | string | 所属知识空间ID | 外键, 必填 |
| filename | string | 原始文件名 | 必填 |
| file_path | string | 本地存储路径 | 必填 |
| file_size | integer | 文件大小(bytes) | >0, <50MB |
| upload_time | datetime | 上传时间 | ISO8601 |
| status | enum | 处理状态 | pending/processing/ready/error |
| markdown_content | string | 转换后的Markdown | 处理完成后填充 |
| chunk_count | integer | 分块数量 | >=0 |
| error_message | string | 错误信息 | 可选 |
| updated_at | datetime | 更新时间 | ISO8601 |

**Changes from v1**:

- 新增 `space_id` 字段，关联知识空间
- 新增 `updated_at` 字段，记录最后更新时间

**Relationships**:

- KnowledgeSpace 1:N Document

---

### DocumentChunk (文档块) - 扩展

在原有DocumentChunk基础上增加知识空间关联（用于向量检索过滤）。

| Field | Type | Description | Constraints |
|-------|------|-------------|-------------|
| id | string | 唯一标识符 | UUID格式 |
| document_id | string | 所属文档ID | 外键 |
| space_id | string | 所属知识空间ID | 冗余字段，便于检索 |
| content | string | 文本内容 | 512-1024 tokens |
| embedding | float[] | 向量嵌入 | 维度由模型决定 |
| chunk_index | integer | 块序号 | >=0 |
| section_title | string | 所属章节标题 | 可选 |
| start_char | integer | 起始字符位置 | >=0 |
| end_char | integer | 结束字符位置 | >start_char |

**Changes from v1**:

- 新增 `space_id` 字段，用于向量检索时按空间过滤

---

### ChatSession (聊天会话)

用户的问答会话，关联到特定知识空间。

| Field | Type | Description | Constraints |
|-------|------|-------------|-------------|
| id | string | 唯一标识符 | UUID格式 |
| space_id | string | 关联知识空间ID | 外键, 可选(null表示全局) |
| title | string | 会话标题 | 自动生成或用户设置 |
| message_count | integer | 消息数量 | 计算字段, >=0 |
| created_at | datetime | 创建时间 | ISO8601 |
| updated_at | datetime | 最后更新时间 | ISO8601 |

**Business Rules**:

- 会话标题默认取第一条用户消息的前30字符
- 会话可以不关联知识空间（全局问答）

**Relationships**:

- KnowledgeSpace 1:N ChatSession
- ChatSession 1:N ChatMessage

---

### ChatMessage (聊天消息)

会话中的单条消息。

| Field | Type | Description | Constraints |
|-------|------|-------------|-------------|
| id | string | 唯一标识符 | UUID格式 |
| session_id | string | 所属会话ID | 外键, 必填 |
| role | enum | 消息角色 | user/assistant |
| content | string | 消息内容 | 必填, 非空 |
| sources | Source[] | 引用来源 | 仅assistant消息 |
| created_at | datetime | 创建时间 | ISO8601 |

**Nested Type - Source**:

| Field | Type | Description |
|-------|------|-------------|
| chunk_id | string | 引用的块ID |
| document_id | string | 来源文档ID |
| document_name | string | 来源文档名称 |
| space_id | string | 来源知识空间ID |
| space_name | string | 来源知识空间名称 |
| relevance_score | float | 相关性分数 |
| excerpt | string | 引用片段 |

---

## Entity Relationship Diagram

```text
┌─────────────────┐
│ KnowledgeSpace  │
└────────┬────────┘
         │
         │1:N
         ▼
┌─────────────────┐       ┌─────────────────┐
│    Document     │───1:N─│ DocumentChunk   │
└────────┬────────┘       └─────────────────┘
         │                        │
         │                        │(space_id冗余)
         │                        │
┌────────┴────────┐               │
│                 │               │
│    1:N          │               │
▼                 ▼               ▼
┌─────────────────┐       ┌─────────────────┐
│  ChatSession    │       │  VectorStore    │
└────────┬────────┘       │  (按space过滤)   │
         │                └─────────────────┘
         │1:N
         ▼
┌─────────────────┐
│  ChatMessage    │
└─────────────────┘
```

## Storage Mapping

| Entity | Storage | Format | Notes |
|--------|---------|--------|-------|
| KnowledgeSpace | SQLite | Table | 主表 |
| Document | SQLite | Table | 元数据，文件存储在文件系统 |
| DocumentChunk | VectorStore JSON | JSON + numpy | 向量索引 |
| ChatSession | SQLite | Table | 会话元数据 |
| ChatMessage | SQLite | Table | 消息内容 |
| PDF文件 | 文件系统 | Binary | data/documents/{id}/ |
| Markdown内容 | 文件系统 | Text | data/documents/{id}/content.md |

## Database Schema (SQLite)

```sql
-- 知识空间表
CREATE TABLE IF NOT EXISTS knowledge_spaces (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    icon TEXT,
    is_default INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
);

-- 文档表
CREATE TABLE IF NOT EXISTS documents (
    id TEXT PRIMARY KEY,
    space_id TEXT NOT NULL,
    filename TEXT NOT NULL,
    file_path TEXT NOT NULL,
    file_size INTEGER,
    status TEXT DEFAULT 'pending',
    markdown_content TEXT,
    chunk_count INTEGER DEFAULT 0,
    error_message TEXT,
    upload_time TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (space_id) REFERENCES knowledge_spaces(id)
);

-- 聊天会话表
CREATE TABLE IF NOT EXISTS chat_sessions (
    id TEXT PRIMARY KEY,
    space_id TEXT,
    title TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (space_id) REFERENCES knowledge_spaces(id)
);

-- 聊天消息表
CREATE TABLE IF NOT EXISTS chat_messages (
    id TEXT PRIMARY KEY,
    session_id TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
    content TEXT NOT NULL,
    sources TEXT,  -- JSON格式
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (session_id) REFERENCES chat_sessions(id) ON DELETE CASCADE
);

-- 索引
CREATE INDEX IF NOT EXISTS idx_documents_space_id ON documents(space_id);
CREATE INDEX IF NOT EXISTS idx_chat_sessions_space_id ON chat_sessions(space_id);
CREATE INDEX IF NOT EXISTS idx_chat_messages_session_id ON chat_messages(session_id);
```

## Migration Strategy

### From v1 (JSON-based) to v2 (SQLite)

1. **检测旧数据**: 启动时检查 `data/documents/` 下的 `metadata.json` 文件
2. **创建数据库**: 初始化SQLite数据库和表结构
3. **迁移文档**: 
   - 创建默认知识空间
   - 将现有文档关联到默认空间
   - 将metadata.json数据导入documents表
4. **迁移向量**: 
   - 更新vector_store.json中的metadata，添加space_id
5. **清理**: 保留原JSON文件作为备份，标记迁移完成

### Version Tracking

```sql
CREATE TABLE IF NOT EXISTS schema_version (
    version INTEGER PRIMARY KEY,
    applied_at TEXT DEFAULT (datetime('now'))
);
```
