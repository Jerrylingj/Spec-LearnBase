import { useEffect, useState } from 'react'
import { observer } from 'mobx-react-lite'
import { MessageSquare, Plus, PanelLeftClose, PanelLeft, History } from 'lucide-react'
import { chatStore } from '../stores/ChatStore'
import { spaceStore } from '../stores/spaceStore'
import { ChatHistory } from '../components/chat/ChatHistory'
import { ChatInput } from '../components/chat/ChatInput'
import { SpaceSelector } from '../components/chat/SpaceSelector'
import { SessionList } from '../components/chat/SessionList'

const ChatPage = observer(function ChatPage() {
  const [showSidebar, setShowSidebar] = useState(true)

  // 初始化时加载空间列表
  useEffect(() => {
    if (spaceStore.spaces.length === 0) {
      spaceStore.loadSpaces()
    }
    // 加载会话列表
    chatStore.loadSessions()
  }, [])

  const handleNewSession = async () => {
    await chatStore.newSession()
  }

  return (
    <div className="flex h-[calc(100vh-8rem)] gap-4">
      {/* 侧边栏 - 会话列表 */}
      {showSidebar && (
        <div className="w-72 flex-shrink-0 border rounded-lg bg-card flex flex-col">
          <div className="flex items-center justify-between p-3 border-b">
            <div className="flex items-center gap-2 text-sm font-medium">
              <History className="w-4 h-4" />
              历史会话
            </div>
            <button
              onClick={() => setShowSidebar(false)}
              className="p-1 hover:bg-accent rounded transition-colors"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto">
            <SessionList />
          </div>
        </div>
      )}

      {/* 主聊天区域 */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* 头部 */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-4">
            {!showSidebar && (
              <button
                onClick={() => setShowSidebar(true)}
                className="p-2 hover:bg-accent rounded-lg transition-colors"
                title="显示会话列表"
              >
                <PanelLeft className="w-5 h-5" />
              </button>
            )}
            <div className="flex items-center gap-2">
              <MessageSquare className="w-6 h-6" />
              <h2 className="text-xl font-bold">智能问答</h2>
            </div>
            <SpaceSelector />
          </div>

          <button
            onClick={handleNewSession}
            className="flex items-center gap-2 px-3 py-1.5 text-sm rounded-lg border hover:bg-accent transition-colors"
          >
            <Plus className="w-4 h-4" />
            新对话
          </button>
        </div>

        {/* 聊天区域 */}
        <div className="border rounded-lg bg-card flex-1 flex flex-col min-h-0">
          <ChatHistory />
          <ChatInput />
        </div>
      </div>
    </div>
  )
})

export default ChatPage
