import { useMemo, useEffect, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import rehypeSlug from 'rehype-slug'
import { Clock, FileText, List } from 'lucide-react'
import { cn } from '../../lib/utils'
import type { SpaceLearningReport } from '../../services/api'

interface ReportViewerProps {
  report: SpaceLearningReport
  className?: string
}

interface TocItem {
  id: string
  text: string
  level: number
}

export function ReportViewer({ report, className }: ReportViewerProps) {
  const [activeId, setActiveId] = useState<string>('')
  const [showToc, setShowToc] = useState(true)

  // 从 Markdown 内容提取目录
  const toc = useMemo(() => {
    const items: TocItem[] = []
    const lines = report.content.split('\n')
    
    for (const line of lines) {
      const match = line.match(/^(#{1,3})\s+(.+)$/)
      if (match) {
        const level = match[1].length
        const text = match[2].trim()
        // 生成 slug（与 rehype-slug 保持一致）
        const id = text
          .toLowerCase()
          .replace(/[^\w\u4e00-\u9fa5]+/g, '-')
          .replace(/^-+|-+$/g, '')
        items.push({ id, text, level })
      }
    }
    
    return items
  }, [report.content])

  // 监听滚动更新当前活跃标题
  useEffect(() => {
    const handleScroll = () => {
      const headings = document.querySelectorAll('.report-content h1, .report-content h2, .report-content h3')
      let currentId = ''
      
      for (const heading of headings) {
        const rect = heading.getBoundingClientRect()
        if (rect.top <= 100) {
          currentId = heading.id
        }
      }
      
      setActiveId(currentId)
    }

    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  // 点击目录项滚动到对应位置
  const scrollToHeading = (id: string) => {
    const element = document.getElementById(id)
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  return (
    <div className={cn('flex gap-6', className)}>
      {/* 目录导航 */}
      {showToc && toc.length > 0 && (
        <aside className="hidden lg:block w-64 shrink-0">
          <div className="sticky top-4 p-4 bg-muted/30 rounded-lg border">
            <div className="flex items-center gap-2 mb-3 pb-2 border-b">
              <List className="h-4 w-4" />
              <span className="text-sm font-medium">目录</span>
            </div>
            <nav className="space-y-1">
              {toc.map((item) => (
                <button
                  key={item.id}
                  onClick={() => scrollToHeading(item.id)}
                  className={cn(
                    'block w-full text-left text-sm py-1 px-2 rounded transition-colors',
                    'hover:bg-muted',
                    item.level === 1 && 'font-medium',
                    item.level === 2 && 'pl-4',
                    item.level === 3 && 'pl-6 text-muted-foreground',
                    activeId === item.id && 'bg-primary/10 text-primary'
                  )}
                >
                  {item.text}
                </button>
              ))}
            </nav>
          </div>
        </aside>
      )}

      {/* 报告内容 */}
      <div className="flex-1 min-w-0">
        {/* 元信息 */}
        <div className="flex items-center gap-4 mb-6 text-sm text-muted-foreground">
          <div className="flex items-center gap-1">
            <Clock className="h-4 w-4" />
            <span>上次更新: {new Date(report.updatedAt).toLocaleString()}</span>
          </div>
          <div className="flex items-center gap-1">
            <FileText className="h-4 w-4" />
            <span>分析消息数: {report.messageCount}</span>
          </div>
          <button
            onClick={() => setShowToc(!showToc)}
            className="lg:hidden flex items-center gap-1 hover:text-foreground"
          >
            <List className="h-4 w-4" />
            <span>{showToc ? '隐藏目录' : '显示目录'}</span>
          </button>
        </div>

        {/* Markdown 渲染 */}
        <article className="report-content prose prose-slate dark:prose-invert max-w-none">
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            rehypePlugins={[rehypeSlug]}
            components={{
              // 自定义标题样式
              h1: ({ children, ...props }) => (
                <h1 className="text-2xl font-bold mt-8 mb-4 pb-2 border-b" {...props}>
                  {children}
                </h1>
              ),
              h2: ({ children, ...props }) => (
                <h2 className="text-xl font-semibold mt-6 mb-3" {...props}>
                  {children}
                </h2>
              ),
              h3: ({ children, ...props }) => (
                <h3 className="text-lg font-medium mt-4 mb-2" {...props}>
                  {children}
                </h3>
              ),
              // 自定义列表样式
              ul: ({ children, ...props }) => (
                <ul className="list-disc list-inside space-y-1 my-3" {...props}>
                  {children}
                </ul>
              ),
              ol: ({ children, ...props }) => (
                <ol className="list-decimal list-inside space-y-1 my-3" {...props}>
                  {children}
                </ol>
              ),
              // 自定义段落样式
              p: ({ children, ...props }) => (
                <p className="my-2 leading-relaxed" {...props}>
                  {children}
                </p>
              ),
              // 自定义代码块样式
              code: ({ className, children, ...props }) => {
                const isInline = !className
                return isInline ? (
                  <code className="px-1.5 py-0.5 bg-muted rounded text-sm" {...props}>
                    {children}
                  </code>
                ) : (
                  <code className={cn('block p-4 bg-muted rounded-lg overflow-x-auto', className)} {...props}>
                    {children}
                  </code>
                )
              },
              // 自定义引用样式
              blockquote: ({ children, ...props }) => (
                <blockquote className="border-l-4 border-primary/30 pl-4 italic my-4 text-muted-foreground" {...props}>
                  {children}
                </blockquote>
              ),
            }}
          >
            {report.content}
          </ReactMarkdown>
        </article>
      </div>
    </div>
  )
}
