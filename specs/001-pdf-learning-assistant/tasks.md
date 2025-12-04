# Tasks: PDF智能学习助手

**Input**: Design documents from `/specs/001-pdf-learning-assistant/`  
**Prerequisites**: plan.md ✅, spec.md ✅, research.md ✅, data-model.md ✅, contracts/ ✅

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3, US4)
- Include exact file paths in descriptions

## Path Conventions

- **Web app**: `backend/src/`, `frontend/src/`
- **Data**: `data/documents/`, `data/indexes/`, `data/user/`
- **Config**: `config/`

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and basic structure

- [x] T001 Create project directory structure per plan.md
- [x] T002 [P] Initialize frontend React+Vite project in frontend/
- [x] T003 [P] Initialize backend Python FastAPI project in backend/
- [x] T004 [P] Configure frontend dependencies (React, MobX, TailwindCSS, shadcn/ui) in frontend/package.json
- [x] T005 [P] Configure backend dependencies (FastAPI, MarkItDown, ChromaDB) in backend/requirements.txt
- [x] T006 [P] Setup TailwindCSS configuration in frontend/tailwind.config.js
- [ ] T007 [P] Initialize shadcn/ui components in frontend/src/components/ui/
- [x] T008 Create data directories: data/documents/, data/indexes/, data/user/
- [x] T009 [P] Create config/settings.yaml with application configuration
- [x] T010 [P] Create backend/.env.example with environment variables template
- [x] T011 [P] Create frontend/.env with VITE_API_BASE_URL

**Checkpoint**: Project structure ready, dependencies installed

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [x] T012 Create FastAPI application entry point in backend/src/main.py
- [x] T013 [P] Configure CORS middleware for frontend access in backend/src/main.py
- [x] T014 [P] Setup API router structure in backend/src/api/__init__.py
- [x] T015 [P] Create base Pydantic models in backend/src/models/base.py
- [x] T016 [P] Create error handling middleware in backend/src/middleware/error_handler.py
- [x] T017 [P] Create logging configuration in backend/src/utils/logger.py
- [x] T018 [P] Create settings loader in backend/src/config.py
- [x] T019 Create HTTP API client service in frontend/src/services/api.ts
- [x] T020 [P] Create TypeScript type definitions in frontend/src/types/index.ts
- [x] T021 [P] Create root MobX store provider in frontend/src/stores/RootStore.ts
- [x] T022 Setup React Router in frontend/src/App.tsx
- [x] T023 [P] Create base layout component in frontend/src/components/Layout.tsx

**Checkpoint**: Foundation ready - user story implementation can now begin

---

## Phase 2.5: Debug - Embedding API 404 Error ✅ FIXED

**Issue**: 文档上传成功后，embedding生成失败返回404错误（DeepSeek API不支持embedding端点）

**Solution Applied**: 改用本地 `sentence-transformers` 模型

- [x] T024-DBG [US1] 修复embedding API 404错误 in backend/src/utils/embedding.py
  - ✅ 添加 `sentence-transformers` 依赖到 requirements.txt
  - ✅ 重写 embedding.py 使用本地 SentenceTransformer
  - ✅ 默认模型改为 `paraphrase-multilingual-MiniLM-L12-v2`（支持中文）
  - ✅ 更新 config.py 和 .env.example

**Pending**: 安装依赖并重启后端

```bash
cd backend && source venv/bin/activate && pip install sentence-transformers
uvicorn src.main:app --reload --port 8000
```

---

## Phase 3: User Story 1 - 文档上传与智能问答 (Priority: P1) 🎯 MVP

**Goal**: 用户上传PDF文档后，能够通过自然语言提问获取文档中的相关知识

**Independent Test**: 上传PDF文档并提出3-5个问题，验证系统返回准确答案

### Backend Implementation for US1

- [x] T024 [P] [US1] Create Document model in backend/src/models/document.py
- [x] T025 [P] [US1] Create DocumentChunk model in backend/src/models/document.py
- [x] T026 [P] [US1] Create Query model in backend/src/models/chat.py
- [x] T027 [P] [US1] Create Answer model in backend/src/models/chat.py
- [x] T028 [US1] Implement chunking utility in backend/src/utils/chunking.py
- [x] T029 [US1] Implement embedding utility in backend/src/utils/embedding.py
- [x] T030 [US1] Implement DocumentService (upload, parse, chunk) in backend/src/services/document_service.py
- [x] T031 [US1] Integrate MarkItDown for PDF conversion in backend/src/services/document_service.py
- [x] T032 [US1] Implement ChromaDB vector store integration in backend/src/services/vector_store.py
- [x] T033 [US1] Implement RAGService (basic retrieval + generation) in backend/src/services/rag_service.py
- [x] T034 [US1] Integrate RAGTool in backend/src/services/rag_service.py
- [x] T035 [US1] Create documents API router in backend/src/api/documents.py
- [x] T036 [US1] Implement POST /documents/upload endpoint in backend/src/api/documents.py
- [x] T037 [US1] Implement GET /documents/{id} endpoint in backend/src/api/documents.py
- [x] T038 [US1] Implement GET /documents/{id}/status endpoint in backend/src/api/documents.py
- [x] T039 [US1] Create chat API router in backend/src/api/chat.py
- [x] T040 [US1] Implement POST /chat endpoint with SSE streaming in backend/src/api/chat.py

### Frontend Implementation for US1

- [x] T041 [P] [US1] Create DocumentStore in frontend/src/stores/DocumentStore.ts
- [x] T042 [P] [US1] Create ChatStore in frontend/src/stores/ChatStore.ts
- [x] T043 [US1] Create FileUpload component in frontend/src/components/document/FileUpload.tsx
- [x] T044 [US1] Create DocumentStatus component in frontend/src/components/document/DocumentStatus.tsx
- [x] T045 [US1] Create ChatInput component in frontend/src/components/chat/ChatInput.tsx
- [x] T046 [US1] Create ChatMessage component in frontend/src/components/chat/ChatMessage.tsx
- [x] T047 [US1] Create ChatHistory component in frontend/src/components/chat/ChatHistory.tsx
- [x] T048 [US1] Create SourceReference component in frontend/src/components/chat/SourceReference.tsx
- [x] T049 [US1] Create HomePage with document upload in frontend/src/pages/HomePage.tsx
- [x] T050 [US1] Create ChatPage with Q&A interface in frontend/src/pages/ChatPage.tsx
- [x] T051 [US1] Implement SSE streaming handler in frontend/src/services/api.ts
- [x] T052 [US1] Add navigation between HomePage and ChatPage

**Checkpoint**: User Story 1 complete - basic document upload and Q&A functional

---

## Phase 4: User Story 2 - 高级检索增强 (Priority: P2)

**Goal**: 通过MQE和HyDE技术提升检索质量，支持模糊查询和连续对话

**Independent Test**: 提出模糊或复杂问题，验证系统通过查询扩展找到相关内容

### Backend Implementation for US2

- [ ] T053 [US2] Implement Multi-Query Expansion (MQE) in backend/src/services/rag_service.py
- [ ] T054 [US2] Implement HyDE (Hypothetical Document Embedding) in backend/src/services/rag_service.py
- [ ] T055 [US2] Add context-aware retrieval with conversation history in backend/src/services/rag_service.py
- [ ] T056 [US2] Update POST /chat to support useHyde and useMqe flags in backend/src/api/chat.py
- [ ] T057 [US2] Implement GET /chat/history endpoint in backend/src/api/chat.py

### Frontend Implementation for US2

- [ ] T058 [US2] Add advanced search options toggle in frontend/src/components/chat/ChatInput.tsx
- [ ] T059 [US2] Update ChatStore to handle MQE/HyDE options in frontend/src/stores/ChatStore.ts
- [ ] T060 [US2] Display expanded queries in UI in frontend/src/components/chat/ChatMessage.tsx
- [ ] T061 [US2] Add conversation context indicator in frontend/src/components/chat/ChatHistory.tsx

**Checkpoint**: User Story 2 complete - advanced retrieval with MQE and HyDE functional

---

## Phase 5: User Story 3 - 学习记忆与个性化 (Priority: P3)

**Goal**: 记录学习历史，提供个性化推荐和学习报告

**Independent Test**: 进行多次学习会话，验证系统记录历史并生成学习报告

### Backend Implementation for US3

- [ ] T062 [P] [US3] Create LearningSession model in backend/src/models/learning.py
- [ ] T063 [P] [US3] Create LearningReport model in backend/src/models/learning.py
- [ ] T064 [US3] Implement LearningService (session tracking) in backend/src/services/learning_service.py
- [ ] T065 [US3] Implement topic extraction from Q&A in backend/src/services/learning_service.py
- [ ] T066 [US3] Implement knowledge gap detection in backend/src/services/learning_service.py
- [ ] T067 [US3] Implement learning report generation in backend/src/services/learning_service.py
- [ ] T068 [US3] Implement recommendation engine in backend/src/services/learning_service.py
- [ ] T069 [US3] Create learning API router in backend/src/api/learning.py
- [ ] T070 [US3] Implement GET /learning/sessions endpoint in backend/src/api/learning.py
- [ ] T071 [US3] Implement GET /learning/report endpoint in backend/src/api/learning.py
- [ ] T072 [US3] Implement GET /learning/recommendations endpoint in backend/src/api/learning.py

### Frontend Implementation for US3

- [ ] T073 [P] [US3] Create LearningStore in frontend/src/stores/LearningStore.ts
- [ ] T074 [US3] Create LearningReport component in frontend/src/components/report/LearningReport.tsx
- [ ] T075 [US3] Create TopicDistribution chart in frontend/src/components/report/TopicDistribution.tsx
- [ ] T076 [US3] Create KnowledgeGaps component in frontend/src/components/report/KnowledgeGaps.tsx
- [ ] T077 [US3] Create Recommendations component in frontend/src/components/report/Recommendations.tsx
- [ ] T078 [US3] Create ReportPage in frontend/src/pages/ReportPage.tsx
- [ ] T079 [US3] Add navigation to ReportPage in frontend/src/components/Layout.tsx

**Checkpoint**: User Story 3 complete - learning history and reports functional

---

## Phase 6: User Story 4 - 多层次记忆管理 (Priority: P4)

**Goal**: 维护多层次记忆结构，实现智能上下文理解和长期知识积累

**Independent Test**: 跨会话测试验证不同类型记忆的存储和检索能力

### Backend Implementation for US4

- [ ] T080 [P] [US4] Create Memory model (all types) in backend/src/models/memory.py
- [ ] T081 [US4] Implement MemoryService base class in backend/src/services/memory_service.py
- [ ] T082 [US4] Implement WorkingMemory (session context) in backend/src/services/memory_service.py
- [ ] T083 [US4] Implement EpisodicMemory (session summaries) in backend/src/services/memory_service.py
- [ ] T084 [US4] Implement SemanticMemory (document concepts) in backend/src/services/memory_service.py
- [ ] T085 [US4] Implement SensoryMemory (input buffer) in backend/src/services/memory_service.py
- [ ] T086 [US4] Integrate MemoryTool in backend/src/services/memory_service.py
- [ ] T087 [US4] Create memory API router in backend/src/api/memory.py
- [ ] T088 [US4] Implement GET /memory/summary endpoint in backend/src/api/memory.py
- [ ] T089 [US4] Implement GET /memory/working endpoint in backend/src/api/memory.py
- [ ] T090 [US4] Implement DELETE /memory/working endpoint in backend/src/api/memory.py
- [ ] T091 [US4] Implement GET /memory/episodic endpoint in backend/src/api/memory.py
- [ ] T092 [US4] Integrate memory context into RAG pipeline in backend/src/services/rag_service.py

### Frontend Implementation for US4

- [ ] T093 [P] [US4] Create MemoryStore in frontend/src/stores/MemoryStore.ts
- [ ] T094 [US4] Create MemorySummary component in frontend/src/components/memory/MemorySummary.tsx
- [ ] T095 [US4] Create WorkingMemoryPanel in frontend/src/components/memory/WorkingMemoryPanel.tsx
- [ ] T096 [US4] Create EpisodicMemoryList in frontend/src/components/memory/EpisodicMemoryList.tsx
- [ ] T097 [US4] Add memory panel to ChatPage in frontend/src/pages/ChatPage.tsx
- [ ] T098 [US4] Add clear memory button in frontend/src/components/memory/WorkingMemoryPanel.tsx

**Checkpoint**: User Story 4 complete - multi-level memory management functional

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories

- [ ] T099 [P] Create README.md with project overview and setup instructions
- [ ] T100 [P] Add error boundary component in frontend/src/components/ErrorBoundary.tsx
- [ ] T101 [P] Add loading states and skeletons in frontend/src/components/ui/
- [ ] T102 [P] Add toast notifications for user feedback in frontend/src/components/ui/
- [ ] T103 Implement DELETE /documents/{id} endpoint in backend/src/api/documents.py
- [ ] T104 Add file size validation (50MB limit) in backend/src/api/documents.py
- [ ] T105 Add request rate limiting in backend/src/middleware/rate_limiter.py
- [ ] T106 [P] Add API documentation with Swagger UI in backend/src/main.py
- [ ] T107 Run quickstart.md validation - verify all steps work
- [ ] T108 Performance optimization - verify response times meet SC-001, SC-002

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion - BLOCKS all user stories
- **User Stories (Phase 3-6)**: All depend on Foundational phase completion
  - US1 (P1) → US2 (P2) → US3 (P3) → US4 (P4) recommended order
  - US2 depends on US1 (extends RAG service)
  - US3 can start after US1 (independent learning module)
  - US4 can start after US1 (independent memory module)
- **Polish (Phase 7)**: Depends on all desired user stories being complete

### User Story Dependencies

- **User Story 1 (P1)**: Can start after Foundational - No dependencies on other stories
- **User Story 2 (P2)**: Depends on US1 RAG service - Extends retrieval capabilities
- **User Story 3 (P3)**: Can start after US1 - Uses Q&A data but independent module
- **User Story 4 (P4)**: Can start after US1 - Independent memory module, integrates with RAG

### Within Each User Story

- Backend models before services
- Services before API endpoints
- Frontend stores before components
- Components before pages
- Core implementation before integration

### Parallel Opportunities

- All Setup tasks marked [P] can run in parallel
- All Foundational tasks marked [P] can run in parallel
- Backend and Frontend tasks within same story can run in parallel
- Models within a story marked [P] can run in parallel
- US3 and US4 can run in parallel after US1 completes

---

## Parallel Example: User Story 1

```bash
# Launch all backend models together:
T024: "Create Document model in backend/src/models/document.py"
T025: "Create DocumentChunk model in backend/src/models/document.py"
T026: "Create Query model in backend/src/models/chat.py"
T027: "Create Answer model in backend/src/models/chat.py"

# Launch frontend stores together:
T041: "Create DocumentStore in frontend/src/stores/DocumentStore.ts"
T042: "Create ChatStore in frontend/src/stores/ChatStore.ts"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational (CRITICAL - blocks all stories)
3. Complete Phase 3: User Story 1
4. **STOP and VALIDATE**: Test document upload and basic Q&A
5. Deploy/demo if ready

### Incremental Delivery

1. Complete Setup + Foundational → Foundation ready
2. Add User Story 1 → Test independently → Deploy/Demo (MVP!)
3. Add User Story 2 → Test MQE/HyDE → Deploy/Demo
4. Add User Story 3 → Test learning reports → Deploy/Demo
5. Add User Story 4 → Test memory management → Deploy/Demo
6. Each story adds value without breaking previous stories

### Parallel Team Strategy

With multiple developers:

1. Team completes Setup + Foundational together
2. Once Foundational is done:
   - Developer A: User Story 1 Backend
   - Developer B: User Story 1 Frontend
3. After US1:
   - Developer A: User Story 2 (extends US1)
   - Developer B: User Story 3 (independent)
   - Developer C: User Story 4 (independent)

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- Each user story should be independently completable and testable
- Commit after each task or logical group
- Stop at any checkpoint to validate story independently
- Total tasks: 109 (including 1 debug task)
- **Debug: 1 task (T024-DBG) - BLOCKING US1**
- US1: 29 tasks (MVP)
- US2: 9 tasks
- US3: 18 tasks
- US4: 19 tasks
- Setup/Foundation/Polish: 33 tasks
