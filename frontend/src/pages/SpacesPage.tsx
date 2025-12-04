import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { observer } from 'mobx-react-lite'
import { SpaceList, CreateSpaceDialog } from '../components/spaces'
import { spaceStore } from '../stores/spaceStore'
import type { KnowledgeSpace } from '../types'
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

const SpacesPage = observer(function SpacesPage() {
  const navigate = useNavigate()
  const [createDialogOpen, setCreateDialogOpen] = useState(false)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [spaceToDelete, setSpaceToDelete] = useState<KnowledgeSpace | null>(null)

  useEffect(() => {
    spaceStore.loadSpaces()
  }, [])

  const handleSpaceClick = (space: KnowledgeSpace) => {
    navigate(`/spaces/${space.id}`)
  }

  const handleCreateSpace = async (data: {
    name: string
    description?: string
    icon?: string
  }) => {
    const space = await spaceStore.createSpace(data)
    if (space) {
      setCreateDialogOpen(false)
      navigate(`/spaces/${space.id}`)
    }
  }

  const handleDeleteClick = (space: KnowledgeSpace) => {
    setSpaceToDelete(space)
    setDeleteDialogOpen(true)
  }

  const handleConfirmDelete = async () => {
    if (spaceToDelete) {
      await spaceStore.deleteSpace(spaceToDelete.id)
      setDeleteDialogOpen(false)
      setSpaceToDelete(null)
    }
  }

  return (
    <div className="max-w-6xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">知识空间</h1>
        <p className="text-muted-foreground">
          创建和管理你的知识空间，将相关文档组织在一起
        </p>
      </div>

      <SpaceList
        spaces={spaceStore.spaces}
        isLoading={spaceStore.isLoading}
        onSpaceClick={handleSpaceClick}
        onCreateClick={() => setCreateDialogOpen(true)}
        onDeleteSpace={handleDeleteClick}
      />

      {/* 创建对话框 */}
      <CreateSpaceDialog
        open={createDialogOpen}
        onOpenChange={setCreateDialogOpen}
        onSubmit={handleCreateSpace}
        isLoading={spaceStore.isLoading}
      />

      {/* 删除确认对话框 */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确认删除</AlertDialogTitle>
            <AlertDialogDescription>
              确定要删除知识空间 "{spaceToDelete?.name}" 吗？
              空间内的文档将被移动到默认空间。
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

export default SpacesPage
