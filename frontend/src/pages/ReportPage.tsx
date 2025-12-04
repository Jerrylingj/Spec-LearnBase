import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { observer } from 'mobx-react-lite'
import { BarChart3, Loader2, ChevronDown, BookOpen } from 'lucide-react'
import { reportStore } from '../stores/ReportStore'
import { spaceStore } from '../stores/spaceStore'
import { ReportStatus } from '../components/report/ReportStatus'
import { ReportViewer } from '../components/report/ReportViewer'
import { ReportStats } from '../components/report/ReportStats'
import { Button } from '../components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../components/ui/dropdown-menu'

const ReportPage = observer(function ReportPage() {
  const { spaceId } = useParams<{ spaceId: string }>()
  const navigate = useNavigate()
  const [selectedSpaceId, setSelectedSpaceId] = useState<string | null>(spaceId || null)

  // 加载空间列表
  useEffect(() => {
    spaceStore.loadSpaces()
  }, [])

  // 当 URL 中的 spaceId 变化时更新选中状态
  useEffect(() => {
    if (spaceId) {
      setSelectedSpaceId(spaceId)
    }
  }, [spaceId])

  // 加载数据
  useEffect(() => {
    if (selectedSpaceId) {
      reportStore.loadStats(selectedSpaceId)
      reportStore.loadTaskStatus(selectedSpaceId)
      reportStore.loadReport(selectedSpaceId)
    } else {
      reportStore.reset()
    }

    return () => {
      reportStore.reset()
    }
  }, [selectedSpaceId])

  // 选择空间
  const handleSelectSpace = (id: string) => {
    setSelectedSpaceId(id)
    navigate(`/spaces/${id}/report`)
  }

  // 生成报告
  const handleGenerate = () => {
    if (selectedSpaceId) {
      reportStore.generateReport(selectedSpaceId)
    }
  }

  // 重试
  const handleRetry = () => {
    if (selectedSpaceId) {
      reportStore.generateReport(selectedSpaceId)
    }
  }

  const { stats, task, report, isLoadingStats, isLoadingReport, isGenerating, error } = reportStore
  const { spaces, isLoading: isLoadingSpaces } = spaceStore
  const selectedSpace = spaces.find(s => s.id === selectedSpaceId)

  // 加载中状态
  if (isLoadingSpaces && spaces.length === 0) {
    return (
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto">
      {/* 页面标题 + 空间选择器 */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <BarChart3 className="w-6 h-6" />
          <h2 className="text-xl font-bold">学习报告</h2>
        </div>
        
        {/* 空间选择器 */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" className="min-w-[200px] justify-between">
              {selectedSpace ? (
                <span className="flex items-center gap-2">
                  <span>{selectedSpace.icon || '📚'}</span>
                  <span className="truncate">{selectedSpace.name}</span>
                </span>
              ) : (
                <span className="text-muted-foreground">选择知识空间</span>
              )}
              <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-[200px]">
            {spaces.length === 0 ? (
              <div className="px-2 py-4 text-center text-sm text-muted-foreground">
                暂无知识空间
              </div>
            ) : (
              spaces.map((space) => (
                <DropdownMenuItem
                  key={space.id}
                  onClick={() => handleSelectSpace(space.id)}
                  className="cursor-pointer"
                >
                  <span className="mr-2">{space.icon || '📚'}</span>
                  <span className="truncate">{space.name}</span>
                </DropdownMenuItem>
              ))
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* 未选择空间时的提示 */}
      {!selectedSpaceId ? (
        <div className="border rounded-lg bg-card p-12 text-center">
          <BookOpen className="w-16 h-16 mx-auto mb-4 text-muted-foreground opacity-50" />
          <h3 className="text-lg font-medium mb-2">请选择知识空间</h3>
          <p className="text-muted-foreground mb-4">
            从右上角的下拉菜单中选择一个知识空间，查看该空间的学习报告
          </p>
          {spaces.length === 0 && (
            <Button variant="outline" onClick={() => navigate('/spaces')}>
              前往创建知识空间
            </Button>
          )}
        </div>
      ) : (
        <>
          {/* 错误提示 */}
          {error && (
            <div className="mb-6 p-4 bg-red-50 dark:bg-red-950/30 rounded-lg border border-red-200 dark:border-red-800">
              <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
            </div>
          )}

          {/* 轻量统计卡片 */}
          <div className="mb-6">
            <ReportStats stats={stats} isLoading={isLoadingStats} />
          </div>

          {/* 任务状态 */}
          <div className="mb-6">
            <ReportStatus
              task={task}
              isGenerating={isGenerating}
              onGenerate={handleGenerate}
              onRetry={handleRetry}
            />
          </div>

          {/* 报告内容 */}
          {isLoadingReport && !report ? (
            <div className="flex items-center justify-center py-20 border rounded-lg bg-card">
              <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
            </div>
          ) : report ? (
            <div className="border rounded-lg bg-card p-6">
              <ReportViewer report={report} />
            </div>
          ) : (
            <div className="border rounded-lg bg-card p-8 text-center">
              <BarChart3 className="w-16 h-16 mx-auto mb-4 text-muted-foreground opacity-50" />
              <h3 className="text-lg font-medium mb-2">暂无学习报告</h3>
              <p className="text-muted-foreground">
                点击上方"生成学习报告"按钮，AI 将分析您的学习记录并生成报告
              </p>
            </div>
          )}
        </>
      )}
    </div>
  )
})

export default ReportPage
