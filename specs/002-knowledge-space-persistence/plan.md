# Implementation Plan: 知识空间与数据持久化

**Branch**: `002-knowledge-space-persistence` | **Date**: 2024-12-04 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/002-knowledge-space-persistence/spec.md`

## Summary

将MVP版本升级为支持数据持久化和知识空间管理的完整应用。主要变更：
1. 引入SQLite数据库替代JSON文件存储，实现重启后数据保留
2. 新增知识空间功能，支持用户自定义知识库分类
3. 扩展问答功能，支持基于特定知识空间的精准检索
4. 实现聊天会话的持久化存储

## Technical Context

**Language/Version**: Python 3.10+ (后端), TypeScript 5.x (前端)  
**Primary Dependencies**: FastAPI, SQLAlchemy, React 18, MobX, shadcn/ui  
**Storage**: SQLite (data/app.db) + 文件系统 (documents, indexes)  
**Testing**: pytest (后端), vitest (前端)  
**Target Platform**: macOS 本地运行  
**Project Type**: Web应用 (前后端分离)  
**Performance Goals**: API响应<200ms, 页面加载<1s  
**Constraints**: 本地优先, 离线可用(AI调用除外), 单用户  
**Scale/Scope**: <20个知识空间, <500个文档

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 原则 | 状态 | 说明 |
|------|------|------|
| I. 前后端分离架构 | ✅ PASS | 继续使用FastAPI + React架构 |
| II. 本地优先存储 | ✅ PASS | SQLite本地数据库，符合原则 |
| III. 模块化设计 | ✅ PASS | 新增知识空间模块，职责清晰 |
| IV. 状态管理规范 | ✅ PASS | 前端继续使用MobX |
| V. 简洁优先 | ✅ PASS | SQLite是最简单的持久化方案 |

## Project Structure

### Documentation (this feature)

```text
specs/002-knowledge-space-persistence/
├── plan.md              # This file
├── spec.md              # Feature specification
├── data-model.md        # Entity definitions and DB schema
├── contracts/           # API contracts (to be created)
└── tasks.md             # Implementation tasks (to be created)
```

### Source Code (repository root)

```text
backend/
├── src/
│   ├── api/
│   │   ├── __init__.py
│   │   ├── documents.py      # 扩展: 关联知识空间
│   │   ├── chat.py           # 扩展: 会话持久化
│   │   └── spaces.py         # 新增: 知识空间API
│   ├── models/
│   │   ├── __init__.py
│   │   ├── base.py           # 扩展: SQLAlchemy Base
│   │   ├── document.py       # 扩展: space_id字段
│   │   ├── space.py          # 新增: KnowledgeSpace模型
│   │   ├── chat.py           # 扩展: Session/Message模型
│   │   └── database.py       # 新增: 数据库连接管理
│   ├── services/
│   │   ├── document_service.py  # 重构: 使用SQLite
│   │   ├── space_service.py     # 新增: 知识空间服务
│   │   ├── chat_service.py      # 新增: 会话服务
│   │   ├── vector_store.py      # 扩展: space_id过滤
│   │   └── rag_service.py       # 扩展: 基于空间检索
│   └── utils/
│       └── migration.py         # 新增: 数据迁移工具
└── tests/
    ├── test_database.py         # 新增
    ├── test_space_service.py    # 新增
    └── test_chat_service.py     # 新增

frontend/
├── src/
│   ├── components/
│   │   ├── ui/                  # shadcn/ui组件
│   │   ├── spaces/              # 新增: 知识空间组件
│   │   │   ├── SpaceList.tsx
│   │   │   ├── SpaceCard.tsx
│   │   │   ├── CreateSpaceDialog.tsx
│   │   │   └── SpaceSelector.tsx
│   │   └── chat/                # 扩展: 会话组件
│   │       ├── ChatHistory.tsx
│   │       └── SessionList.tsx
│   ├── stores/
│   │   ├── spaceStore.ts        # 新增: 知识空间状态
│   │   ├── chatStore.ts         # 扩展: 会话持久化
│   │   └── documentStore.ts     # 扩展: 关联空间
│   ├── pages/
│   │   ├── SpacesPage.tsx       # 新增: 知识空间列表页
│   │   ├── SpaceDetailPage.tsx  # 新增: 空间详情页
│   │   └── ChatPage.tsx         # 扩展: 空间选择
│   ├── services/
│   │   ├── spaceApi.ts          # 新增: 空间API调用
│   │   └── chatApi.ts           # 扩展: 会话API
│   └── types/
│       ├── space.ts             # 新增: 空间类型
│       └── chat.ts              # 扩展: 会话类型
└── tests/
```

**Structure Decision**: 继续使用现有的前后端分离结构，在各层级新增知识空间相关模块。

## Implementation Phases

### Phase 0: 环境准备与依赖安装

**目标**: 安装SQLAlchemy和相关依赖，配置开发环境

**后端依赖**:

```bash
# 安装Python依赖
cd backend
pip install sqlalchemy aiosqlite alembic
```

**前端依赖** (如需新增shadcn组件):

```bash
# 安装shadcn/ui组件
cd frontend
pnpm dlx shadcn@latest add dialog select dropdown-menu alert-dialog
```

**工具安装** (macOS):

```bash
# SQLite已内置于macOS，无需安装
# 可选：安装数据库查看工具
brew install sqlite3        # 命令行工具（通常已有）
brew install --cask db-browser-for-sqlite  # 可视化工具（可选）
```

---

### Phase 1: 数据库层实现 (P1 - 数据持久化)

**目标**: 建立SQLite数据库基础设施，实现数据持久化

**任务**:

1. **创建数据库连接模块** (`backend/src/models/database.py`)
   - SQLAlchemy异步引擎配置
   - 会话管理
   - 数据库初始化

2. **定义SQLAlchemy模型**
   - `KnowledgeSpace` 模型
   - 扩展 `Document` 模型（添加space_id）
   - `ChatSession` 模型
   - `ChatMessage` 模型

3. **实现数据迁移工具** (`backend/src/utils/migration.py`)
   - 检测旧JSON数据
   - 迁移到SQLite
   - 创建默认知识空间

4. **重构DocumentService**
   - 从JSON存储迁移到SQLite
   - 保持API兼容性

**验收标准**:
- 重启后端服务，文档数据完整保留
- 数据库文件生成在 `data/app.db`

---

### Phase 2: 知识空间后端 (P2 - 知识空间管理)

**目标**: 实现知识空间的CRUD API

**任务**:

1. **创建SpaceService** (`backend/src/services/space_service.py`)
   - 创建知识空间
   - 获取空间列表
   - 更新空间信息
   - 删除空间（含关联处理）

2. **创建Space API路由** (`backend/src/api/spaces.py`)
   - `POST /api/spaces` - 创建
   - `GET /api/spaces` - 列表
   - `GET /api/spaces/{id}` - 详情
   - `PUT /api/spaces/{id}` - 更新
   - `DELETE /api/spaces/{id}` - 删除
   - `GET /api/spaces/{id}/documents` - 空间内文档

3. **扩展Document API**
   - 上传时指定知识空间
   - 支持移动文档到其他空间

4. **扩展VectorStore**
   - metadata添加space_id
   - 搜索支持space_id过滤

**验收标准**:
- 可通过API创建、查看、删除知识空间
- 文档正确关联到知识空间

---

### Phase 3: 知识空间前端 (P2 - 知识空间管理)

**目标**: 实现知识空间的前端界面

**任务**:

1. **创建SpaceStore** (`frontend/src/stores/spaceStore.ts`)
   - 空间列表状态
   - CRUD操作
   - 当前选中空间

2. **创建Space API服务** (`frontend/src/services/spaceApi.ts`)

3. **创建知识空间组件**
   - `SpaceList.tsx` - 空间列表
   - `SpaceCard.tsx` - 空间卡片
   - `CreateSpaceDialog.tsx` - 创建对话框
   - `SpaceSelector.tsx` - 空间选择器

4. **创建知识空间页面**
   - `SpacesPage.tsx` - 空间列表页
   - `SpaceDetailPage.tsx` - 空间详情页（含文档列表）

5. **更新路由配置**

**验收标准**:
- 用户可以在界面上创建、查看、删除知识空间
- 可以在空间内上传和查看文档

---

### Phase 4: 基于空间的问答 (P3 - 基于知识空间的问答)

**目标**: 实现基于知识空间的精准检索

**任务**:

1. **扩展RAGService**
   - 支持space_id参数
   - 按空间过滤检索结果

2. **扩展Chat API**
   - `POST /api/spaces/{space_id}/chat` - 空间内问答
   - 返回结果包含来源空间信息

3. **更新前端ChatPage**
   - 添加空间选择器
   - 显示答案来源（含空间信息）

**验收标准**:
- 选择特定空间后，答案只来自该空间的文档
- 答案来源正确标注所属空间

---

### Phase 5: 会话持久化 (P4 - 聊天会话管理)

**目标**: 实现聊天会话的持久化存储

**任务**:

1. **创建ChatService** (`backend/src/services/chat_service.py`)
   - 创建会话
   - 保存消息
   - 获取会话列表
   - 获取会话详情

2. **创建Session API**
   - `GET /api/sessions` - 会话列表
   - `GET /api/sessions/{id}` - 会话详情
   - `DELETE /api/sessions/{id}` - 删除会话

3. **更新前端ChatStore**
   - 会话持久化
   - 历史会话加载

4. **创建会话列表组件**
   - `SessionList.tsx` - 历史会话列表
   - `ChatHistory.tsx` - 会话历史展示

**验收标准**:
- 刷新页面后聊天历史保留
- 可以查看和继续历史会话

---

## Dependency Graph

```text
Phase 0 (环境准备)
    │
    ▼
Phase 1 (数据库层) ─────────────────┐
    │                               │
    ▼                               │
Phase 2 (知识空间后端)              │
    │                               │
    ├───────────────┐               │
    ▼               ▼               │
Phase 3         Phase 4             │
(知识空间前端)  (基于空间问答)       │
    │               │               │
    └───────┬───────┘               │
            ▼                       │
        Phase 5 (会话持久化) ◄──────┘
```

## Risk Assessment

| 风险 | 影响 | 缓解措施 |
|------|------|----------|
| 数据迁移失败 | 高 | 保留原JSON文件作为备份，支持回滚 |
| SQLite并发限制 | 低 | 单用户场景，影响有限 |
| 向量存储与DB不一致 | 中 | 使用事务，确保原子性 |
| 前端状态复杂度增加 | 中 | 使用MobX computed属性简化 |

## Complexity Tracking

> 本次实现未违反Constitution原则，无需记录复杂度理由。

| 新增模块 | 理由 | 替代方案 |
|----------|------|----------|
| SQLite数据库 | 持久化需求 | JSON文件（已证明不足） |
| 知识空间模块 | 核心新功能 | 无 |
| 会话持久化 | 用户体验需求 | 仅内存存储（不满足需求） |

## Next Steps

1. 执行 Phase 0 环境准备
2. 运行 `/speckit.tasks` 生成详细任务清单
3. 按Phase顺序实施
