import type {
  Document,
  DocumentStatus,
  DocumentUploadResponse,
  ChatRequest,
  ChatSession,
  ChatMessage,
  MemorySummary,
  WorkingMemory,
  EpisodicMemory,
  LearningSession,
  LearningReport,
  Recommendation,
  KnowledgeSpace,
  CreateSpaceRequest,
  UpdateSpaceRequest,
} from '../types'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api'

// 通用请求函数
async function request<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  })

  if (!response.ok) {
    const error = await response.json().catch(() => ({}))
    throw new Error(error.message || `HTTP ${response.status}`)
  }

  return response.json()
}

// ==================== Spaces API ====================

export async function getSpaces(): Promise<KnowledgeSpace[]> {
  return request<KnowledgeSpace[]>('/spaces')
}

export async function getSpace(spaceId: string): Promise<KnowledgeSpace> {
  return request<KnowledgeSpace>(`/spaces/${spaceId}`)
}

export async function createSpace(data: CreateSpaceRequest): Promise<KnowledgeSpace> {
  return request<KnowledgeSpace>('/spaces', {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export async function updateSpace(
  spaceId: string,
  data: UpdateSpaceRequest
): Promise<KnowledgeSpace> {
  return request<KnowledgeSpace>(`/spaces/${spaceId}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  })
}

export async function deleteSpace(
  spaceId: string,
  deleteDocuments = false
): Promise<void> {
  await request(`/spaces/${spaceId}?deleteDocuments=${deleteDocuments}`, {
    method: 'DELETE',
  })
}

export async function getSpaceDocuments(spaceId: string): Promise<Document[]> {
  return request<Document[]>(`/spaces/${spaceId}/documents`)
}

// ==================== Documents API ====================

export async function uploadDocument(
  file: File,
  spaceId?: string
): Promise<DocumentUploadResponse> {
  const formData = new FormData()
  formData.append('file', file)
  if (spaceId) {
    formData.append('space_id', spaceId)
  }

  const response = await fetch(`${API_BASE_URL}/documents/upload`, {
    method: 'POST',
    body: formData,
  })

  if (!response.ok) {
    const error = await response.json().catch(() => ({}))
    throw new Error(error.message || '上传失败')
  }

  return response.json()
}

export async function getDocuments(spaceId?: string): Promise<Document[]> {
  const params = spaceId ? `?space_id=${spaceId}` : ''
  return request<Document[]>(`/documents${params}`)
}

export async function getDocument(documentId: string): Promise<Document> {
  return request<Document>(`/documents/${documentId}`)
}

export async function getDocumentStatus(documentId: string): Promise<DocumentStatus> {
  return request<DocumentStatus>(`/documents/${documentId}/status`)
}

export async function deleteDocument(documentId: string): Promise<void> {
  await request(`/documents/${documentId}`, { method: 'DELETE' })
}

export async function moveDocument(
  documentId: string,
  targetSpaceId: string
): Promise<Document> {
  return request<Document>(`/documents/${documentId}/move`, {
    method: 'PUT',
    body: JSON.stringify({ target_space_id: targetSpaceId }),
  })
}

// ==================== Chat API ====================

export async function* streamChat(
  req: ChatRequest
): AsyncGenerator<string, void, unknown> {
  const response = await fetch(`${API_BASE_URL}/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(req),
  })

  if (!response.ok) {
    const error = await response.json().catch(() => ({}))
    throw new Error(error.message || '请求失败')
  }

  const reader = response.body?.getReader()
  if (!reader) throw new Error('无法读取响应流')

  const decoder = new TextDecoder()

  while (true) {
    const { done, value } = await reader.read()
    if (done) break

    const chunk = decoder.decode(value, { stream: true })
    const lines = chunk.split('\n')

    for (const line of lines) {
      if (line.startsWith('data: ')) {
        const data = line.slice(6)
        if (data === '[DONE]') return
        yield data
      }
    }
  }
}

export async function getChatHistory(
  sessionId: string,
  limit = 20
): Promise<ChatMessage[]> {
  return request<ChatMessage[]>(`/chat/history?session_id=${sessionId}&limit=${limit}`)
}

// ==================== Sessions API ====================

export async function getSessions(spaceId?: string): Promise<ChatSession[]> {
  const params = spaceId ? `?spaceId=${spaceId}` : ''
  return request<ChatSession[]>(`/sessions${params}`)
}

export async function getSession(sessionId: string): Promise<ChatSession & { messages: ChatMessage[] }> {
  return request<ChatSession & { messages: ChatMessage[] }>(`/sessions/${sessionId}`)
}

export async function deleteSession(sessionId: string): Promise<void> {
  await request(`/sessions/${sessionId}`, { method: 'DELETE' })
}

// ==================== Memory API ====================

export async function getMemorySummary(): Promise<MemorySummary> {
  return request<MemorySummary>('/memory/summary')
}

export async function getWorkingMemory(sessionId: string): Promise<WorkingMemory> {
  return request<WorkingMemory>(`/memory/working?sessionId=${sessionId}`)
}

export async function clearWorkingMemory(sessionId: string): Promise<void> {
  await request(`/memory/working?sessionId=${sessionId}`, { method: 'DELETE' })
}

export async function getEpisodicMemories(limit = 10): Promise<EpisodicMemory[]> {
  return request<EpisodicMemory[]>(`/memory/episodic?limit=${limit}`)
}

// ==================== Learning API ====================

export async function getLearningSessions(
  documentId?: string,
  limit = 10
): Promise<LearningSession[]> {
  const params = new URLSearchParams({ limit: String(limit) })
  if (documentId) params.append('documentId', documentId)
  return request<LearningSession[]>(`/learning/sessions?${params}`)
}

export async function getLearningSession(sessionId: string): Promise<LearningSession> {
  return request<LearningSession>(`/learning/sessions/${sessionId}`)
}

export async function getLearningReport(periodDays = 7): Promise<LearningReport> {
  return request<LearningReport>(`/learning/report?periodDays=${periodDays}`)
}

export async function getLearningRecommendations(
  documentId: string
): Promise<Recommendation[]> {
  return request<Recommendation[]>(`/learning/recommendations?documentId=${documentId}`)
}

// ==================== Report API ====================

export interface ReportStats {
  spaceId: string
  sessionCount: number
  messageCount: number
  lastActivity: string | null
}

export interface ReportTask {
  id: string
  spaceId: string
  status: 'pending' | 'processing' | 'completed' | 'failed'
  errorMessage: string | null
  createdAt: string
  completedAt: string | null
}

export interface SpaceLearningReport {
  id: string
  spaceId: string
  content: string
  messageCount: number
  updatedAt: string
}

export async function getReportStats(spaceId: string): Promise<ReportStats> {
  return request<ReportStats>(`/spaces/${spaceId}/report/stats`)
}

export async function generateReport(spaceId: string): Promise<ReportTask> {
  return request<ReportTask>(`/spaces/${spaceId}/report/generate`, {
    method: 'POST',
  })
}

export async function getReportTask(spaceId: string): Promise<ReportTask> {
  return request<ReportTask>(`/spaces/${spaceId}/report/task`)
}

export async function getSpaceReport(spaceId: string): Promise<SpaceLearningReport> {
  return request<SpaceLearningReport>(`/spaces/${spaceId}/report`)
}
