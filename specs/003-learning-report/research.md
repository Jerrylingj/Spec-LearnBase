# Research: 学习报告功能

**Feature**: 003-learning-report  
**Date**: 2024-12-04  
**Source**: [plan.md](./plan.md) Technical Context

## Research Topics

### 1. 异步任务实现方案

**Decision**: 使用 Python asyncio 后台任务

**Rationale**:

- 当前为单用户本地应用，无需分布式任务队列
- asyncio.create_task 可满足后台异步执行需求
- 避免引入 Celery + Redis 的额外依赖和运维复杂度
- 符合 Constitution 的"简洁优先"原则

**Alternatives Considered**:

| 方案 | 优点 | 缺点 | 结论 |
|------|------|------|------|
| Celery + Redis | 成熟稳定，支持重试、监控 | 需要额外服务，部署复杂 | 过度设计 |
| RQ (Redis Queue) | 比 Celery 轻量 | 仍需 Redis | 过度设计 |
| asyncio.create_task | 零依赖，简单直接 | 服务重启任务丢失 | ✅ 选用 |
| BackgroundTasks (FastAPI) | 内置支持 | 请求结束后执行，不适合长任务 | 不适用 |

**Implementation Notes**:

- 使用 `asyncio.create_task()` 启动后台任务
- 任务状态持久化到数据库，服务重启后可查询
- 服务重启时，processing 状态的任务标记为 failed

---

### 2. 增量分析（Progressive Summarization）实现

**Decision**: 采用"进度摘要 + 新增记录"的渐进式摘要方案

**Rationale**:

- 业界主流方案，LangChain ConversationSummaryBufferMemory 采用类似设计
- 有效控制上下文长度，避免 token 超限
- 保留关键信息（主题、盲点），支持连续分析

**Implementation Design**:

```python
# 增量分析流程
async def generate_report(space_id: str):
    # 1. 查询进度摘要
    summary = await get_progress_summary(space_id)
    
    # 2. 获取新增消息
    if summary:
        new_messages = await get_messages_after(space_id, summary.last_message_id)
    else:
        new_messages = await get_all_messages(space_id)
    
    # 3. 检查是否有新增
    if not new_messages:
        return existing_report  # 或提示无新增
    
    # 4. 构建 AI 上下文
    context = build_context(summary, new_messages)
    
    # 5. 调用 AI 生成报告
    report, new_summary = await ai_analyze(context)
    
    # 6. 保存结果
    await save_report(space_id, report)
    await save_progress_summary(space_id, new_summary, new_messages[-1].id)
```

**Context Budget**:

- 进度摘要：~2000 tokens
- 新增消息：~4000 tokens（约 50 条）
- 系统提示：~500 tokens
- 总计：~6500 tokens，在大多数模型限制内

---

### 3. Markdown 报告结构设计

**Decision**: 采用 DeepWiki 风格的结构化 Markdown

**Report Template**:

```markdown
# 学习报告：{知识空间名称}

> 上次更新：{时间} | 分析消息数：{count}

## 目录

- [学习概览](#学习概览)
- [主题分布](#主题分布)
- [知识盲点](#知识盲点)
- [学习建议](#学习建议)

## 学习概览

### 统计数据

- 总会话数：{sessions}
- 总问答数：{messages}
- 学习时长：{duration}
- 活跃天数：{days}

### 学习进度总结

{AI 生成的进度总结}

## 主题分布

{AI 生成的主题分析，包含各主题占比}

## 知识盲点

{AI 识别的知识盲点列表及原因}

## 学习建议

{AI 生成的个性化建议}
```

---

### 4. 前端 Markdown 渲染方案

**Decision**: 使用 react-markdown + remark-gfm

**Rationale**:

- react-markdown 是 React 生态最流行的 Markdown 渲染库
- remark-gfm 支持 GitHub Flavored Markdown（表格、任务列表等）
- 可自定义组件，便于实现目录导航

**Dependencies to Add**:

```json
{
  "react-markdown": "^9.0.0",
  "remark-gfm": "^4.0.0",
  "rehype-slug": "^6.0.0",
  "rehype-autolink-headings": "^7.0.0"
}
```

**TOC Implementation**:

- 使用 rehype-slug 为标题添加 id
- 解析 Markdown AST 提取标题生成目录
- 点击目录项滚动到对应位置

---

### 5. 并发锁实现

**Decision**: 使用数据库行级锁 + 状态检查

**Rationale**:

- 单进程场景，无需分布式锁
- 利用 SQLite 事务保证原子性
- 简单可靠，无额外依赖

**Implementation**:

```python
async def start_report_generation(space_id: str) -> bool:
    async with get_db_session() as db:
        # 检查是否有进行中的任务
        existing = await db.execute(
            select(ReportTask)
            .where(ReportTask.space_id == space_id)
            .where(ReportTask.status == "processing")
        )
        if existing.scalar_one_or_none():
            return False  # 已有任务在执行
        
        # 创建新任务
        task = ReportTask(space_id=space_id, status="processing")
        db.add(task)
        await db.commit()
        
        # 启动后台任务
        asyncio.create_task(generate_report_task(task.id))
        return True
```

---

### 6. AI Prompt 设计

**Decision**: 使用结构化 Prompt 引导 AI 生成报告

**System Prompt**:

```text
你是一个学习分析助手，负责分析用户的学习记录并生成学习报告。

你需要分析以下内容：
1. 学习进度总结：概括用户学习了哪些内容，掌握程度如何
2. 主题分布：识别用户学习涉及的主题及其占比
3. 知识盲点：识别用户反复提问或理解困难的主题
4. 学习建议：基于分析结果给出具体可行的学习建议

输出格式要求：
- 使用 Markdown 格式
- 保持客观、具体、可操作
- 知识盲点需说明识别依据
- 建议需与用户实际学习内容相关
```

**User Prompt Template**:

```text
## 知识空间：{space_name}

## 历史学习摘要（如有）：
{progress_summary}

## 新增学习记录：
{messages_formatted}

请分析以上学习记录，生成学习报告。
```

---

## Summary

所有技术决策已完成，无 NEEDS CLARIFICATION 项。关键决策：

1. **异步任务**：asyncio.create_task（简洁优先）
2. **增量分析**：Progressive Summarization
3. **报告格式**：结构化 Markdown
4. **前端渲染**：react-markdown + remark-gfm
5. **并发控制**：数据库状态检查
6. **AI 分析**：结构化 Prompt

可进入 Phase 1 设计阶段。
