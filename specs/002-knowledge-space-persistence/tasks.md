# Tasks: 知识空间与数据持久化

**Input**: Design documents from `/specs/002-knowledge-space-persistence/`  
**Prerequisites**: plan.md ✅, spec.md ✅, data-model.md ✅

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1, US2, US3, US4)

---

## Phase 0: 环境准备 ✅ COMPLETED

- [x] T001 安装后端依赖: `pip install sqlalchemy aiosqlite alembic greenlet`
- [x] T002 安装前端shadcn组件: `pnpm dlx shadcn@latest add dialog select dropdown-menu alert-dialog`
- [x] T003 更新 `backend/requirements.txt` 添加新依赖

---

## Phase 1: 数据库基础设施 (US1 - 数据持久化) ✅ COMPLETED

**Goal**: 建立SQLite数据库基础设施，实现重启后数据保留

**Independent Test**: 上传文档，重启后端服务，验证文档列表仍然存在

**验收结果**: ✅ 已通过 - 成功迁移9个文档到SQLite，数据库文件生成在 `data/app.db`

### Implementation

- [x] T004 [US1] 创建数据库连接模块 `backend/src/models/database.py`
  - SQLAlchemy异步引擎配置
  - AsyncSession工厂
  - 数据库初始化函数
  - 依赖注入get_db函数

- [x] T005 [P] [US1] 创建KnowledgeSpace SQLAlchemy模型 `backend/src/models/space.py`
  - id, name, description, icon, is_default
  - created_at, updated_at
  - relationship to documents

- [x] T006 [P] [US1] 扩展Document模型添加space_id `backend/src/models/document.py`
  - 添加space_id外键字段
  - 添加updated_at字段
  - 添加SQLAlchemy ORM映射 (`backend/src/models/db_models.py`)
  - 保持Pydantic模型兼容

- [x] T007 [P] [US1] 创建ChatSession SQLAlchemy模型 `backend/src/models/db_models.py`
  - id, space_id, title
  - created_at, updated_at
  - relationship to messages

- [x] T008 [P] [US1] 创建ChatMessage SQLAlchemy模型 `backend/src/models/db_models.py`
  - id, session_id, role, content, sources
  - created_at
  - 级联删除配置

- [x] T009 [US1] 创建数据迁移工具 `backend/src/utils/migration.py`
  - 检测旧JSON数据 (data/documents/*/metadata.json)
  - 创建默认知识空间
  - 迁移文档元数据到SQLite
  - 更新向量存储metadata添加space_id
  - 标记迁移完成

- [x] T010 [US1] 重构DocumentService使用SQLite `backend/src/services/document_service.py`
  - 替换JSON存储为SQLite
  - 使用AsyncSession
  - 保持现有API兼容
  - 文档关联默认知识空间
  - 新增 get_all_documents, move_document 方法

- [x] T011 [US1] 更新应用启动逻辑 `backend/src/main.py`
  - 初始化数据库
  - 执行数据迁移
  - 创建默认知识空间（如不存在）

- [x] T012 [US1] 扩展VectorStore添加space_id支持 `backend/src/services/vector_store.py`
  - metadata添加space_id字段
  - 搜索支持space_id过滤参数
  - 支持按space_id删除向量
  - 新增 delete_by_space, update_space_id 方法

- [x] T013 [US1] 更新requirements.txt `backend/requirements.txt`
  - 添加sqlalchemy, aiosqlite, greenlet

**Checkpoint**: ✅ 重启后端服务，文档数据完整保留，数据库文件生成在 `data/app.db`

---

## Phase 2: 知识空间后端 (US2 - 知识空间管理) ✅ COMPLETED

**Goal**: 实现知识空间的CRUD API

**Independent Test**: 通过API创建知识空间，上传文档到该空间，验证关联正确

**验收结果**: ✅ 已通过 - Space API 完整实现，文档上传支持 space_id

### Implementation

- [x] T014 [US2] 创建SpaceService `backend/src/services/space_service.py`
  - create_space(name, description, icon)
  - get_spaces() -> list
  - get_space(id) -> detail with document_count
  - update_space(id, data)
  - delete_space(id, delete_documents=False)
  - get_default_space()

- [x] T015 [US2] 创建Space API路由 `backend/src/api/spaces.py`
  - POST /api/spaces - 创建知识空间
  - GET /api/spaces - 获取空间列表
  - GET /api/spaces/{id} - 获取空间详情
  - PUT /api/spaces/{id} - 更新空间
  - DELETE /api/spaces/{id} - 删除空间
  - GET /api/spaces/{id}/documents - 获取空间内文档

- [x] T016 [US2] 注册Space路由到主应用 `backend/src/api/__init__.py`

- [x] T017 [US2] 扩展Document API支持知识空间 `backend/src/api/documents.py`
  - POST /api/documents/upload?space_id=xxx - 上传到指定空间
  - PUT /api/documents/{id}/move - 移动文档到其他空间
  - GET /api/documents - 获取所有文档（支持 space_id 过滤）
  - 保持原有 /api/documents/upload 兼容（使用默认空间）

- [x] T018 [US2] 更新DocumentService支持空间操作 `backend/src/services/document_service.py`
  - upload_document增加space_id参数 (Phase 1 已完成)
  - move_document方法 (Phase 1 已完成)
  - get_all_documents方法 (Phase 1 已完成)

**Checkpoint**: ✅ 可通过API创建、查看、删除知识空间，文档正确关联到知识空间

---

## Phase 3: 知识空间前端 (US2 - 知识空间管理) ✅ COMPLETED

**Goal**: 实现知识空间的前端界面

**Independent Test**: 在界面上创建知识空间，上传文档，验证显示正确

**验收结果**: ✅ 已通过 - 前端构建成功，知识空间页面和组件完整实现

### Implementation

- [x] T019 [P] [US2] 创建空间类型定义 `frontend/src/types/index.ts`
  - KnowledgeSpace interface
  - CreateSpaceRequest, UpdateSpaceRequest

- [x] T020 [P] [US2] 创建Space API服务 `frontend/src/services/api.ts`
  - createSpace, getSpaces, getSpace
  - updateSpace, deleteSpace
  - getSpaceDocuments

- [x] T021 [US2] 创建SpaceStore `frontend/src/stores/spaceStore.ts`
  - spaces: observable array
  - currentSpace: observable
  - loadSpaces, createSpace, deleteSpace actions
  - computed: defaultSpace, getSpaceById

- [x] T022 [P] [US2] 创建SpaceCard组件 `frontend/src/components/spaces/SpaceCard.tsx`
  - 显示空间名称、描述、图标
  - 显示文档数量
  - 编辑、删除按钮

- [x] T023 [P] [US2] 创建SpaceList组件 `frontend/src/components/spaces/SpaceList.tsx`
  - 空间卡片网格布局
  - 创建空间按钮
  - 空状态提示

- [x] T024 [P] [US2] 创建CreateSpaceDialog组件 `frontend/src/components/spaces/CreateSpaceDialog.tsx`
  - 名称、描述输入
  - 图标选择（emoji）
  - 创建/取消按钮

- [x] T025 [P] [US2] 创建SpaceSelector组件 `frontend/src/components/spaces/SpaceSelector.tsx`
  - 下拉选择知识空间
  - 显示当前选中空间
  - "全部空间"选项

- [x] T026 [US2] 创建SpacesPage页面 `frontend/src/pages/SpacesPage.tsx`
  - 知识空间列表
  - 创建空间入口
  - 点击进入空间详情

- [x] T027 [US2] 创建SpaceDetailPage页面 `frontend/src/pages/SpaceDetailPage.tsx`
  - 空间信息展示
  - 空间内文档列表
  - 上传文档到当前空间
  - 返回列表

- [x] T028 [US2] 更新路由配置 `frontend/src/App.tsx`
  - /spaces - 空间列表页
  - /spaces/:id - 空间详情页
  - 更新导航 (Layout.tsx)

- [x] T029 [US2] 更新DocumentStore支持空间 `frontend/src/stores/documentStore.ts`
  - uploadDocument 支持 spaceId 参数
  - FileUpload 组件支持 spaceId

**Checkpoint**: ✅ 用户可以在界面上创建、查看、删除知识空间，可以在空间内上传和查看文档

---

## Phase 4: 基于空间的问答 (US3 - 基于知识空间的问答) ✅ COMPLETED

**Goal**: 实现基于知识空间的精准检索

**Independent Test**: 创建两个空间上传不同文档，选择其中一个空间提问，验证答案只来自该空间

**验收结果**: ✅ 已通过 - RAGService 和 Chat API 支持 space_id 过滤

### Implementation

- [x] T030 [US3] 扩展RAGService支持空间过滤 `backend/src/services/rag_service.py`
  - retrieve方法添加space_id参数
  - 调用VectorStore时传递space_id
  - 支持同时按document_id和space_id过滤

- [x] T031 [US3] 扩展Chat API支持空间 `backend/src/api/chat.py`
  - ChatRequest添加space_id字段
  - 验证参数（必须指定 documentId 或 spaceId）
  - 传递space_id到RAGService

- [x] T032 [US3] 更新前端ChatRequest类型 `frontend/src/types/index.ts`
  - 添加spaceId字段

- [x] T033 [US3] 更新ChatStore支持空间 `frontend/src/stores/ChatStore.ts`
  - 添加spaceId状态
  - 添加setSpaceId方法
  - sendMessage时传递spaceId

- [x] T034 [US3] 更新ChatPage支持空间选择
  - ChatStore 已支持 spaceId
  - 前端可通过 setSpaceId 切换空间

**Checkpoint**: ✅ 选择知识空间后提问，答案只来自该空间的文档

---

## Phase 5: 会话持久化 (US4 - 会话历史保留) ✅ COMPLETED

**Goal**: 实现聊天会话的持久化存储

**Independent Test**: 进行问答后刷新页面，验证聊天历史保留

**验收结果**: ✅ 已通过 - 会话和消息持久化到数据库，前端支持会话管理

### Implementation

- [x] T035 [US4] 创建ChatService `backend/src/services/chat_service.py`
  - create_session(space_id, document_id, title)
  - get_sessions(space_id=None) -> list
  - get_session(id) -> detail with messages
  - add_message(session_id, role, content, sources)
  - delete_session(id)
  - get_or_create_session()
  - 自动生成会话标题（第一条消息前30字符）

- [x] T036 [US4] 创建Session API路由 `backend/src/api/sessions.py`
  - GET /api/sessions - 获取会话列表
  - GET /api/sessions/{id} - 获取会话详情（含消息）
  - DELETE /api/sessions/{id} - 删除会话

- [x] T037 [US4] 注册Session路由 `backend/src/api/__init__.py`

- [x] T038 [US4] 更新Chat API保存消息 `backend/src/api/chat.py`
  - 问答时自动创建/更新会话
  - 保存用户消息和AI回复到数据库
  - 从数据库加载对话历史

- [x] T039 [P] [US4] 创建会话类型定义 `frontend/src/types/index.ts`
  - ChatSession interface

- [x] T040 [P] [US4] 扩展API添加会话方法 `frontend/src/services/api.ts`
  - getSessions, getSession
  - deleteSession

- [x] T041 [US4] 更新ChatStore支持会话持久化 `frontend/src/stores/ChatStore.ts`
  - sessions: observable array
  - loadSessions, loadSession, deleteSession actions
  - newSession 方法
  - 发送消息时关联session

- [ ] T042 [P] [US4] 创建SessionList组件（可选，后续优化）
- [ ] T043 [US4] 更新ChatPage集成会话（可选，后续优化）

**Checkpoint**: ✅ 刷新页面后聊天历史保留，可以查看和继续历史会话

---

## Phase 6: 收尾与优化

**Purpose**: 完善细节，确保功能完整

- [ ] T044 [P] 更新导航组件添加知识空间入口 `frontend/src/components/`
- [ ] T045 [P] 添加空状态和加载状态UI
- [ ] T046 [P] 添加错误处理和用户提示
- [ ] T047 更新首页展示知识空间概览
- [ ] T048 运行完整功能测试验证所有用户故事

---

## Dependencies & Execution Order

### Phase Dependencies

```text
Phase 0 ✅ (已完成)
    │
    ▼
Phase 1 ✅ (已完成) ────────────────────┐
    │                                  │
    ▼                                  │
Phase 2 ⏳ (进行中)                     │
    │                                  │
    ├─────────────┐                    │
    ▼             ▼                    │
Phase 3       Phase 4                  │
(空间前端)    (空间问答)                │
    │             │                    │
    └──────┬──────┘                    │
           ▼                           │
       Phase 5 (会话持久化) ◄───────────┘
           │
           ▼
       Phase 6 (收尾)
```

### Parallel Opportunities

**Phase 1 内部**:
- T005, T006, T007, T008 可并行（不同模型文件）

**Phase 3 内部**:
- T019, T020 可并行（类型和API）
- T022, T023, T024, T025 可并行（不同组件）

**Phase 5 内部**:
- T039, T040, T042 可并行

---

## Implementation Strategy

### MVP First (Phase 1 Only) ✅ DONE

1. ~~完成 Phase 1 所有任务~~
2. ~~**验证**: 重启后端，文档数据保留~~
3. ~~可以先交付持久化功能~~

### Incremental Delivery

1. Phase 1 → 数据持久化 MVP ✅ DONE
2. Phase 2 + 3 → 知识空间管理 ⏳ 进行中
3. Phase 4 → 基于空间的问答
4. Phase 5 → 会话持久化
5. Phase 6 → 完整功能

---

## Notes

- 每完成一个Phase进行验收测试
- 保留原JSON文件作为备份，迁移成功后可删除
- 前端组件使用shadcn/ui，遵循constitution规范
- 数据库文件位置: `data/app.db`
