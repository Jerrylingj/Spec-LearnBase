import { observer } from 'mobx-react-lite'
import { Plus, FolderOpen } from 'lucide-react'
import type { KnowledgeSpace } from '../../types'
import { SpaceCard } from './SpaceCard'
import { Button } from '../ui/button'

interface SpaceListProps {
  spaces: KnowledgeSpace[]
  onSpaceClick?: (space: KnowledgeSpace) => void
  onCreateClick?: () => void
  onEditSpace?: (space: KnowledgeSpace) => void
  onDeleteSpace?: (space: KnowledgeSpace) => void
  isLoading?: boolean
}

export const SpaceList = observer(function SpaceList({
  spaces,
  onSpaceClick,
  onCreateClick,
  onEditSpace,
  onDeleteSpace,
  isLoading,
}: SpaceListProps) {
  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    )
  }

  if (spaces.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <FolderOpen className="h-16 w-16 text-muted-foreground/50 mb-4" />
        <h3 className="text-lg font-medium mb-2">还没有知识空间</h3>
        <p className="text-muted-foreground mb-4">
          创建一个知识空间来组织你的文档
        </p>
        <Button onClick={onCreateClick}>
          <Plus className="mr-2 h-4 w-4" />
          创建知识空间
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* 创建按钮 */}
      <div className="flex justify-end">
        <Button onClick={onCreateClick}>
          <Plus className="mr-2 h-4 w-4" />
          创建知识空间
        </Button>
      </div>

      {/* 空间网格 */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {spaces.map((space) => (
          <SpaceCard
            key={space.id}
            space={space}
            onClick={() => onSpaceClick?.(space)}
            onEdit={() => onEditSpace?.(space)}
            onDelete={() => onDeleteSpace?.(space)}
          />
        ))}
      </div>
    </div>
  )
})
