import { useEffect, useState, useRef } from 'react'
import { observer } from 'mobx-react-lite'
import { FolderOpen, X, ChevronDown, Lock } from 'lucide-react'
import { spaceStore } from '../../stores/spaceStore'
import { chatStore } from '../../stores/ChatStore'
import type { KnowledgeSpace } from '../../types'

export const SpaceSelector = observer(function SpaceSelector() {
  const [isOpen, setIsOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    // 加载空间列表
    if (spaceStore.spaces.length === 0) {
      spaceStore.loadSpaces()
    }
  }, [])

  useEffect(() => {
    // 点击外部关闭下拉
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleSelectSpace = (space: KnowledgeSpace) => {
    // 如果已有对话，禁止切换
    if (hasConversation) return
    chatStore.setSelectedSpace(space)
    setIsOpen(false)
  }

  const handleClearSpace = () => {
    // 如果已有对话，禁止清除
    if (hasConversation) return
    chatStore.setSelectedSpace(null)
  }

  const selectedSpace = chatStore.selectedSpace
  const defaultSpace = spaceStore.defaultSpace

  // 检查是否已有对话（有消息或有会话ID）
  const hasConversation = chatStore.messages.length > 0 || chatStore.sessionId !== null

  // 显示的空间名称
  const displayName = selectedSpace?.name || defaultSpace?.name || '默认空间'
  const isDefault = !selectedSpace || selectedSpace.id === defaultSpace?.id

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => !hasConversation && setIsOpen(!isOpen)}
        className={`flex items-center gap-2 px-3 py-1.5 text-sm rounded-lg border bg-background transition-colors ${
          hasConversation ? 'cursor-not-allowed opacity-70' : 'hover:bg-accent'
        }`}
        title={hasConversation ? '当前会话已绑定知识库，请新建对话后切换' : '选择知识空间'}
      >
        {hasConversation ? (
          <Lock className="w-4 h-4 text-muted-foreground" />
        ) : (
          <FolderOpen className="w-4 h-4 text-muted-foreground" />
        )}
        <span className={isDefault ? 'text-muted-foreground' : 'text-foreground'}>
          {displayName}
        </span>
        {selectedSpace && !isDefault && !hasConversation && (
          <button
            onClick={(e) => {
              e.stopPropagation()
              handleClearSpace()
            }}
            className="ml-1 p-0.5 hover:bg-muted rounded"
          >
            <X className="w-3 h-3" />
          </button>
        )}
        {!hasConversation && (
          <ChevronDown className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
        )}
      </button>

      {isOpen && (
        <div className="absolute top-full left-0 mt-1 w-64 bg-popover border rounded-lg shadow-lg z-50 max-h-64 overflow-y-auto">
          <div className="p-2">
            <div className="text-xs text-muted-foreground px-2 py-1 mb-1">
              选择知识空间
            </div>
            {spaceStore.spaces.map((space) => (
              <button
                key={space.id}
                onClick={() => handleSelectSpace(space)}
                className={`w-full flex items-center gap-2 px-2 py-2 rounded-md text-left hover:bg-accent transition-colors ${
                  selectedSpace?.id === space.id ? 'bg-accent' : ''
                }`}
              >
                <span className="text-lg">{space.icon || '📁'}</span>
                <div className="flex-1 min-w-0">
                  <div className="font-medium truncate">{space.name}</div>
                  {space.isDefault && (
                    <div className="text-xs text-muted-foreground">默认空间</div>
                  )}
                </div>
                <span className="text-xs text-muted-foreground">
                  {space.documentCount || 0} 文档
                </span>
              </button>
            ))}
            {spaceStore.spaces.length === 0 && (
              <div className="text-sm text-muted-foreground text-center py-4">
                暂无知识空间
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
})
