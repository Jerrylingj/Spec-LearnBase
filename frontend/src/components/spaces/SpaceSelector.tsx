import { observer } from 'mobx-react-lite'
import { FolderOpen } from 'lucide-react'
import type { KnowledgeSpace } from '../../types'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select'

interface SpaceSelectorProps {
  spaces: KnowledgeSpace[]
  selectedSpaceId?: string | null
  onSelect: (spaceId: string | null) => void
  showAllOption?: boolean
  placeholder?: string
  className?: string
}

export const SpaceSelector = observer(function SpaceSelector({
  spaces,
  selectedSpaceId,
  onSelect,
  showAllOption = true,
  placeholder = '选择知识空间',
  className,
}: SpaceSelectorProps) {
  const selectedSpace = selectedSpaceId
    ? spaces.find((s) => s.id === selectedSpaceId)
    : null

  return (
    <Select
      value={selectedSpaceId || 'all'}
      onValueChange={(value) => onSelect(value === 'all' ? null : value)}
    >
      <SelectTrigger className={className}>
        <SelectValue placeholder={placeholder}>
          {selectedSpace ? (
            <span className="flex items-center gap-2">
              <span>{selectedSpace.icon || '📚'}</span>
              <span>{selectedSpace.name}</span>
            </span>
          ) : showAllOption ? (
            <span className="flex items-center gap-2">
              <FolderOpen className="h-4 w-4" />
              <span>全部空间</span>
            </span>
          ) : (
            placeholder
          )}
        </SelectValue>
      </SelectTrigger>
      <SelectContent>
        {showAllOption && (
          <SelectItem value="all">
            <span className="flex items-center gap-2">
              <FolderOpen className="h-4 w-4" />
              <span>全部空间</span>
            </span>
          </SelectItem>
        )}
        {spaces.map((space) => (
          <SelectItem key={space.id} value={space.id}>
            <span className="flex items-center gap-2">
              <span>{space.icon || '📚'}</span>
              <span>{space.name}</span>
              <span className="text-muted-foreground text-xs">
                ({space.documentCount})
              </span>
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
})
