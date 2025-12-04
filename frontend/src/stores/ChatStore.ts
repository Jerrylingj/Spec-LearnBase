import { makeAutoObservable, runInAction } from 'mobx'
import type { ChatMessage, ChatSession, KnowledgeSpace, Source } from '../types'
import * as api from '../services/api'

// 默认知识空间 ID
const DEFAULT_SPACE_ID = '00000000-0000-0000-0000-000000000001'

interface StreamMetadata {
  sessionId: string
  session_id?: string
  expandedQueries?: string[]
  hypotheticalAnswer?: string
  sources?: Source[]
}

class ChatStore {
  messages: ChatMessage[] = []
  sessions: ChatSession[] = []
  sessionId: string | null = null
  documentId: string | null = null
  spaceId: string | null = DEFAULT_SPACE_ID  // 默认使用默认空间
  selectedSpace: KnowledgeSpace | null = null
  isLoading = false
  isStreaming = false
  isLoadingSessions = false
  error: string | null = null
  
  // 高级选项
  useHyde = true
  useMqe = true
  
  // 当前流式响应的元数据
  currentMetadata: StreamMetadata | null = null

  constructor() {
    makeAutoObservable(this)
  }

  setDocumentId(documentId: string) {
    if (this.documentId !== documentId) {
      this.documentId = documentId
      this.spaceId = null  // 清除空间ID
      this.messages = []
      this.sessionId = null
    }
  }

  setSpaceId(spaceId: string) {
    if (this.spaceId !== spaceId) {
      this.spaceId = spaceId
      this.documentId = null  // 清除文档ID
      this.messages = []
      this.sessionId = null
    }
  }

  setSelectedSpace(space: KnowledgeSpace | null) {
    this.selectedSpace = space
    if (space) {
      this.spaceId = space.id
      this.documentId = null
      this.messages = []
      this.sessionId = null
    } else {
      // 恢复默认空间
      this.spaceId = DEFAULT_SPACE_ID
    }
  }

  // 检查是否可以发送消息
  get canSendMessage(): boolean {
    return !!(this.spaceId || this.documentId)
  }

  setAdvancedOptions(useHyde: boolean, useMqe: boolean) {
    this.useHyde = useHyde
    this.useMqe = useMqe
  }

  async sendMessage(message: string) {
    // 必须指定 documentId 或 spaceId
    if ((!this.documentId && !this.spaceId) || this.isStreaming) return

    this.isStreaming = true
    this.error = null

    // 添加用户消息
    const userMessage: ChatMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      content: message,
      timestamp: new Date().toISOString(),
    }
    this.messages.push(userMessage)

    // 创建占位的助手消息
    const assistantMessage: ChatMessage = {
      id: crypto.randomUUID(),
      role: 'assistant',
      content: '',
      timestamp: new Date().toISOString(),
    }
    this.messages.push(assistantMessage)

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          documentId: this.documentId || undefined,
          spaceId: this.spaceId || undefined,
          sessionId: this.sessionId,
          message,
          useHyde: this.useHyde,
          useMqe: this.useMqe,
        }),
      })

      if (!response.ok) {
        throw new Error('请求失败')
      }

      const reader = response.body?.getReader()
      if (!reader) throw new Error('无法读取响应')

      const decoder = new TextDecoder()

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        const chunk = decoder.decode(value, { stream: true })
        const lines = chunk.split('\n')

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6)
            try {
              const parsed = JSON.parse(data)
              
              runInAction(() => {
                if (parsed.type === 'metadata') {
                  this.currentMetadata = parsed.data
                  // 后端发送 session_id（下划线格式）
                  this.sessionId = parsed.data.session_id || parsed.data.sessionId
                } else if (parsed.type === 'token') {
                  // 更新最后一条消息的内容
                  const lastMsg = this.messages[this.messages.length - 1]
                  if (lastMsg.role === 'assistant') {
                    lastMsg.content += parsed.data
                  }
                } else if (parsed.type === 'done') {
                  // 更新消息ID、会话ID和来源
                  const lastMsg = this.messages[this.messages.length - 1]
                  if (lastMsg.role === 'assistant') {
                    lastMsg.id = parsed.data.message_id
                    if (this.currentMetadata?.sources) {
                      lastMsg.sources = this.currentMetadata.sources
                    }
                  }
                  // 保存会话ID（从done消息获取）
                  if (parsed.data.session_id) {
                    this.sessionId = parsed.data.session_id
                  }
                } else if (parsed.type === 'error') {
                  this.error = parsed.data
                }
              })
            } catch {
              // 忽略解析错误
            }
          }
        }
      }
    } catch (e) {
      runInAction(() => {
        this.error = e instanceof Error ? e.message : '发送失败'
        // 移除失败的助手消息
        if (this.messages[this.messages.length - 1].role === 'assistant') {
          this.messages.pop()
        }
      })
    } finally {
      runInAction(() => {
        this.isStreaming = false
      })
    }
  }

  async loadHistory() {
    if (!this.sessionId) return

    this.isLoading = true
    try {
      const history = await api.getChatHistory(this.sessionId)
      runInAction(() => {
        this.messages = history
      })
    } catch (e) {
      runInAction(() => {
        this.error = e instanceof Error ? e.message : '加载历史失败'
      })
    } finally {
      runInAction(() => {
        this.isLoading = false
      })
    }
  }

  async loadSessions(spaceId?: string) {
    this.isLoadingSessions = true
    try {
      const sessions = await api.getSessions(spaceId)
      runInAction(() => {
        this.sessions = sessions
      })
    } catch (e) {
      runInAction(() => {
        this.error = e instanceof Error ? e.message : '加载会话列表失败'
      })
    } finally {
      runInAction(() => {
        this.isLoadingSessions = false
      })
    }
  }

  async loadSession(sessionId: string) {
    this.isLoading = true
    try {
      const session = await api.getSession(sessionId)
      runInAction(() => {
        this.sessionId = session.id
        this.spaceId = session.spaceId || null
        this.documentId = session.documentId || null
        // 映射消息字段：后端返回 createdAt，前端使用 timestamp
        this.messages = session.messages.map((msg: { id: string; role: string; content: string; sources?: Source[]; createdAt?: string }) => ({
          id: msg.id,
          role: msg.role as 'user' | 'assistant',
          content: msg.content,
          sources: msg.sources,
          timestamp: msg.createdAt || new Date().toISOString(),
        }))
      })
    } catch (e) {
      runInAction(() => {
        this.error = e instanceof Error ? e.message : '加载会话失败'
      })
    } finally {
      runInAction(() => {
        this.isLoading = false
      })
    }
  }

  async deleteSession(sessionId: string) {
    try {
      await api.deleteSession(sessionId)
      runInAction(() => {
        this.sessions = this.sessions.filter((s) => s.id !== sessionId)
        if (this.sessionId === sessionId) {
          this.reset()
        }
      })
    } catch (e) {
      runInAction(() => {
        this.error = e instanceof Error ? e.message : '删除会话失败'
      })
    }
  }

  async newSession() {
    // 如果当前有会话，刷新会话列表以显示刚才的对话
    const hadSession = this.sessionId !== null
    
    this.messages = []
    this.sessionId = null
    this.currentMetadata = null
    
    // 刷新会话列表以显示之前保存的会话
    if (hadSession) {
      await this.loadSessions(this.spaceId || undefined)
    }
  }

  clearError() {
    this.error = null
  }

  reset() {
    this.messages = []
    this.sessions = []
    this.sessionId = null
    this.documentId = null
    this.spaceId = null
    this.isLoading = false
    this.isStreaming = false
    this.isLoadingSessions = false
    this.error = null
    this.currentMetadata = null
  }
}

export const chatStore = new ChatStore()
