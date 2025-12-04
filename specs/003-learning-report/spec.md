# Feature Specification: 学习报告功能

**Feature Branch**: `003-learning-report`  
**Created**: 2024-12-04  
**Status**: Draft  
**Input**: User description: "学习报告功能设计"

## Clarifications

### Session 2024-12-04

- Q: 报告是否存储历史版本？ → A: 不存储，每次触发重新生成
- Q: 报告分析的数据范围？ → A: 增量分析：「过去进度摘要」+「新增记录全量」
- Q: 并发控制粒度？ → A: 知识空间级锁，同一空间不能并发
- Q: 报告内容深度？ → A: 混合模式，先展示轻量统计，AI深度分析作为可选
- Q: 异步任务实现方式？ → A: 任务队列（如 Celery/RQ）

## 系统兼容性分析

### 现有系统资源

本功能基于现有系统的以下数据结构：

- **KnowledgeSpace（知识空间）**: 报告以知识空间为维度生成
- **ChatSession（聊天会话）**: 关联到 space_id，是学习历史的载体
- **ChatMessage（聊天消息）**: 包含 role、content、sources、created_at，是分析的原始数据

### 不存在的数据（需新增）

- **学习进度摘要（ProgressSummary）**: 用于增量分析，存储上次分析的摘要结果
- **报告生成任务状态（ReportTask）**: 记录异步任务的状态

## User Scenarios & Testing *(mandatory)*

### User Story 1 - 触发报告生成 (Priority: P1)

用户在知识空间详情页点击"生成学习报告"按钮，系统异步分析该空间下的所有聊天记录，生成类似 DeepWiki 风格的学习进度文档。

**Why this priority**: 这是核心入口功能，没有触发机制，其他功能都无法实现。

**Independent Test**: 在某个知识空间进行若干问答后，点击生成报告，验证任务能够成功启动。

**Acceptance Scenarios**:

1. **Given** 用户在知识空间详情页, **When** 点击"生成学习报告"按钮, **Then** 系统创建异步任务并显示"生成中"状态
2. **Given** 该知识空间已有报告正在生成, **When** 用户再次点击生成按钮, **Then** 系统提示"正在生成中，请稍候"并禁用按钮
3. **Given** 知识空间内没有任何聊天记录, **When** 用户点击生成报告, **Then** 系统提示"暂无学习记录，请先开始学习"

---

### User Story 2 - 查看报告状态与结果 (Priority: P1)

用户可以查看报告生成的状态（生成中/生成完毕/生成失败），生成完毕后可以查看完整的学习报告文档。

**Why this priority**: 与 P1 同等重要，用户需要知道任务状态并查看结果。

**Independent Test**: 触发报告生成后，验证状态能够正确更新，生成完毕后能够查看报告内容。

**Acceptance Scenarios**:

1. **Given** 报告正在生成中, **When** 用户查看报告页面, **Then** 显示"生成中"状态和加载指示器
2. **Given** 报告生成完毕, **When** 用户查看报告页面, **Then** 显示完整的 Markdown 报告，带有目录导航
3. **Given** 报告生成失败, **When** 用户查看报告页面, **Then** 显示错误提示和"重试"按钮
4. **Given** 报告已生成, **When** 用户查看报告, **Then** 显示"上次更新：xxx时间"

---

### User Story 3 - 查看轻量统计概览 (Priority: P2)

用户可以快速查看知识空间的基础学习统计（问答数量、会话数、时间分布），无需等待 AI 深度分析。

**Why this priority**: 轻量统计可以即时展示，为用户提供快速反馈，是深度分析的补充。

**Independent Test**: 访问报告页面时，验证基础统计能够即时加载显示。

**Acceptance Scenarios**:

1. **Given** 用户访问知识空间的报告页面, **When** 页面加载, **Then** 立即显示问答数量、会话数、最近活跃时间等基础统计
2. **Given** 用户尚未生成深度报告, **When** 查看报告页面, **Then** 显示基础统计 + "生成深度分析"按钮

---

### User Story 4 - AI 深度分析报告 (Priority: P3)

系统使用 AI 分析聊天记录，生成包含学习进度总结、主题分布、知识盲点识别、学习建议的深度报告。

**Why this priority**: 深度分析是报告的核心价值，但需要异步处理，优先级略低于基础功能。

**Independent Test**: 触发深度分析后，验证生成的报告包含有意义的洞察和建议。

**Acceptance Scenarios**:

1. **Given** 用户触发深度分析, **When** AI 分析完成, **Then** 报告包含：学习进度总结、主题分布分析、知识盲点识别、学习建议
2. **Given** 用户在某主题反复提问, **When** AI 分析学习模式, **Then** 识别该主题为潜在知识盲点
3. **Given** 报告生成完毕, **When** 用户查看报告, **Then** 报告以 Markdown 格式渲染，带有可点击的目录导航

---

### User Story 5 - 增量分析优化 (Priority: P3)

当用户再次触发报告生成时，系统采用增量分析策略：基于上次的进度摘要 + 新增聊天记录进行分析，避免重复处理全量历史数据。

**Why this priority**: 增量分析是性能优化，首次实现可以全量分析，后续迭代优化。

**Independent Test**: 连续两次生成报告，验证第二次生成速度明显快于第一次（在有大量历史数据时）。

**Acceptance Scenarios**:

1. **Given** 用户首次生成报告, **When** 系统分析, **Then** 全量分析所有聊天记录，并保存进度摘要
2. **Given** 用户已有进度摘要且有新增聊天记录, **When** 再次生成报告, **Then** 系统使用「进度摘要 + 新增记录」进行分析
3. **Given** 用户已有进度摘要但无新增记录, **When** 再次生成报告, **Then** 系统提示"无新增学习记录"或直接展示上次报告

---

### Edge Cases

- 知识空间内聊天记录极少（<5条消息）时，提示数据不足以生成有意义的分析
- 报告生成过程中后端服务重启，任务状态应能恢复或标记为失败
- 用户删除知识空间时，关联的报告任务和进度摘要应一并清理
- AI 分析超时（如超过5分钟），应标记为失败并允许重试
- 并发请求同一知识空间的报告生成，应正确处理锁机制

## Requirements *(mandatory)*

### Functional Requirements

#### 报告触发与状态管理

- **FR-001**: 系统必须支持用户手动触发知识空间的学习报告生成
- **FR-002**: 系统必须实现知识空间级别的并发锁，同一空间同时只能有一个生成任务
- **FR-003**: 系统必须记录报告任务状态：pending/processing/completed/failed
- **FR-004**: 系统必须记录报告的"上次更新时间"
- **FR-005**: 系统必须支持生成失败后的重试操作

#### 数据分析

- **FR-006**: 系统必须基于知识空间关联的 ChatSession 和 ChatMessage 进行分析
- **FR-007**: 系统必须支持增量分析：首次全量分析，后续基于「进度摘要 + 新增记录」
- **FR-008**: 系统必须在分析完成后保存进度摘要，供下次增量分析使用
- **FR-009**: 系统必须计算基础统计：消息数量、会话数、时间分布（即时计算，无需 AI）

#### AI 深度分析

- **FR-010**: 系统必须使用 AI 生成学习进度总结
- **FR-011**: 系统必须使用 AI 识别学习主题分布
- **FR-012**: 系统必须使用 AI 识别知识盲点（基于重复提问、低置信度回答等模式）
- **FR-013**: 系统必须使用 AI 生成个性化学习建议

#### 报告展示

- **FR-014**: 系统必须以 Markdown 格式存储和展示报告
- **FR-015**: 系统必须提供报告的目录导航功能
- **FR-016**: 系统必须在报告页面显示"上次更新：xxx时间"

#### 异步任务

- **FR-017**: 系统必须使用任务队列（如 Celery）处理报告生成任务
- **FR-018**: 系统必须支持任务状态查询接口
- **FR-019**: 报告生成任务不可取消

### Key Entities

- **ReportTask（报告任务）**: 异步任务记录，包含 space_id、status（pending/processing/completed/failed）、created_at、completed_at、error_message
- **LearningReport（学习报告）**: 生成的报告内容，包含 space_id、content（Markdown）、updated_at、message_count_analyzed
- **ProgressSummary（进度摘要）**: 增量分析的中间状态，包含 space_id、summary_content、last_message_id、updated_at

### 增量分析设计

采用业界主流的 **Progressive Summarization（渐进式摘要）** 方案：

```text
首次分析：
  全量聊天记录 → AI 分析 → 报告 + 进度摘要

增量分析：
  进度摘要 + 新增记录 → AI 分析 → 新报告 + 更新进度摘要

数据结构：
  ProgressSummary {
    space_id: string          # 知识空间ID
    summary: string           # 压缩后的学习进度摘要（由AI生成）
    last_message_id: string   # 上次分析到的最后一条消息ID
    topics_covered: string[]  # 已覆盖的主题列表
    knowledge_gaps: string[]  # 已识别的知识盲点
    updated_at: datetime      # 摘要更新时间
  }
```

**增量分析流程**：

1. 查询 ProgressSummary，获取 last_message_id
2. 查询 last_message_id 之后的新增消息
3. 如果无新增消息，提示用户或展示上次报告
4. 如果有新增消息，将「进度摘要 + 新增消息」作为上下文发送给 AI
5. AI 生成新报告，同时更新 ProgressSummary

## Assumptions

- 报告以知识空间为维度，每个知识空间独立生成报告
- 报告不存储历史版本，每次生成覆盖上一次
- 使用现有的 ChatSession 和 ChatMessage 作为数据源，无需新增学习记录表
- 任务队列使用 Celery + Redis（或其他轻量方案如 RQ）
- AI 分析使用现有的 LLM 服务
- 单次分析的上下文限制：进度摘要控制在 2000 tokens 以内

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 基础统计（消息数、会话数）在页面加载后 1 秒内显示
- **SC-002**: 首次全量分析在 60 秒内完成（100 条消息以内）
- **SC-003**: 增量分析在 30 秒内完成（50 条新增消息以内）
- **SC-004**: 报告生成成功率达到 95% 以上
- **SC-005**: 90% 的用户能够成功触发并查看学习报告
- **SC-006**: 知识盲点识别的用户认可度达到 70% 以上
