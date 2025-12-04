# Tasks: 学习报告功能

**Input**: Design documents from `/specs/003-learning-report/`  
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/openapi.yaml

**Tests**: Tests are NOT included (not explicitly requested in specification).

**Organization**: Tasks are grouped by user story to enable independent implementation and testing.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1, US2, etc.)
- Include exact file paths in descriptions

## Path Conventions

- **Backend**: `backend/src/`
- **Frontend**: `frontend/src/`

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and database schema

- [x] T001 Create ReportTask ORM model in `backend/src/models/report.py`
- [x] T002 [P] Create LearningReport ORM model in `backend/src/models/report.py`
- [x] T003 [P] Create ProgressSummary ORM model in `backend/src/models/report.py`
- [x] T004 Register new models in `backend/src/models/__init__.py`
- [x] T005 Create Pydantic response models in `backend/src/models/report.py`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [x] T006 Create report_service.py skeleton in `backend/src/services/report_service.py`
- [x] T007 Create report_generator.py skeleton in `backend/src/utils/report_generator.py`
- [x] T008 Create reports API router in `backend/src/api/reports.py`
- [x] T009 Register reports router in `backend/src/main.py`
- [x] T010 [P] Add report API functions in `frontend/src/services/api.ts`
- [x] T011 [P] Create ReportStore skeleton in `frontend/src/stores/ReportStore.ts`
- [x] T012 Install react-markdown dependencies: `pnpm add react-markdown remark-gfm rehype-slug`

**Checkpoint**: Foundation ready - user story implementation can now begin

---

## Phase 3: User Story 1+2 - 触发报告生成 & 查看状态 (Priority: P1) 🎯 MVP

**Goal**: 用户可以触发报告生成，查看任务状态，生成完毕后查看报告

**Independent Test**: 点击生成按钮 → 显示"生成中" → 完成后显示报告内容

### Backend Implementation

- [x] T013 [US1] Implement `get_stats()` in `backend/src/services/report_service.py` - 计算会话数、消息数、最后活跃时间
- [x] T014 [US1] Implement `start_generation()` in `backend/src/services/report_service.py` - 创建任务、检查并发锁、启动后台任务
- [x] T015 [US1] Implement `get_task_status()` in `backend/src/services/report_service.py` - 查询最新任务状态
- [x] T016 [US2] Implement `get_report()` in `backend/src/services/report_service.py` - 获取报告内容
- [x] T017 [US1] Implement AI report generation in `backend/src/utils/report_generator.py` - 调用 LLM 生成报告
- [x] T018 [US1] Implement `_generate_report_task()` async background task in `backend/src/services/report_service.py`

### API Endpoints

- [x] T019 [US1] Implement GET `/spaces/{spaceId}/report/stats` in `backend/src/api/reports.py`
- [x] T020 [US1] Implement POST `/spaces/{spaceId}/report/generate` in `backend/src/api/reports.py`
- [x] T021 [US1] Implement GET `/spaces/{spaceId}/report/task` in `backend/src/api/reports.py`
- [x] T022 [US2] Implement GET `/spaces/{spaceId}/report` in `backend/src/api/reports.py`

### Frontend Implementation

- [x] T023 [P] [US1] Create ReportStatus component in `frontend/src/components/report/ReportStatus.tsx` - 显示生成中/完毕/失败状态
- [x] T024 [P] [US2] Create ReportViewer component in `frontend/src/components/report/ReportViewer.tsx` - Markdown 渲染 + 目录导航
- [x] T025 [US1] Implement ReportStore actions in `frontend/src/stores/ReportStore.ts` - loadStats, generateReport, pollTaskStatus, loadReport
- [x] T026 [US1] Update ReportPage in `frontend/src/pages/ReportPage.tsx` - 集成状态显示、生成按钮、报告展示
- [x] T027 [US1] Add route for report page in `frontend/src/App.tsx` (if not exists)

**Checkpoint**: MVP complete - 用户可以触发生成、查看状态、查看报告

---

## Phase 4: User Story 3 - 轻量统计概览 (Priority: P2)

**Goal**: 用户访问报告页面时立即看到基础统计，无需等待 AI 分析

**Independent Test**: 访问报告页面 → 立即显示会话数、消息数、最后活跃时间

### Implementation

- [x] T028 [P] [US3] Create ReportStats component in `frontend/src/components/report/ReportStats.tsx` - 统计卡片 UI
- [x] T029 [US3] Integrate ReportStats into ReportPage in `frontend/src/pages/ReportPage.tsx` - 页面顶部显示统计
- [x] T030 [US3] Add loadStats action call on page mount in `frontend/src/pages/ReportPage.tsx`

**Checkpoint**: 轻量统计即时展示

---

## Phase 5: User Story 4 - AI 深度分析报告 (Priority: P3)

**Goal**: AI 生成包含学习进度、主题分布、知识盲点、学习建议的深度报告

**Independent Test**: 生成报告后，报告包含 4 个主要章节

### Implementation

- [x] T031 [US4] Design AI prompt template in `backend/src/utils/report_generator.py` - 结构化 prompt 引导 AI 生成报告
- [x] T032 [US4] Implement report content parsing in `backend/src/utils/report_generator.py` - 确保输出符合 Markdown 模板
- [x] T033 [US4] Add TOC extraction logic in `frontend/src/components/report/ReportViewer.tsx` - 从 Markdown 提取目录
- [x] T034 [US4] Implement TOC navigation in `frontend/src/components/report/ReportViewer.tsx` - 点击目录项滚动到对应位置

**Checkpoint**: 深度报告生成完整，带目录导航

---

## Phase 6: User Story 5 - 增量分析优化 (Priority: P3)

**Goal**: 再次生成报告时，使用「进度摘要 + 新增记录」避免重复处理

**Independent Test**: 连续两次生成报告，第二次速度明显快于第一次

### Implementation

- [x] T035 [US5] Implement `get_progress_summary()` in `backend/src/services/report_service.py`
- [x] T036 [US5] Implement `save_progress_summary()` in `backend/src/services/report_service.py`
- [x] T037 [US5] Implement `get_new_messages()` in `backend/src/services/report_service.py` - 查询 last_message_id 之后的消息
- [x] T038 [US5] Update `_generate_report_task()` to use incremental analysis in `backend/src/services/report_service.py`
- [x] T039 [US5] Update AI prompt to accept progress summary in `backend/src/utils/report_generator.py`

**Checkpoint**: 增量分析生效，重复生成更快

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories

- [x] T040 Add error handling for AI timeout (5 min) in `backend/src/services/report_service.py`
- [x] T041 [P] Add "上次更新时间" display in `frontend/src/components/report/ReportViewer.tsx`
- [x] T042 [P] Add retry button for failed tasks in `frontend/src/components/report/ReportStatus.tsx`
- [x] T043 Handle edge case: <5 messages warning in `backend/src/api/reports.py`
- [x] T044 [P] Add loading states and error boundaries in `frontend/src/pages/ReportPage.tsx`
- [x] T045 Run quickstart.md validation - 验证所有 API 端点正常工作

---

## Dependencies & Execution Order

### Phase Dependencies

```text
Phase 1 (Setup) → Phase 2 (Foundational) → Phase 3 (US1+2 MVP)
                                        ↘ Phase 4 (US3)
                                        ↘ Phase 5 (US4)
                                        ↘ Phase 6 (US5)
                                                    ↓
                                              Phase 7 (Polish)
```

### User Story Dependencies

| Story | Depends On | Can Parallel With |
|-------|------------|-------------------|
| US1+2 (P1) | Phase 2 | - |
| US3 (P2) | Phase 2 | US1+2 (backend ready) |
| US4 (P3) | US1+2 | US3 |
| US5 (P3) | US4 | - |

### Within Each Phase

- Models before services
- Services before API endpoints
- Backend before frontend (for API contracts)
- Core implementation before polish

### Parallel Opportunities

**Phase 1**:

- T002, T003 can run in parallel (different models in same file, but independent sections)

**Phase 2**:

- T010, T011, T012 can run in parallel (frontend tasks)

**Phase 3**:

- T023, T024 can run in parallel (different components)

**Phase 4-6**:

- Can start after Phase 3 backend is complete

---

## Parallel Example: Phase 3 (MVP)

```bash
# Backend first (sequential):
T013 → T014 → T015 → T016 → T017 → T018
T019 → T020 → T021 → T022

# Frontend (after backend API ready):
# Parallel:
T023 (ReportStatus)
T024 (ReportViewer)

# Sequential:
T025 → T026 → T027
```

---

## Implementation Strategy

### MVP First (Phase 1-3)

1. Complete Phase 1: Setup (T001-T005)
2. Complete Phase 2: Foundational (T006-T012)
3. Complete Phase 3: US1+2 MVP (T013-T027)
4. **STOP and VALIDATE**: 测试完整的生成→查看流程
5. Deploy/demo if ready

### Incremental Delivery

1. Phase 1-3 → MVP: 基础报告生成和查看
2. Phase 4 → 轻量统计即时展示
3. Phase 5 → 深度报告内容优化
4. Phase 6 → 增量分析性能优化
5. Phase 7 → 错误处理和边界情况

### Estimated Effort

| Phase | Tasks | Estimated Time |
|-------|-------|----------------|
| Phase 1 | 5 | 1 hour |
| Phase 2 | 7 | 2 hours |
| Phase 3 | 15 | 6 hours |
| Phase 4 | 3 | 1 hour |
| Phase 5 | 4 | 2 hours |
| Phase 6 | 5 | 3 hours |
| Phase 7 | 6 | 2 hours |
| **Total** | **45** | **~17 hours** |

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- US1 和 US2 合并为一个 Phase，因为它们紧密相关（触发+查看）
- 增量分析 (US5) 依赖深度报告 (US4) 完成后才能测试
- 前端需要安装 react-markdown 相关依赖
- 使用 asyncio.create_task 而非 Celery（简洁优先）
