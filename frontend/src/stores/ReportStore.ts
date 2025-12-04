import { makeAutoObservable, runInAction } from 'mobx'
import {
  getReportStats,
  generateReport,
  getReportTask,
  getSpaceReport,
  type ReportStats,
  type ReportTask,
  type SpaceLearningReport,
} from '../services/api'

class ReportStore {
  // 状态
  stats: ReportStats | null = null
  task: ReportTask | null = null
  report: SpaceLearningReport | null = null
  
  // 加载状态
  isLoadingStats = false
  isLoadingTask = false
  isLoadingReport = false
  isGenerating = false
  
  // 错误状态
  error: string | null = null
  
  // 轮询相关
  private pollInterval: ReturnType<typeof setInterval> | null = null

  constructor() {
    makeAutoObservable(this)
  }

  // ==================== Actions ====================

  async loadStats(spaceId: string): Promise<void> {
    this.isLoadingStats = true
    this.error = null
    
    try {
      const stats = await getReportStats(spaceId)
      runInAction(() => {
        this.stats = stats
      })
    } catch (e) {
      runInAction(() => {
        this.error = e instanceof Error ? e.message : '加载统计失败'
      })
    } finally {
      runInAction(() => {
        this.isLoadingStats = false
      })
    }
  }

  async generateReport(spaceId: string): Promise<boolean> {
    this.isGenerating = true
    this.error = null
    
    try {
      const task = await generateReport(spaceId)
      runInAction(() => {
        this.task = task
      })
      
      // 开始轮询任务状态
      this.startPolling(spaceId)
      return true
    } catch (e) {
      runInAction(() => {
        this.error = e instanceof Error ? e.message : '生成报告失败'
        this.isGenerating = false
      })
      return false
    }
  }

  async loadTaskStatus(spaceId: string): Promise<void> {
    this.isLoadingTask = true
    
    try {
      const task = await getReportTask(spaceId)
      runInAction(() => {
        this.task = task
        
        // 如果任务完成或失败，停止轮询
        if (task.status === 'completed' || task.status === 'failed') {
          this.stopPolling()
          this.isGenerating = false
          
          // 如果完成，加载报告
          if (task.status === 'completed') {
            this.loadReport(spaceId)
          }
        }
      })
    } catch (e) {
      // 404 表示没有任务，不是错误
      runInAction(() => {
        this.task = null
      })
    } finally {
      runInAction(() => {
        this.isLoadingTask = false
      })
    }
  }

  async loadReport(spaceId: string): Promise<void> {
    this.isLoadingReport = true
    this.error = null
    
    try {
      const report = await getSpaceReport(spaceId)
      runInAction(() => {
        this.report = report
      })
    } catch (e) {
      // 404 表示没有报告，不是错误
      runInAction(() => {
        this.report = null
      })
    } finally {
      runInAction(() => {
        this.isLoadingReport = false
      })
    }
  }

  // ==================== Polling ====================

  startPolling(spaceId: string): void {
    this.stopPolling()
    
    this.pollInterval = setInterval(() => {
      this.loadTaskStatus(spaceId)
    }, 2000) // 每 2 秒轮询一次
  }

  stopPolling(): void {
    if (this.pollInterval) {
      clearInterval(this.pollInterval)
      this.pollInterval = null
    }
  }

  // ==================== Computed ====================

  get isTaskRunning(): boolean {
    return this.task?.status === 'pending' || this.task?.status === 'processing'
  }

  get hasReport(): boolean {
    return this.report !== null
  }

  get taskStatusText(): string {
    if (!this.task) return ''
    
    switch (this.task.status) {
      case 'pending':
        return '等待中...'
      case 'processing':
        return '生成中...'
      case 'completed':
        return '生成完成'
      case 'failed':
        return `生成失败: ${this.task.errorMessage || '未知错误'}`
      default:
        return ''
    }
  }

  // ==================== Reset ====================

  reset(): void {
    this.stopPolling()
    this.stats = null
    this.task = null
    this.report = null
    this.isLoadingStats = false
    this.isLoadingTask = false
    this.isLoadingReport = false
    this.isGenerating = false
    this.error = null
  }
}

// 导出单例
export const reportStore = new ReportStore()
