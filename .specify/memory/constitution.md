<!--
SYNC IMPACT REPORT
==================
Version change: 1.1.0 → 1.2.0
Modified principles:
  - 本地优先存储 → 本地优先存储 + SQLite数据库
Added sections:
  - 数据库规范 (SQLite)
  - 知识空间模块
Removed sections: N/A
Templates requiring updates: None
Follow-up TODOs: None
-->

# PDF智能学习助手 Constitution

## Core Principles

### I. 前后端分离架构

系统采用前后端分离架构，前端和后端作为独立模块开发和部署。

- 前端负责用户界面和交互逻辑
- 后端负责业务逻辑、数据处理和AI集成
- 前后端通过RESTful API进行通信
- 各模块MUST可独立测试和部署

### II. 本地优先存储

所有文档和数据存储在本地，不依赖外部数据库服务。

- 结构化数据使用SQLite本地数据库持久化
- PDF文档存储在本地文件系统
- 向量索引使用本地文件存储
- 系统MUST支持离线运行（AI模型调用除外）
- 重启后所有数据MUST完整保留

### III. 模块化设计

功能按职责划分为独立模块，每个模块MUST有清晰的边界和接口。

- 知识空间模块：知识库的创建、管理、文档组织
- 文档处理模块：PDF解析、文本转换、智能分块
- RAG检索模块：向量化、索引构建、基于知识空间的检索
- 会话管理模块：聊天会话的持久化和管理
- 记忆管理模块：多层次记忆的存储和检索
- 模块间通过明确定义的接口通信，避免紧耦合

### IV. 状态管理规范

前端状态管理采用MobX，遵循响应式编程范式。

- 全局状态MUST集中在Store中管理
- 组件通过observer订阅状态变化
- 异步操作使用action包装
- 状态变更MUST可追踪和调试

### V. 简洁优先

在满足功能需求的前提下，选择最简单的实现方案。

- 避免过度设计和提前优化
- 优先使用成熟稳定的库和工具
- 代码可读性优先于技巧性
- 新增复杂度MUST有明确的业务价值支撑

## Technology Stack

### 前端技术栈

| 层级 | 技术选型 | 说明 |
|------|----------|------|
| 框架 | React 18+ | 组件化UI开发 |
| 状态管理 | MobX | 响应式状态管理 |
| 样式 | TailwindCSS| 原子化CSS框架 |
| UI组件 | shadcn/ui | 基于Radix UI + TailwindCSS |
| 图标 | Lucide React | 轻量级图标库 |
| 包管理 | pnpm | 高效磁盘空间利用 |
| 构建 | Vite | 快速开发构建工具 |
| 类型 | TypeScript | 类型安全 |

### 后端技术栈

| 层级 | 技术选型 | 说明 |
|------|----------|------|
| 语言 | Python 3.10+ | 主要开发语言 |
| Web框架 | FastAPI | 异步API框架 |
| 文档处理 | MarkItDown | PDF转Markdown |
| 向量存储 | FAISS/ChromaDB | 本地向量索引 |
| AI集成 | RAGTool, MemoryTool | 智能问答和记忆管理 |

### 存储方案

| 数据类型 | 存储位置 | 格式 | 说明 |
|----------|----------|------|------|
| 结构化数据 | `data/app.db` | SQLite | 知识空间、文档元数据、会话记录 |
| PDF文档 | `data/documents/` | 二进制 | 原始文件 |
| Markdown内容 | `data/documents/{id}/` | 文本 | 转换后的内容 |
| 向量索引 | `data/indexes/` | JSON+NumPy | 文档块向量 |
| 配置文件 | `config/` | YAML | 应用配置 |

## shadcn/ui 组件规范

### 组件安装与使用

- 使用 `pnpm dlx shadcn@latest add <component>` 安装组件
- 组件安装到 `src/components/ui/` 目录
- 组件MUST使用项目定义的CSS变量进行主题定制
- 禁止直接修改 `ui/` 目录下的组件源码，如需定制应创建包装组件

### 组件目录结构

```text
frontend/src/components/
├── ui/                    # shadcn/ui 原始组件（不可修改）
│   ├── button.tsx
│   ├── card.tsx
│   ├── input.tsx
│   └── ...
├── common/                # 基于ui组件的通用封装
└── features/              # 业务功能组件
```

### 样式规范

- 使用 `cn()` 工具函数合并类名（来自 `@/lib/utils`）
- 颜色MUST使用CSS变量：`bg-background`, `text-foreground`, `border-border` 等
- 间距使用TailwindCSS标准单位：`p-4`, `m-2`, `gap-3` 等
- 响应式设计使用断点前缀：`sm:`, `md:`, `lg:`, `xl:`

### 主题配置

- CSS变量定义在 `src/index.css` 的 `:root` 和 `.dark` 选择器中
- 支持亮色/暗色主题切换，使用 `darkMode: ["class"]` 配置
- 自定义颜色扩展在 `tailwind.config.js` 的 `theme.extend.colors` 中

## pnpm 包管理规范

### 基本命令

| 操作 | 命令 |
|------|------|
| 安装依赖 | `pnpm install` |
| 添加生产依赖 | `pnpm add <package>` |
| 添加开发依赖 | `pnpm add -D <package>` |
| 移除依赖 | `pnpm remove <package>` |
| 运行脚本 | `pnpm <script>` 或 `pnpm run <script>` |
| 更新依赖 | `pnpm update` |

### 依赖管理规范

- 禁止使用 npm 或 yarn，统一使用 pnpm
- `pnpm-lock.yaml` MUST提交到版本控制
- 新增依赖MUST指定版本范围（推荐使用 `^` 前缀）
- 定期运行 `pnpm audit` 检查安全漏洞
- 使用 `pnpm why <package>` 分析依赖来源

### 工作区配置

- 项目使用 `pnpm-workspace.yaml` 定义工作区
- 前端项目位于 `frontend/` 目录
- 跨包引用使用 `workspace:*` 协议

### 脚本规范

```json
{
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "lint": "eslint .",
    "preview": "vite preview",
    "test": "vitest"
  }
}
```

## Development Workflow

### 目录结构

```text
project-root/
├── frontend/                 # React前端
│   ├── src/
│   │   ├── components/      # UI组件
│   │   ├── stores/          # MobX stores
│   │   ├── pages/           # 页面组件
│   │   ├── services/        # API调用
│   │   └── types/           # TypeScript类型
│   └── tests/
├── backend/                  # Python后端
│   ├── src/
│   │   ├── api/             # FastAPI路由
│   │   ├── services/        # 业务逻辑
│   │   ├── models/          # 数据模型
│   │   └── utils/           # 工具函数
│   └── tests/
├── data/                     # 本地数据存储
│   ├── documents/           # PDF文档
│   ├── indexes/             # 向量索引
│   └── user/                # 用户数据
└── config/                   # 配置文件
```

### 代码规范

- 前端：ESLint + Prettier，遵循React最佳实践
- 后端：Black + isort + mypy，遵循PEP 8
- 提交信息：Conventional Commits格式
- 分支策略：feature分支开发，main分支保护

### 质量门禁

- 代码提交前MUST通过lint检查
- 核心功能SHOULD有单元测试覆盖
- API变更MUST更新接口文档

## Governance

本Constitution是项目开发的最高指导原则，所有设计和实现决策MUST符合上述原则。

- **修订流程**: 原则变更需要文档记录和版本更新
- **合规检查**: 代码审查时MUST验证是否符合Constitution
- **复杂度控制**: 任何违反简洁原则的设计MUST提供书面理由
- **技术债务**: 临时方案MUST记录并规划重构时间

## 数据库规范 (SQLite)

### 基本原则

- 使用SQLAlchemy ORM操作数据库
- 数据库文件位于 `data/app.db`
- 支持数据库schema版本管理
- 启动时自动初始化表结构

### 核心表结构

- **knowledge_spaces**: 知识空间表
- **documents**: 文档元数据表
- **chat_sessions**: 聊天会话表
- **chat_messages**: 聊天消息表

### 数据完整性

- 外键MUST使用级联删除或约束
- UUID作为主键，存储为TEXT类型
- 时间戳使用ISO8601格式字符串

**Version**: 1.2.0 | **Ratified**: 2024-12-04 | **Last Amended**: 2024-12-04
