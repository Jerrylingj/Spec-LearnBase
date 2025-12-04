import { useState, useRef, useEffect } from 'react'
import { Send, Settings2 } from 'lucide-react'
import { observer } from 'mobx-react-lite'
import { chatStore } from '../../stores/ChatStore'

interface ChatInputProps {
  disabled?: boolean
}

export const ChatInput = observer(function ChatInput({ disabled }: ChatInputProps) {
  const [message, setMessage] = useState('')
  const [showOptions, setShowOptions] = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  // 自动调整高度
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
      textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`
    }
  }, [message])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!message.trim() || disabled || chatStore.isStreaming) return

    chatStore.sendMessage(message.trim())
    setMessage('')
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSubmit(e)
    }
  }

  return (
    <div className="border-t bg-card p-4">
      {/* 高级选项 */}
      {showOptions && (
        <div className="mb-3 p-3 bg-muted rounded-lg">
          <p className="text-sm font-medium mb-2">高级检索选项</p>
          <div className="flex gap-4">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={chatStore.useHyde}
                onChange={(e) => chatStore.setAdvancedOptions(e.target.checked, chatStore.useMqe)}
                className="rounded"
              />
              HyDE (假设文档嵌入)
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={chatStore.useMqe}
                onChange={(e) => chatStore.setAdvancedOptions(chatStore.useHyde, e.target.checked)}
                className="rounded"
              />
              MQE (多查询扩展)
            </label>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex gap-2">
        <button
          type="button"
          onClick={() => setShowOptions(!showOptions)}
          className={`p-2 rounded-lg transition-colors ${
            showOptions ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'
          }`}
          title="高级选项"
        >
          <Settings2 className="w-5 h-5" />
        </button>

        <div className="flex-1 relative">
          <textarea
            ref={textareaRef}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={disabled ? '请先上传文档' : '输入您的问题...'}
            disabled={disabled || chatStore.isStreaming}
            rows={1}
            className="w-full px-4 py-2 border rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50 disabled:cursor-not-allowed max-h-32"
          />
        </div>

        <button
          type="submit"
          disabled={!message.trim() || disabled || chatStore.isStreaming}
          className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          <Send className="w-5 h-5" />
        </button>
      </form>
    </div>
  )
})

export default ChatInput
