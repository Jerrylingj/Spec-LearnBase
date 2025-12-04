import { useState } from 'react'
import { observer } from 'mobx-react-lite'
import { Button } from '../ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../ui/dialog'
import { Input } from '../ui/input'
import { Label } from '../ui/label'
import { Textarea } from '../ui/textarea'

// 常用 emoji 图标选项
const ICON_OPTIONS = ['📚', '📖', '📝', '💡', '🎯', '🔬', '💻', '📊', '🎨', '🌟']

interface CreateSpaceDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSubmit: (data: { name: string; description?: string; icon?: string }) => void
  isLoading?: boolean
}

export const CreateSpaceDialog = observer(function CreateSpaceDialog({
  open,
  onOpenChange,
  onSubmit,
  isLoading,
}: CreateSpaceDialogProps) {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [icon, setIcon] = useState('📚')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return

    onSubmit({
      name: name.trim(),
      description: description.trim() || undefined,
      icon,
    })

    // 重置表单
    setName('')
    setDescription('')
    setIcon('📚')
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>创建知识空间</DialogTitle>
            <DialogDescription>
              创建一个新的知识空间来组织你的文档
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            {/* 图标选择 */}
            <div className="grid gap-2">
              <Label>图标</Label>
              <div className="flex gap-2 flex-wrap">
                {ICON_OPTIONS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    className={`text-2xl p-2 rounded-md hover:bg-muted transition-colors ${
                      icon === emoji ? 'bg-primary/10 ring-2 ring-primary' : ''
                    }`}
                    onClick={() => setIcon(emoji)}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>

            {/* 名称 */}
            <div className="grid gap-2">
              <Label htmlFor="name">名称 *</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="例如：机器学习笔记"
                required
              />
            </div>

            {/* 描述 */}
            <div className="grid gap-2">
              <Label htmlFor="description">描述</Label>
              <Textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="简要描述这个知识空间的内容..."
                rows={3}
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              取消
            </Button>
            <Button type="submit" disabled={!name.trim() || isLoading}>
              {isLoading ? '创建中...' : '创建'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
})
