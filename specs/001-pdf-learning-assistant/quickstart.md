# Quickstart: PDF智能学习助手

**Feature**: 001-pdf-learning-assistant  
**Date**: 2024-12-04

## Prerequisites

- Node.js 18+ (前端)
- Python 3.10+ (后端)
- pnpm 或 npm (包管理)

## 快速启动

### 1. 克隆并进入项目

```bash
cd assistant-agent
git checkout 001-pdf-learning-assistant
```

### 2. 启动后端

```bash
# 进入后端目录
cd backend

# 创建虚拟环境
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate

# 安装依赖
pip install -r requirements.txt

# 配置环境变量
cp .env.example .env
# 编辑 .env 设置 OPENAI_API_KEY 等

# 启动服务
uvicorn src.main:app --reload --port 8000
```

后端运行在 http://localhost:8000

### 3. 启动前端

```bash
# 新终端，进入前端目录
cd frontend

# 安装依赖
pnpm install  # 或 npm install

# 启动开发服务器
pnpm dev  # 或 npm run dev
```

前端运行在 http://localhost:5173

### 4. 访问应用

打开浏览器访问 http://localhost:5173

## 基本使用流程

### Step 1: 上传文档

1. 在首页点击"上传文档"
2. 选择PDF文件（<50MB）
3. 等待处理完成（状态变为"就绪"）

### Step 2: 开始问答

1. 处理完成后自动跳转到问答页面
2. 在输入框输入问题
3. 查看AI基于文档内容的回答
4. 可以进行多轮连续对话

### Step 3: 查看学习报告

1. 点击"学习报告"标签
2. 查看学习统计和主题分布
3. 查看系统识别的知识盲点
4. 获取个性化学习建议

## 目录结构

```
assistant-agent/
├── frontend/           # React前端
│   ├── src/
│   └── package.json
├── backend/            # Python后端
│   ├── src/
│   └── requirements.txt
├── data/               # 本地数据（自动创建）
│   ├── documents/
│   ├── indexes/
│   └── user/
└── config/             # 配置文件
```

## 环境变量

### 后端 (.env)

```env
# OpenAI API配置
OPENAI_API_KEY=sk-xxx
OPENAI_BASE_URL=https://api.openai.com/v1

# 应用配置
DATA_DIR=../data
MAX_FILE_SIZE=52428800  # 50MB

# 向量存储
CHROMA_PERSIST_DIR=../data/indexes
EMBEDDING_MODEL=text-embedding-ada-002
```

### 前端 (.env)

```env
VITE_API_BASE_URL=http://localhost:8000/api
```

## API 测试

```bash
# 健康检查
curl http://localhost:8000/health

# 上传文档
curl -X POST http://localhost:8000/api/documents/upload \
  -F "file=@Happy-LLM-0727.pdf"

# 发起问答
curl -X POST http://localhost:8000/api/chat \
  -H "Content-Type: application/json" \
  -d '{"documentId": "xxx", "message": "什么是LLM?"}'
```

## 常见问题

### Q: 文档处理失败

- 检查PDF文件是否损坏
- 确认文件大小<50MB
- 查看后端日志获取详细错误

### Q: 问答响应慢

- 首次问答需要加载模型，较慢属正常
- 检查网络连接（需要调用OpenAI API）
- 可在设置中关闭HyDE/MQE加速响应

### Q: 前端无法连接后端

- 确认后端服务已启动
- 检查CORS配置
- 确认端口未被占用

## 下一步

- 查看 [API文档](./contracts/openapi.yaml)
- 查看 [数据模型](./data-model.md)
- 查看 [技术研究](./research.md)
