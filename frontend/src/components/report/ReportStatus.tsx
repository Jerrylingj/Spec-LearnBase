import { observer } from 'mobx-react-lite'
import { Loader2, CheckCircle, XCircle, RefreshCw } from 'lucide-react'
import { Button } from '../ui/button'
import type { ReportTask } from '../../services/api'

interface ReportStatusProps {
  task: ReportTask | null
  isGenerating: boolean
  onGenerate: () => void
  onRetry: () => void
}

export const ReportStatus = observer(function ReportStatus({
  task,
  isGenerating,
  onGenerate,
  onRetry,
}: ReportStatusProps) {
  // 没有任务记录
  if (!task) {
    return (
      <div className="flex items-center gap-4 p-4 bg-muted/50 rounded-lg">
        <div className="flex-1">
          <p className="text-sm text-muted-foreground">
            尚未生成学习报告
          </p>
        </div>
        <Button onClick={onGenerate} disabled={isGenerating}>
          {isGenerating ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              生成中...
            </>
          ) : (
            '生成学习报告'
          )}
        </Button>
      </div>
    )
  }

  // 根据状态渲染
  switch (task.status) {
    case 'pending':
    case 'processing':
      return (
        <div className="flex items-center gap-4 p-4 bg-blue-50 dark:bg-blue-950/30 rounded-lg border border-blue-200 dark:border-blue-800">
          <Loader2 className="h-5 w-5 animate-spin text-blue-500" />
          <div className="flex-1">
            <p className="text-sm font-medium text-blue-700 dark:text-blue-300">
              {task.status === 'pending' ? '等待生成...' : '正在生成报告...'}
            </p>
            <p className="text-xs text-blue-600 dark:text-blue-400">
              这可能需要 30-60 秒，请耐心等待
            </p>
          </div>
        </div>
      )

    case 'completed':
      return (
        <div className="flex items-center gap-4 p-4 bg-green-50 dark:bg-green-950/30 rounded-lg border border-green-200 dark:border-green-800">
          <CheckCircle className="h-5 w-5 text-green-500" />
          <div className="flex-1">
            <p className="text-sm font-medium text-green-700 dark:text-green-300">
              报告生成完成
            </p>
            {task.completedAt && (
              <p className="text-xs text-green-600 dark:text-green-400">
                完成时间: {new Date(task.completedAt).toLocaleString()}
              </p>
            )}
          </div>
          <Button variant="outline" size="sm" onClick={onGenerate} disabled={isGenerating}>
            <RefreshCw className="mr-2 h-4 w-4" />
            重新生成
          </Button>
        </div>
      )

    case 'failed':
      return (
        <div className="flex items-center gap-4 p-4 bg-red-50 dark:bg-red-950/30 rounded-lg border border-red-200 dark:border-red-800">
          <XCircle className="h-5 w-5 text-red-500" />
          <div className="flex-1">
            <p className="text-sm font-medium text-red-700 dark:text-red-300">
              报告生成失败
            </p>
            {task.errorMessage && (
              <p className="text-xs text-red-600 dark:text-red-400">
                错误: {task.errorMessage}
              </p>
            )}
          </div>
          <Button variant="outline" size="sm" onClick={onRetry} disabled={isGenerating}>
            <RefreshCw className="mr-2 h-4 w-4" />
            重试
          </Button>
        </div>
      )

    default:
      return null
  }
})
