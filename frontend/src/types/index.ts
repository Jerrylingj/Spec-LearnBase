// 知识空间相关类型
export interface KnowledgeSpace {
  id: string
  name: string
  description?: string
  icon?: string
  isDefault: boolean
  documentCount: number
  createdAt: string
  updatedAt: string
}

export interface CreateSpaceRequest {
  name: string
  description?: string
  icon?: string
}

export interface UpdateSpaceRequest {
  name?: string
  description?: string
  icon?: string
}

// 文档相关类型
export interface Document {
  id: string
  spaceId?: string
  filename: string
  fileSize: number
  uploadTime: string
  status: DocumentStatus
  chunkCount: number
  errorMessage?: string
}

export interface DocumentStatus {
  status: 'pending' | 'processing' | 'ready' | 'error'
  progress: number
  message?: string
}

export interface DocumentUploadResponse {
  documentId: string
  message: string
}

// 聊天相关类型
export interface ChatRequest {
  documentId?: string
  spaceId?: string
  sessionId?: string
  message: string
  useHyde?: boolean
  useMqe?: boolean
}

export interface ChatSession {
  id: string
  spaceId?: string
  documentId?: string
  title?: string
  createdAt: string
  updatedAt: string
  messageCount: number
}

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  sources?: Source[]
  timestamp: string
}

export interface Source {
  chunkId: string
  excerpt: string
  relevanceScore: number
}

// 记忆相关类型
export interface MemorySummary {
  workingMemorySize: number
  episodicMemoryCount: number
  semanticConceptCount: number
  lastUpdated: string
}

export interface WorkingMemory {
  sessionId: string
  context: string
  messageCount: number
  topics: string[]
}

export interface EpisodicMemory {
  id: string
  sessionId: string
  summary: string
  topics: string[]
  createdAt: string
}

// 学习相关类型
export interface LearningSession {
  id: string
  documentId: string
  startTime: string
  endTime?: string
  queryCount: number
  topics: string[]
  durationSeconds: number
}

export interface LearningReport {
  id: string
  generatedAt: string
  periodStart: string
  periodEnd: string
  totalSessions: number
  totalQueries: number
  totalDurationSeconds: number
  topicDistribution: TopicStat[]
  knowledgeGaps: string[]
  recommendations: string[]
}

export interface TopicStat {
  topic: string
  queryCount: number
  percentage: number
}

export interface Recommendation {
  type: 'topic' | 'review' | 'explore'
  title: string
  description: string
  relatedChunks: string[]
}

// API响应类型
export interface ApiResponse<T = unknown> {
  success: boolean
  message: string
  data?: T
}

export interface ApiError {
  success: false
  code: string
  message: string
  details?: Record<string, unknown>
}
