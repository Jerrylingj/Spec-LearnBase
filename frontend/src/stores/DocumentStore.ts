import { makeAutoObservable, runInAction } from 'mobx'
import type { Document, DocumentStatus } from '../types'
import * as api from '../services/api'

class DocumentStore {
  currentDocument: Document | null = null
  documentStatus: DocumentStatus | null = null
  isUploading = false
  isProcessing = false
  error: string | null = null

  constructor() {
    makeAutoObservable(this)
  }

  async uploadDocument(file: File, spaceId?: string) {
    this.isUploading = true
    this.error = null

    try {
      const response = await api.uploadDocument(file, spaceId)
      
      runInAction(() => {
        this.isUploading = false
        this.isProcessing = true
      })

      // 开始轮询状态
      await this.pollDocumentStatus(response.documentId)

      return response.documentId
    } catch (e) {
      runInAction(() => {
        this.isUploading = false
        this.error = e instanceof Error ? e.message : '上传失败'
      })
      throw e
    }
  }

  async pollDocumentStatus(documentId: string) {
    const maxAttempts = 120 // 最多等待2分钟
    let attempts = 0

    while (attempts < maxAttempts) {
      try {
        const status = await api.getDocumentStatus(documentId)
        
        runInAction(() => {
          this.documentStatus = status
        })

        if (status.status === 'ready') {
          // 获取完整文档信息
          const document = await api.getDocument(documentId)
          runInAction(() => {
            this.currentDocument = document
            this.isProcessing = false
          })
          return
        }

        if (status.status === 'error') {
          runInAction(() => {
            this.isProcessing = false
            this.error = status.message || '处理失败'
          })
          return
        }

        // 等待1秒后继续轮询
        await new Promise(resolve => setTimeout(resolve, 1000))
        attempts++
      } catch (e) {
        runInAction(() => {
          this.isProcessing = false
          this.error = e instanceof Error ? e.message : '获取状态失败'
        })
        return
      }
    }

    runInAction(() => {
      this.isProcessing = false
      this.error = '处理超时'
    })
  }

  async loadDocument(documentId: string) {
    try {
      const document = await api.getDocument(documentId)
      runInAction(() => {
        this.currentDocument = document
      })
    } catch (e) {
      runInAction(() => {
        this.error = e instanceof Error ? e.message : '加载文档失败'
      })
    }
  }

  async deleteDocument(documentId: string) {
    try {
      await api.deleteDocument(documentId)
      runInAction(() => {
        if (this.currentDocument?.id === documentId) {
          this.currentDocument = null
        }
      })
    } catch (e) {
      runInAction(() => {
        this.error = e instanceof Error ? e.message : '删除失败'
      })
    }
  }

  clearError() {
    this.error = null
  }

  reset() {
    this.currentDocument = null
    this.documentStatus = null
    this.isUploading = false
    this.isProcessing = false
    this.error = null
  }
}

export const documentStore = new DocumentStore()
