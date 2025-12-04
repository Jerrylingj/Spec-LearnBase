import { observer } from 'mobx-react-lite'
import { Calendar, MessageSquare, Clock } from 'lucide-react'
import type { ReportStats as ReportStatsType } from '../../services/api'

interface ReportStatsProps {
  stats: ReportStatsType | null
  isLoading: boolean
}

export const ReportStats = observer(function ReportStats({
  stats,
  isLoading,
}: ReportStatsProps) {
  if (isLoading && !stats) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="border rounded-lg bg-card p-4 animate-pulse">
            <div className="h-4 w-20 bg-muted rounded mb-2" />
            <div className="h-8 w-16 bg-muted rounded" />
          </div>
        ))}
      </div>
    )
  }

  if (!stats) {
    return null
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {/* 会话数 */}
      <div className="border rounded-lg bg-card p-4 hover:shadow-sm transition-shadow">
        <div className="flex items-center gap-2 text-muted-foreground mb-2">
          <Calendar className="w-4 h-4" />
          <span className="text-sm">学习会话</span>
        </div>
        <p className="text-2xl font-bold">{stats.sessionCount}</p>
        <p className="text-xs text-muted-foreground mt-1">
          累计学习会话数
        </p>
      </div>

      {/* 消息数 */}
      <div className="border rounded-lg bg-card p-4 hover:shadow-sm transition-shadow">
        <div className="flex items-center gap-2 text-muted-foreground mb-2">
          <MessageSquare className="w-4 h-4" />
          <span className="text-sm">问答消息</span>
        </div>
        <p className="text-2xl font-bold">{stats.messageCount}</p>
        <p className="text-xs text-muted-foreground mt-1">
          累计问答消息数
        </p>
      </div>

      {/* 最后活跃 */}
      <div className="border rounded-lg bg-card p-4 hover:shadow-sm transition-shadow">
        <div className="flex items-center gap-2 text-muted-foreground mb-2">
          <Clock className="w-4 h-4" />
          <span className="text-sm">最后活跃</span>
        </div>
        <p className="text-lg font-medium">
          {stats.lastActivity
            ? formatRelativeTime(new Date(stats.lastActivity))
            : '暂无记录'}
        </p>
        {stats.lastActivity && (
          <p className="text-xs text-muted-foreground mt-1">
            {new Date(stats.lastActivity).toLocaleString()}
          </p>
        )}
      </div>
    </div>
  )
})

/**
 * 格式化相对时间
 */
function formatRelativeTime(date: Date): string {
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMins = Math.floor(diffMs / (1000 * 60))
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60))
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))

  if (diffMins < 1) {
    return '刚刚'
  } else if (diffMins < 60) {
    return `${diffMins} 分钟前`
  } else if (diffHours < 24) {
    return `${diffHours} 小时前`
  } else if (diffDays < 7) {
    return `${diffDays} 天前`
  } else {
    return date.toLocaleDateString()
  }
}
