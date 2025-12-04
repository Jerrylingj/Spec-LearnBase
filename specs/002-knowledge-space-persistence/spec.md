# Feature Specification: 知识空间与数据持久化

**Feature Branch**: `002-knowledge-space-persistence`  
**Created**: 2024-12-04  
**Status**: Draft  
**Input**: User description: "MVP版本完善：1) 数据持久化支持，重启后保留记录；2) 知识空间功能，支持用户自定义知识库，问答时选择特定知识空间"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - 数据持久化 (Priority: P1)

用户重启前后端应用后，之前上传的文档、创建的知识空间、聊天记录等数据都能完整保留，无需重新上传或配置。

**Why this priority**: 这是基础能力，没有持久化，用户每次重启都会丢失数据，严重影响使用体验。是知识空间功能的前提条件。

**Independent Test**: 上传文档并进行问答，重启后端服务，验证文档列表和聊天记录仍然存在。

**Acceptance Scenarios**:

1. **Given** 用户已上传多个文档并进行问答, **When** 重启后端服务, **Then** 所有文档元数据、处理状态、向量索引完整保留
2. **Given** 用户创建了多个知识空间, **When** 重启后端服务, **Then** 所有知识空间及其关联的文档关系完整保留
3. **Given** 用户有历史聊天记录, **When** 重启后端服务, **Then** 聊天历史可以查看和继续

---

### User Story 2 - 知识空间管理 (Priority: P2)

用户可以创建、编辑、删除知识空间，将文档组织到不同的知识空间中，实现知识的分类管理。

**Why this priority**: 知识空间是核心新功能，让用户能够按主题或项目组织文档，是精准问答的基础。

**Independent Test**: 创建知识空间，上传文档到该空间，验证文档正确关联到知识空间。

**Acceptance Scenarios**:

1. **Given** 用户在首页, **When** 点击创建知识空间并填写名称和描述, **Then** 新知识空间创建成功并显示在列表中
2. **Given** 用户有一个知识空间, **When** 上传文档到该空间, **Then** 文档与知识空间正确关联
3. **Given** 用户有一个包含文档的知识空间, **When** 删除知识空间, **Then** 系统提示确认并可选择是否同时删除文档
4. **Given** 用户有多个知识空间, **When** 查看知识空间列表, **Then** 显示每个空间的文档数量和最后更新时间

---

### User Story 3 - 基于知识空间的问答 (Priority: P3)

用户在问答时可以选择特定的知识空间，AI只基于该空间内的文档进行检索和回答，提高答案的精准度和相关性。

**Why this priority**: 这是知识空间的核心价值体现，让用户能够在特定领域内获得精准答案。

**Independent Test**: 创建两个知识空间分别上传不同主题的文档，选择其中一个空间提问，验证答案只来自该空间的文档。

**Acceptance Scenarios**:

1. **Given** 用户有多个知识空间, **When** 进入问答界面, **Then** 可以选择要查询的知识空间
2. **Given** 用户选择了特定知识空间, **When** 提出问题, **Then** AI只检索该空间内的文档进行回答
3. **Given** 用户选择"全部知识空间", **When** 提出问题, **Then** AI检索所有空间的文档进行回答
4. **Given** 用户在某知识空间内提问, **When** 答案引用来源, **Then** 来源明确标注所属知识空间和文档

---

### User Story 4 - 聊天会话管理 (Priority: P4)

用户可以查看历史聊天会话，每个会话关联到特定的知识空间，支持会话的持久化存储。

**Why this priority**: 聊天历史是用户学习轨迹的重要组成部分，但优先级低于核心的知识空间功能。

**Independent Test**: 进行多轮问答后关闭页面，重新打开后验证聊天历史可以查看。

**Acceptance Scenarios**:

1. **Given** 用户进行了问答, **When** 刷新页面或重启应用, **Then** 聊天历史完整保留
2. **Given** 用户有多个聊天会话, **When** 查看会话列表, **Then** 显示会话时间、关联知识空间、消息数量
3. **Given** 用户选择历史会话, **When** 点击进入, **Then** 可以查看完整对话并继续提问

---

### Edge Cases

- 用户删除知识空间时，关联的文档如何处理（保留/删除/移动到默认空间）
- 用户将同一文档添加到多个知识空间时的处理策略
- 数据库损坏或迁移时的数据恢复机制
- 大量文档（>100个）时的性能优化
- 知识空间名称重复时的处理

## Requirements *(mandatory)*

### Functional Requirements

#### 数据持久化

- **FR-001**: 系统MUST使用SQLite数据库持久化所有结构化数据
- **FR-002**: 系统MUST在启动时自动加载已有数据
- **FR-003**: 系统MUST支持数据库schema版本管理和迁移
- **FR-004**: 向量索引MUST持久化到本地文件，重启后自动加载

#### 知识空间管理

- **FR-005**: 系统MUST支持创建知识空间（名称、描述、图标）
- **FR-006**: 系统MUST支持编辑知识空间基本信息
- **FR-007**: 系统MUST支持删除知识空间（含关联数据处理策略）
- **FR-008**: 系统MUST提供默认知识空间，未分类文档归入默认空间
- **FR-009**: 文档MUST关联到至少一个知识空间
- **FR-010**: 系统MUST支持将文档从一个知识空间移动到另一个

#### 问答增强

- **FR-011**: 问答时MUST支持选择目标知识空间
- **FR-012**: 检索时MUST只在选定知识空间的文档中进行
- **FR-013**: 答案来源MUST标注所属知识空间和文档
- **FR-014**: 系统MUST支持跨知识空间的全局检索

#### 聊天会话

- **FR-015**: 聊天会话MUST持久化存储
- **FR-016**: 会话MUST关联到知识空间
- **FR-017**: 系统MUST支持查看历史会话列表
- **FR-018**: 系统MUST支持继续历史会话

### Key Entities

- **KnowledgeSpace（知识空间）**: 用户创建的知识分类容器，包含名称、描述、图标、创建时间
- **Document（文档）**: 扩展现有文档模型，增加知识空间关联
- **ChatSession（聊天会话）**: 用户的问答会话，关联知识空间
- **ChatMessage（聊天消息）**: 会话中的单条消息，包含角色、内容、来源引用

## Technical Design

### 数据库选型

使用 **SQLite** 作为本地数据库：
- 轻量级，无需额外服务
- 文件存储，符合"本地优先"原则
- Python原生支持，通过SQLAlchemy ORM操作
- 支持事务和并发读取

### 数据库Schema

```sql
-- 知识空间表
CREATE TABLE knowledge_spaces (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    icon TEXT,
    is_default BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 文档表（扩展）
CREATE TABLE documents (
    id TEXT PRIMARY KEY,
    space_id TEXT NOT NULL REFERENCES knowledge_spaces(id),
    filename TEXT NOT NULL,
    file_path TEXT NOT NULL,
    file_size INTEGER,
    status TEXT DEFAULT 'pending',
    markdown_content TEXT,
    chunk_count INTEGER DEFAULT 0,
    error_message TEXT,
    upload_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 聊天会话表
CREATE TABLE chat_sessions (
    id TEXT PRIMARY KEY,
    space_id TEXT REFERENCES knowledge_spaces(id),
    title TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 聊天消息表
CREATE TABLE chat_messages (
    id TEXT PRIMARY KEY,
    session_id TEXT NOT NULL REFERENCES chat_sessions(id),
    role TEXT NOT NULL,  -- 'user' | 'assistant'
    content TEXT NOT NULL,
    sources TEXT,  -- JSON array of source references
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### 向量存储扩展

扩展现有VectorStore，支持按知识空间过滤：
- 在metadata中增加 `space_id` 字段
- 搜索时支持 `space_id` 过滤参数
- 支持按知识空间删除向量

### API设计

#### 知识空间API

```
POST   /api/spaces              # 创建知识空间
GET    /api/spaces              # 获取知识空间列表
GET    /api/spaces/{id}         # 获取知识空间详情
PUT    /api/spaces/{id}         # 更新知识空间
DELETE /api/spaces/{id}         # 删除知识空间
GET    /api/spaces/{id}/documents  # 获取空间内文档列表
```

#### 文档API（扩展）

```
POST   /api/spaces/{space_id}/documents  # 上传文档到知识空间
PUT    /api/documents/{id}/move          # 移动文档到其他空间
```

#### 聊天API（扩展）

```
GET    /api/sessions                     # 获取会话列表
GET    /api/sessions/{id}                # 获取会话详情（含消息）
POST   /api/spaces/{space_id}/chat       # 在知识空间内发起问答
```

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 重启后端服务后，所有数据100%保留，无数据丢失
- **SC-002**: 知识空间CRUD操作响应时间<200ms
- **SC-003**: 基于知识空间的检索准确率不低于全局检索
- **SC-004**: 支持单个知识空间内至少50个文档
- **SC-005**: 聊天历史加载时间<1秒（100条消息以内）
- **SC-006**: 数据库文件大小控制在合理范围（<100MB for 1000文档）

## Assumptions

- 继续使用SQLite作为本地数据库，暂不考虑PostgreSQL等
- 单用户场景，暂不考虑多用户隔离
- 向量存储继续使用现有的NumPy实现，后续可升级到FAISS
- 知识空间数量预期<20个，文档总数<500个
