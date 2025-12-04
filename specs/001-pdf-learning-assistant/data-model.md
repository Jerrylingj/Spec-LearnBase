# Data Model: PDF智能学习助手

**Feature**: 001-pdf-learning-assistant  
**Date**: 2024-12-04  
**Source**: [spec.md](./spec.md) Key Entities

## Entity Definitions

### Document (文档)

用户上传的PDF学习材料。

| Field | Type | Description | Constraints |
|-------|------|-------------|-------------|
| id | string | 唯一标识符 | UUID格式 |
| filename | string | 原始文件名 | 必填 |
| file_path | string | 本地存储路径 | 必填 |
| file_size | integer | 文件大小(bytes) | >0, <50MB |
| upload_time | datetime | 上传时间 | ISO8601 |
| status | enum | 处理状态 | pending/processing/ready/error |
| markdown_content | string | 转换后的Markdown | 处理完成后填充 |
| chunk_count | integer | 分块数量 | >=0 |
| error_message | string | 错误信息 | 可选 |

**State Transitions**:

```
pending → processing → ready
                    ↘ error
```

---

### DocumentChunk (文档块)

文档的语义分块单元。

| Field | Type | Description | Constraints |
|-------|------|-------------|-------------|
| id | string | 唯一标识符 | UUID格式 |
| document_id | string | 所属文档ID | 外键 |
| content | string | 文本内容 | 512-1024 tokens |
| embedding | float[] | 向量嵌入 | 维度由模型决定 |
| chunk_index | integer | 块序号 | >=0 |
| section_title | string | 所属章节标题 | 可选 |
| page_number | integer | 页码 | 可选 |
| start_char | integer | 起始字符位置 | >=0 |
| end_char | integer | 结束字符位置 | >start_char |

**Relationships**:

- Document 1:N DocumentChunk

---

### Query (查询)

用户的问题输入。

| Field | Type | Description | Constraints |
|-------|------|-------------|-------------|
| id | string | 唯一标识符 | UUID格式 |
| session_id | string | 所属会话ID | 外键 |
| original_text | string | 原始问题文本 | 必填, 非空 |
| expanded_queries | string[] | MQE扩展查询 | 可选 |
| hypothetical_answer | string | HyDE假设答案 | 可选 |
| retrieved_chunks | string[] | 检索到的块ID | 可选 |
| timestamp | datetime | 查询时间 | ISO8601 |

---

### Answer (回答)

系统生成的回答。

| Field | Type | Description | Constraints |
|-------|------|-------------|-------------|
| id | string | 唯一标识符 | UUID格式 |
| query_id | string | 对应查询ID | 外键 |
| content | string | 回答文本 | 必填 |
| sources | Source[] | 引用来源 | 可选 |
| confidence | float | 置信度 | 0.0-1.0 |
| generation_time | integer | 生成耗时(ms) | >=0 |
| timestamp | datetime | 生成时间 | ISO8601 |

**Nested Type - Source**:

| Field | Type | Description |
|-------|------|-------------|
| chunk_id | string | 引用的块ID |
| relevance_score | float | 相关性分数 |
| excerpt | string | 引用片段 |

---

### Memory (记忆)

多层次记忆结构。

| Field | Type | Description | Constraints |
|-------|------|-------------|-------------|
| id | string | 唯一标识符 | UUID格式 |
| type | enum | 记忆类型 | working/episodic/semantic/sensory |
| content | object | 记忆内容 | JSON格式 |
| created_at | datetime | 创建时间 | ISO8601 |
| accessed_at | datetime | 最后访问时间 | ISO8601 |
| access_count | integer | 访问次数 | >=0 |
| importance | float | 重要性权重 | 0.0-1.0 |
| ttl | integer | 生存时间(秒) | 可选, sensory类型必填 |

**Memory Types**:

| Type | Content Schema | Persistence |
|------|---------------|-------------|
| working | {context: string, messages: Message[]} | 内存 |
| episodic | {session_id: string, summary: string, topics: string[]} | JSON文件 |
| semantic | {concept: string, definition: string, relations: string[]} | 向量索引 |
| sensory | {input: string, processed: boolean} | 内存队列 |

---

### LearningSession (学习会话)

用户的学习交互记录。

| Field | Type | Description | Constraints |
|-------|------|-------------|-------------|
| id | string | 唯一标识符 | UUID格式 |
| document_id | string | 学习的文档ID | 外键 |
| start_time | datetime | 会话开始时间 | ISO8601 |
| end_time | datetime | 会话结束时间 | 可选 |
| query_count | integer | 问答次数 | >=0 |
| topics | string[] | 涉及的主题 | 从问答中提取 |
| duration_seconds | integer | 学习时长(秒) | >=0 |

**Relationships**:

- Document 1:N LearningSession
- LearningSession 1:N Query

---

### LearningReport (学习报告)

用户学习进度总结。

| Field | Type | Description | Constraints |
|-------|------|-------------|-------------|
| id | string | 唯一标识符 | UUID格式 |
| generated_at | datetime | 生成时间 | ISO8601 |
| period_start | datetime | 统计开始时间 | ISO8601 |
| period_end | datetime | 统计结束时间 | ISO8601 |
| total_sessions | integer | 总会话数 | >=0 |
| total_queries | integer | 总问答数 | >=0 |
| total_duration | integer | 总学习时长(秒) | >=0 |
| topic_distribution | TopicStat[] | 主题分布 | 按频率排序 |
| knowledge_gaps | string[] | 知识盲点 | 基于重复提问识别 |
| recommendations | string[] | 学习建议 | 基于分析生成 |

**Nested Type - TopicStat**:

| Field | Type | Description |
|-------|------|-------------|
| topic | string | 主题名称 |
| query_count | integer | 相关问题数 |
| percentage | float | 占比 |

---

## Entity Relationship Diagram

```
┌─────────────┐       ┌─────────────────┐
│  Document   │───1:N─│ DocumentChunk   │
└─────────────┘       └─────────────────┘
       │
       │1:N
       ▼
┌─────────────────┐       ┌─────────────┐
│ LearningSession │───1:N─│    Query    │
└─────────────────┘       └─────────────┘
                                 │
                                 │1:1
                                 ▼
                          ┌─────────────┐
                          │   Answer    │
                          └─────────────┘

┌─────────────┐
│   Memory    │  (独立存储，按type分层)
└─────────────┘

┌─────────────────┐
│ LearningReport  │  (聚合生成，无直接外键)
└─────────────────┘
```

## Storage Mapping

| Entity | Storage Location | Format |
|--------|-----------------|--------|
| Document | data/documents/ | PDF + metadata.json |
| DocumentChunk | data/indexes/ | ChromaDB collection |
| Query | data/user/sessions/ | JSON |
| Answer | data/user/sessions/ | JSON |
| Memory (working) | 内存 | Python对象 |
| Memory (episodic) | data/user/memory/ | JSON |
| Memory (semantic) | data/indexes/ | ChromaDB collection |
| Memory (sensory) | 内存 | Queue |
| LearningSession | data/user/sessions/ | JSON |
| LearningReport | data/user/reports/ | JSON |
