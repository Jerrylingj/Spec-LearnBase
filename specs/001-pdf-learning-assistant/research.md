# Research: PDF智能学习助手

**Feature**: 001-pdf-learning-assistant  
**Date**: 2024-12-04  
**Status**: Complete

## Research Topics

### 1. PDF文档处理方案

**Decision**: 使用 MarkItDown 进行PDF转Markdown

**Rationale**:
- MarkItDown 是用户指定的工具，专门用于PDF到Markdown的转换
- 保持文档结构和格式信息
- 输出的Markdown格式便于后续分块和处理

**Alternatives Considered**:
- PyPDF2: 仅提取纯文本，丢失格式信息
- pdfplumber: 功能强大但输出需要额外处理
- pdf2image + OCR: 过于复杂，适用于扫描PDF

### 2. 智能分块策略

**Decision**: 采用语义感知的递归分块策略

**Rationale**:
- 基于Markdown标题层级进行初步分割
- 对长段落使用滑动窗口分块，保持语义完整性
- 分块大小: 512-1024 tokens，重叠: 128 tokens
- 保留元数据（章节、页码、位置）便于引用

**Alternatives Considered**:
- 固定长度分块: 简单但可能切断语义
- 句子级分块: 粒度过细，检索效率低
- 段落分块: 长度不一致，影响向量质量

### 3. 向量存储方案

**Decision**: 使用 ChromaDB 作为本地向量存储

**Rationale**:
- 轻量级，无需额外服务
- 支持本地持久化存储
- 内置相似度搜索
- Python原生支持，集成简单

**Alternatives Considered**:
- FAISS: 性能更高但API较底层
- Pinecone: 需要云服务，不符合本地优先原则
- Milvus: 功能强大但部署复杂

### 4. 嵌入模型选择

**Decision**: 使用 text-embedding-ada-002 或本地模型 (sentence-transformers)

**Rationale**:
- OpenAI embedding: 质量高，中文支持好
- 本地备选: all-MiniLM-L6-v2 或 paraphrase-multilingual-MiniLM-L12-v2
- 支持配置切换，满足离线需求

**Alternatives Considered**:
- BGE系列: 中文效果好但模型较大
- M3E: 中文专用但生态较小

### 5. 多查询扩展 (MQE) 实现

**Decision**: 使用LLM生成3-5个语义相关的查询变体

**Rationale**:
- 用户问题可能表述不精确
- 多角度查询提升召回率
- 结果去重合并，保留最相关内容

**Implementation**:
```python
def expand_query(original_query: str) -> list[str]:
    prompt = f"""
    将以下问题改写为3个不同表述但含义相同的问题:
    原问题: {original_query}
    """
    # LLM生成变体
    return [original_query] + generated_variants
```

### 6. 假设文档嵌入 (HyDE) 实现

**Decision**: 先生成假设答案，再用答案进行检索

**Rationale**:
- 问题和答案的语义空间不同
- 假设答案更接近文档内容的表述
- 提升检索精度

**Implementation**:
```python
def hyde_search(query: str) -> list[Document]:
    # 1. 生成假设答案
    hypothetical_answer = llm.generate(
        f"请回答以下问题（假设你知道答案）: {query}"
    )
    # 2. 用假设答案检索
    results = vector_store.search(hypothetical_answer)
    return results
```

### 7. 多层次记忆架构

**Decision**: 实现四层记忆结构

| 记忆类型 | 存储内容 | 生命周期 | 存储方式 |
|---------|---------|---------|---------|
| 工作记忆 | 当前对话上下文 | 会话内 | 内存 |
| 情景记忆 | 历史问答记录 | 持久化 | JSON文件 |
| 语义记忆 | 文档核心概念 | 持久化 | 向量索引 |
| 感知记忆 | 即时输入缓冲 | 短暂 | 内存队列 |

**Rationale**:
- 符合认知科学的记忆分层模型
- 不同类型记忆有不同的访问模式和生命周期
- 支持上下文感知和长期学习追踪

### 8. 前端状态管理

**Decision**: MobX Store 按功能模块划分

**Rationale**:
- 符合Constitution中状态管理规范
- 响应式更新，自动追踪依赖
- Store职责单一，便于测试

**Store划分**:
- `DocumentStore`: 文档上传、处理状态
- `ChatStore`: 对话历史、当前问答
- `MemoryStore`: 记忆状态展示
- `LearningStore`: 学习进度、报告数据

### 9. API设计模式

**Decision**: RESTful API + SSE (Server-Sent Events) 流式响应

**Rationale**:
- REST用于CRUD操作
- SSE用于问答流式输出，提升用户体验
- 简单可靠，无需WebSocket复杂性

**Endpoints Overview**:
- `POST /api/documents/upload` - 上传文档
- `GET /api/documents/{id}/status` - 处理状态
- `POST /api/chat` - 问答（SSE流式）
- `GET /api/memory/summary` - 记忆摘要
- `GET /api/learning/report` - 学习报告

### 10. LLM集成方案

**Decision**: 通过RAGTool和MemoryTool进行集成

**Rationale**:
- 用户指定使用这两个工具
- 封装LLM调用细节
- 提供统一的RAG和记忆管理接口

**Integration Points**:
- RAGTool: 文档检索、答案生成
- MemoryTool: 记忆存储、检索、更新

## Resolved Clarifications

所有技术选型已确定，无需进一步澄清。

## Next Steps

1. 创建 data-model.md - 定义数据模型
2. 创建 contracts/ - API契约定义
3. 创建 quickstart.md - 快速启动指南
