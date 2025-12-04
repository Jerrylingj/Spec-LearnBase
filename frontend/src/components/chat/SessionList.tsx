import { useEffect, useState } from 'react'
import { observer } from 'mobx-react-lite'
import { MessageSquare, Trash2, Clock } from 'lucide-react'
import { chatStore } from '../../stores/ChatStore'
import type { ChatSession } from '../../types'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '../ui/alert-dialog'

interface SessionItemProps {
  session: ChatSession
  isActive: boolean
  onSelect: () => void
  onDelete: () => void
}

const SessionItem = ({ session, isActive, onSelect, onDelete }: SessionItemProps) => {
  const formatTime = (dateStr: string) => {
    const date = new Date(dateStr)
    const now = new Date()
    
    // 计算时间差（毫秒）
    const diffMs = now.getTime() - date.getTime()
    const diffMinutes = Math.floor(diffMs / (1000 * 60))
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60))
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))

    // 1分钟内
    if (diffMinutes < 1) {
      return '刚刚'
    }
    // 1小时内
    if (diffMinutes < 60) {
      return `${diffMinutes}分钟前`
    }
    // 今天内
    if (diffHours < 24 && date.getDate() === now.getDate()) {
      return `${diffHours}小时前`
    }
    // 昨天
    if (diffDays === 1 || (diffDays === 0 && date.getDate() !== now.getDate())) {
      return '昨天 ' + date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
    }
    // 7天内
    if (diffDays < 7) {
      return `${diffDays}天前`
    }
    // 更早
    return date.toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' })
  }

  return (
    <div
      onClick={onSelect}
      className={`group flex items-center gap-3 px-3 py-2 rounded-lg cursor-pointer transition-colors ${
        isActive ? 'bg-accent' : 'hover:bg-accent/50'
      }`}
    >
      <MessageSquare className="w-4 h-4 text-muted-foreground flex-shrink-0" />
      <div className="flex-1 min-w-0">
        <div className="text-sm font-medium truncate">
          {session.title || '新会话'}
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Clock className="w-3 h-3" />
          <span>{formatTime(session.updatedAt)}</span>
          {session.messageCount > 0 && (
            <span>· {session.messageCount} 条消息</span>
          )}
        </div>
      </div>
      <button
        onClick={(e) => {
          e.stopPropagation()
          onDelete()
        }}
        className="opacity-0 group-hover:opacity-100 p-1 hover:bg-destructive/10 rounded transition-opacity"
      >
        <Trash2 className="w-4 h-4 text-destructive" />
      </button>
    </div>
  )
}

export const SessionList = observer(function SessionList() {
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [sessionToDelete, setSessionToDelete] = useState<string | null>(null)

  useEffect(() => {
    chatStore.loadSessions()
  }, [])

  const handleSelectSession = async (session: ChatSession) => {
    await chatStore.loadSession(session.id)
  }

  const handleDeleteClick = (sessionId: string) => {
    setSessionToDelete(sessionId)
    setDeleteDialogOpen(true)
  }

  const handleConfirmDelete = async () => {
    if (sessionToDelete) {
      await chatStore.deleteSession(sessionToDelete)
      // 删除后刷新会话列表
      await chatStore.loadSessions()
    }
    setDeleteDialogOpen(false)
    setSessionToDelete(null)
  }

  if (chatStore.isLoadingSessions) {
    return (
      <div className="p-4">
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <div key={i} className="animate-pulse">
              <div className="h-12 bg-muted rounded-lg" />
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (chatStore.sessions.length === 0) {
    return (
      <div className="p-4 text-center text-muted-foreground">
        <MessageSquare className="w-8 h-8 mx-auto mb-2 opacity-50" />
        <p className="text-sm">暂无会话记录</p>
        <p className="text-xs mt-1">开始提问后会自动保存</p>
      </div>
    )
  }

  return (
    <>
      <div className="p-2 space-y-1">
        {chatStore.sessions.map((session) => (
          <SessionItem
            key={session.id}
            session={session}
            isActive={chatStore.sessionId === session.id}
            onSelect={() => handleSelectSession(session)}
            onDelete={() => handleDeleteClick(session.id)}
          />
        ))}
      </div>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确认删除</AlertDialogTitle>
            <AlertDialogDescription>
              确定要删除这个会话吗？此操作无法撤销。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              删除
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
})
