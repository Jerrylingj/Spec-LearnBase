# 知识空间功能修复任务清单

> 基于 fix-plan.md 生成的详细任务清单

---

## Phase A: 数据库修复 (紧急)

**Goal**: 修复数据库 schema 不同步问题

- [ ] A1: 删除旧数据库文件
  - 删除 `data/app.db`
  - 重启后端服务，自动重建数据库
  - 验证 `chat_sessions` 表包含 `document_id` 列

**Checkpoint**: 后端启动无报错，数据库表结构正确

---

## Phase B: 上传功能修复

**Goal**: 修复文档上传到指定空间的功能

### Implementation

- [ ] B1: 修改后端上传接口 `backend/src/api/documents.py`
  - 从 Form 字段读取 `space_id`（当前是查询参数）
  - 使用 `Form(default=None)` 接收

- [ ] B2: 验证前端上传逻辑 `frontend/src/services/api.ts`
  - 确认 FormData 正确添加 `space_id` 字段
  - 字段名与后端一致

- [ ] B3: 修复删除文档后刷新 `frontend/src/pages/SpaceDetailPage.tsx`
  - `handleConfirmDelete` 后调用 `loadDocuments()`
  - 确保 UI 立即更新

**Checkpoint**: 在空间详情页上传文档，文档正确归属到该空间；删除后列表立即更新

---

## Phase C: 问答流程重构 (核心)

**Goal**: 支持基于知识空间的问答，用户可以随时问答

### Implementation

- [ ] C1: 更新 ChatStore `frontend/src/stores/ChatStore.ts`
  - 添加 `selectedSpace: KnowledgeSpace | null`
  - 添加 `setSelectedSpace(space)` 方法
  - 修改 `sendMessage`：无 documentId 时使用 spaceId
  - 初始化时加载默认空间

- [ ] C2: 创建空间选择器组件 `frontend/src/components/chat/SpaceMentionInput.tsx`
  - 输入框支持 @ 触发空间选择
  - 显示空间列表下拉
  - 选中后显示 @空间名 标签
  - 可清除选择

- [ ] C3: 更新 ChatInput `frontend/src/components/chat/ChatInput.tsx`
  - 集成 SpaceMentionInput
  - 显示当前选中的空间
  - 未选择时显示"默认空间"

- [ ] C4: 重构 ChatPage `frontend/src/pages/ChatPage.tsx`
  - 移除强制 documentId 检查
  - 初始化时设置默认空间
  - 显示当前问答的空间信息
  - 允许直接问答

- [ ] C5: 更新 spaceStore `frontend/src/stores/spaceStore.ts`
  - 添加 `defaultSpace` getter
  - 初始化时自动加载空间列表

**Checkpoint**: 用户可以在 ChatPage 直接问答，用 @ 选择空间，未选择则使用默认空间

---

## Phase D: 会话管理 UI (T042-T043)

**Goal**: 完成会话列表功能，支持查看和切换历史会话

### Implementation

- [ ] D1: 创建 SessionList 组件 `frontend/src/components/chat/SessionList.tsx`
  - 显示会话列表（标题、时间、消息数）
  - 点击切换会话
  - 删除会话按钮
  - 空状态提示
  - 加载状态

- [ ] D2: 创建 SessionItem 组件 `frontend/src/components/chat/SessionItem.tsx`
  - 单个会话卡片
  - 显示标题（截断）
  - 显示更新时间
  - hover 显示删除按钮

- [ ] D3: 更新 ChatPage 布局 `frontend/src/pages/ChatPage.tsx`
  - 左侧边栏：会话列表
  - 右侧主区域：聊天内容
  - 新建会话按钮
  - 响应式布局（移动端隐藏侧边栏）

- [ ] D4: 集成会话功能
  - 页面加载时获取会话列表
  - 点击会话加载历史消息
  - 新建会话清空当前消息
  - 发送消息后刷新会话列表

**Checkpoint**: 用户可以查看历史会话列表，点击切换，删除会话

---

## Phase E: 收尾优化 (T044-T048)

**Goal**: 完善 UI 细节，提升用户体验

### Implementation

- [ ] E1: 添加 Toast 通知组件
  - 安装 shadcn/ui toast
  - 成功/错误/警告提示
  - 自动消失

- [ ] E2: 添加空状态 UI
  - ChatPage 无会话时的引导
  - SpacesPage 无空间时的引导
  - SessionList 无会话时的提示

- [ ] E3: 添加加载状态
  - 会话列表加载骨架屏
  - 消息发送中状态
  - 空间列表加载状态

- [ ] E4: 更新首页 `frontend/src/pages/HomePage.tsx`
  - 显示知识空间概览卡片
  - 快速进入问答入口
  - 上传完成后提供选项（跳转问答 / 继续上传 / 查看空间）

- [ ] E5: 整体功能测试
  - 测试所有用户故事
  - 验证数据持久化
  - 检查错误处理

**Checkpoint**: UI 完善，用户体验流畅，所有功能正常工作

---

## 执行顺序

```text
A1 (删除数据库)
 ↓
B1 → B2 → B3 (上传修复)
 ↓
C1 → C5 → C2 → C3 → C4 (问答重构)
 ↓
D1 → D2 → D3 → D4 (会话 UI)
 ↓
E1 → E2 → E3 → E4 → E5 (收尾)
```

---

## 任务统计

| Phase | 任务数 | 预计时间 |
|-------|--------|----------|
| A | 1 | 5 分钟 |
| B | 3 | 15 分钟 |
| C | 5 | 40 分钟 |
| D | 4 | 30 分钟 |
| E | 5 | 20 分钟 |
| **总计** | **18** | **~2 小时** |

---

## 验收标准

- [ ] 用户可以在 ChatPage 直接问答，无需先上传文档
- [ ] 用户可以用 @ 选择知识空间，未选择则使用默认空间
- [ ] 用户可以在知识空间详情页上传文档到该空间
- [ ] 删除文档后列表立即更新
- [ ] 用户可以查看和切换历史会话
- [ ] 刷新页面后会话历史保留
