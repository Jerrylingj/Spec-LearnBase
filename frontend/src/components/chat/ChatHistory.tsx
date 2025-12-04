import { useEffect, useRef } from 'react'
import { observer } from 'mobx-react-lite'
import { Loader2 } from 'lucide-react'
import { chatStore } from '../../stores/ChatStore'
import { ChatMessage } from './ChatMessage'

export const ChatHistory = observer(function ChatHistory() {
  const containerRef = useRef<HTMLDivElement>(null)

  // 自动滚动到底部
  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight
    }
  }, [chatStore.messages.length])

  if (chatStore.messages.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center text-muted-foreground">
        <p>开始提问，与文档对话</p>
      </div>
    )
  }

  return (
    <div ref={containerRef} className="flex-1 overflow-y-auto p-4 space-y-4">
      {chatStore.messages.map((message) => (
        <ChatMessage key={message.id} message={message} />
      ))}

      {chatStore.isStreaming && (
        <div className="flex items-center gap-2 text-muted-foreground">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>正在思考...</span>
        </div>
      )}

      {chatStore.error && (
        <div className="p-3 bg-destructive/10 text-destructive rounded-lg text-sm">
          {chatStore.error}
        </div>
      )}
    </div>
  )
})

export default ChatHistory
