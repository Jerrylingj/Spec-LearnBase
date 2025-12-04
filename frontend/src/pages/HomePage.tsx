import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { observer } from 'mobx-react-lite'
import { MessageSquare, FolderOpen, Upload, ArrowRight } from 'lucide-react'
import { FileUpload } from '../components/document/FileUpload'
import { spaceStore } from '../stores/spaceStore'

const HomePage = observer(function HomePage() {
  const navigate = useNavigate()
  const [showUploadSuccess, setShowUploadSuccess] = useState(false)

  useEffect(() => {
    // 加载知识空间列表
    if (spaceStore.spaces.length === 0) {
      spaceStore.loadSpaces()
    }
  }, [])

  const handleUploadComplete = (_documentId: string) => {
    setShowUploadSuccess(true)
    // 刷新空间列表以更新文档数量
    spaceStore.loadSpaces()
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="text-center mb-8">
        <h2 className="text-2xl font-bold mb-2">欢迎使用PDF智能学习助手</h2>
        <p className="text-muted-foreground">
          上传PDF文档到知识空间，开始智能问答学习
        </p>
      </div>

      {/* 快捷入口 */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
        <button
          onClick={() => navigate('/chat')}
          className="flex items-center gap-4 p-6 border rounded-lg bg-card hover:bg-accent transition-colors text-left"
        >
          <div className="p-3 rounded-lg bg-primary/10">
            <MessageSquare className="w-6 h-6 text-primary" />
          </div>
          <div>
            <h3 className="font-semibold">开始问答</h3>
            <p className="text-sm text-muted-foreground">
              基于知识空间进行智能问答
            </p>
          </div>
          <ArrowRight className="w-5 h-5 ml-auto text-muted-foreground" />
        </button>

        <button
          onClick={() => navigate('/spaces')}
          className="flex items-center gap-4 p-6 border rounded-lg bg-card hover:bg-accent transition-colors text-left"
        >
          <div className="p-3 rounded-lg bg-primary/10">
            <FolderOpen className="w-6 h-6 text-primary" />
          </div>
          <div>
            <h3 className="font-semibold">知识空间</h3>
            <p className="text-sm text-muted-foreground">
              管理文档和知识分类
            </p>
          </div>
          <ArrowRight className="w-5 h-5 ml-auto text-muted-foreground" />
        </button>
      </div>

      {/* 知识空间概览 */}
      {spaceStore.spaces.length > 0 && (
        <div className="mb-8">
          <h3 className="text-lg font-semibold mb-4">知识空间</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {spaceStore.spaces.slice(0, 4).map((space) => (
              <button
                key={space.id}
                onClick={() => navigate(`/spaces/${space.id}`)}
                className="p-4 border rounded-lg bg-card hover:bg-accent transition-colors text-left"
              >
                <div className="text-2xl mb-2">{space.icon || '📁'}</div>
                <div className="font-medium truncate">{space.name}</div>
                <div className="text-xs text-muted-foreground">
                  {space.documentCount || 0} 文档
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 文件上传区域 */}
      <div className="mb-8">
        <div className="flex items-center gap-2 mb-4">
          <Upload className="w-5 h-5" />
          <h3 className="text-lg font-semibold">快速上传</h3>
          <span className="text-sm text-muted-foreground">（上传到默认空间）</span>
        </div>
        <FileUpload onUploadComplete={handleUploadComplete} />

        {showUploadSuccess && (
          <div className="mt-4 p-4 border rounded-lg bg-green-50 dark:bg-green-950 border-green-200 dark:border-green-800">
            <p className="text-green-800 dark:text-green-200 font-medium">
              ✓ 文档上传成功！
            </p>
            <div className="flex gap-4 mt-2">
              <button
                onClick={() => navigate('/chat')}
                className="text-sm text-primary hover:underline"
              >
                开始问答 →
              </button>
              <button
                onClick={() => {
                  setShowUploadSuccess(false)
                }}
                className="text-sm text-muted-foreground hover:underline"
              >
                继续上传
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 功能说明 */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-4 rounded-lg bg-card border">
          <h3 className="font-semibold mb-2">智能问答</h3>
          <p className="text-sm text-muted-foreground">
            基于知识空间进行自然语言问答
          </p>
        </div>
        <div className="p-4 rounded-lg bg-card border">
          <h3 className="font-semibold mb-2">知识空间</h3>
          <p className="text-sm text-muted-foreground">
            按主题组织文档，精准检索
          </p>
        </div>
        <div className="p-4 rounded-lg bg-card border">
          <h3 className="font-semibold mb-2">会话历史</h3>
          <p className="text-sm text-muted-foreground">
            保存对话记录，随时继续学习
          </p>
        </div>
      </div>
    </div>
  )
})

export default HomePage
