import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { observer } from 'mobx-react-lite'
import { ArrowLeft, Upload, FileText, Trash2, BarChart3 } from 'lucide-react'
import { spaceStore } from '../stores/spaceStore'
import { chatStore } from '../stores/ChatStore'
import { Button } from '../components/ui/button'
import { FileUpload } from '../components/document/FileUpload'
import type { Document } from '../types'
import * as api from '../services/api'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '../components/ui/alert-dialog'

const SpaceDetailPage = observer(function SpaceDetailPage() {
  const { spaceId } = useParams<{ spaceId: string }>()
  const navigate = useNavigate()
  const [documents, setDocuments] = useState<Document[]>([])
  const [isLoadingDocs, setIsLoadingDocs] = useState(false)
  const [showUpload, setShowUpload] = useState(false)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [docToDelete, setDocToDelete] = useState<Document | null>(null)

  useEffect(() => {
    if (spaceId) {
      spaceStore.loadSpace(spaceId)
      loadDocuments()
    }
  }, [spaceId])

  const loadDocuments = async () => {
    if (!spaceId) return
    setIsLoadingDocs(true)
    try {
      const docs = await api.getSpaceDocuments(spaceId)
      setDocuments(docs)
    } catch (e) {
      console.error('加载文档失败:', e)
    } finally {
      setIsLoadingDocs(false)
    }
  }

  const handleUploadComplete = async (_documentId: string) => {
    setShowUpload(false)
    await loadDocuments()
    // 刷新空间信息以更新文档数量
    if (spaceId) {
      spaceStore.loadSpace(spaceId)
    }
  }

  const handleDocumentClick = (doc: Document) => {
    chatStore.setDocumentId(doc.id)
    navigate('/chat')
  }

  const handleDeleteClick = (doc: Document) => {
    setDocToDelete(doc)
    setDeleteDialogOpen(true)
  }

  const handleConfirmDelete = async () => {
    if (docToDelete) {
      try {
        await api.deleteDocument(docToDelete.id)
        // 立即从本地状态移除
        setDocuments((prev) => prev.filter((d) => d.id !== docToDelete.id))
        // 刷新空间信息以更新文档数量
        if (spaceId) {
          spaceStore.loadSpace(spaceId)
        }
      } catch (e) {
        console.error('删除文档失败:', e)
      } finally {
        setDeleteDialogOpen(false)
        setDocToDelete(null)
      }
    }
  }

  const space = spaceStore.currentSpace

  if (spaceStore.isLoading && !space) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    )
  }

  if (!space) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">知识空间不存在</p>
        <Button variant="link" onClick={() => navigate('/spaces')}>
          返回空间列表
        </Button>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto">
      {/* 头部 */}
      <div className="mb-8">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate('/spaces')}
          className="mb-4"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          返回空间列表
        </Button>

        <div className="flex items-center gap-4">
          <span className="text-4xl">{space.icon || '📚'}</span>
          <div>
            <h1 className="text-3xl font-bold">{space.name}</h1>
            {space.description && (
              <p className="text-muted-foreground mt-1">{space.description}</p>
            )}
          </div>
        </div>
      </div>

      {/* 操作栏 */}
      <div className="flex justify-between items-center mb-6">
        <p className="text-muted-foreground">
          {space.documentCount} 个文档
        </p>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => navigate(`/spaces/${spaceId}/report`)}>
            <BarChart3 className="mr-2 h-4 w-4" />
            学习报告
          </Button>
          <Button onClick={() => setShowUpload(!showUpload)}>
            <Upload className="mr-2 h-4 w-4" />
            上传文档
          </Button>
        </div>
      </div>

      {/* 上传区域 */}
      {showUpload && (
        <div className="mb-6">
          <FileUpload
            onUploadComplete={handleUploadComplete}
            spaceId={spaceId}
          />
        </div>
      )}

      {/* 文档列表 */}
      {isLoadingDocs ? (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      ) : documents.length === 0 ? (
        <div className="text-center py-12 border rounded-lg bg-muted/20">
          <FileText className="h-12 w-12 text-muted-foreground/50 mx-auto mb-4" />
          <p className="text-muted-foreground mb-4">这个空间还没有文档</p>
          <Button onClick={() => setShowUpload(true)}>
            <Upload className="mr-2 h-4 w-4" />
            上传第一个文档
          </Button>
        </div>
      ) : (
        <div className="space-y-2">
          {documents.map((doc) => (
            <div
              key={doc.id}
              className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors"
            >
              <div
                className="flex items-center gap-3 cursor-pointer flex-1"
                onClick={() => handleDocumentClick(doc)}
              >
                <FileText className="h-5 w-5 text-muted-foreground" />
                <div>
                  <p className="font-medium">{doc.filename}</p>
                  <p className="text-sm text-muted-foreground">
                    {doc.chunkCount} 个分块 · {(doc.fileSize / 1024).toFixed(1)} KB
                  </p>
                </div>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={(e) => {
                  e.stopPropagation()
                  handleDeleteClick(doc)
                }}
              >
                <Trash2 className="h-4 w-4 text-muted-foreground hover:text-destructive" />
              </Button>
            </div>
          ))}
        </div>
      )}

      {/* 删除确认对话框 */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确认删除</AlertDialogTitle>
            <AlertDialogDescription>
              确定要删除文档 "{docToDelete?.filename}" 吗？此操作不可撤销。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmDelete}>
              删除
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
})

export default SpaceDetailPage
