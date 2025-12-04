import { observer } from 'mobx-react-lite'
import { FileText, MoreVertical, Pencil, Trash2 } from 'lucide-react'
import type { KnowledgeSpace } from '../../types'
import { Button } from '../ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu'

interface SpaceCardProps {
  space: KnowledgeSpace
  onClick?: () => void
  onEdit?: () => void
  onDelete?: () => void
}

export const SpaceCard = observer(function SpaceCard({
  space,
  onClick,
  onEdit,
  onDelete,
}: SpaceCardProps) {
  return (
    <div
      className="group relative rounded-lg border bg-card p-4 hover:border-primary/50 hover:shadow-md transition-all cursor-pointer"
      onClick={onClick}
    >
      {/* 图标和标题 */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <span className="text-3xl">{space.icon || '📚'}</span>
          <div>
            <h3 className="font-semibold text-lg">{space.name}</h3>
            {space.isDefault && (
              <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded">
                默认
              </span>
            )}
          </div>
        </div>

        {/* 操作菜单 */}
        {!space.isDefault && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
              <Button
                variant="ghost"
                size="icon"
                className="opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                onClick={(e) => {
                  e.stopPropagation()
                  onEdit?.()
                }}
              >
                <Pencil className="mr-2 h-4 w-4" />
                编辑
              </DropdownMenuItem>
              <DropdownMenuItem
                className="text-destructive"
                onClick={(e) => {
                  e.stopPropagation()
                  onDelete?.()
                }}
              >
                <Trash2 className="mr-2 h-4 w-4" />
                删除
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>

      {/* 描述 */}
      {space.description && (
        <p className="mt-2 text-sm text-muted-foreground line-clamp-2">
          {space.description}
        </p>
      )}

      {/* 文档数量 */}
      <div className="mt-4 flex items-center gap-1 text-sm text-muted-foreground">
        <FileText className="h-4 w-4" />
        <span>{space.documentCount} 个文档</span>
      </div>
    </div>
  )
})
