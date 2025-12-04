import { FileText } from 'lucide-react'
import type { Source } from '../../types'

interface SourceReferenceProps {
  source: Source
  index: number
}

export function SourceReference({ source, index }: SourceReferenceProps) {
  const relevancePercent = Math.round(source.relevanceScore * 100)

  return (
    <div className="p-3 bg-card border rounded-lg text-sm">
      <div className="flex items-center gap-2 mb-2">
        <FileText className="w-4 h-4 text-muted-foreground" />
        <span className="font-medium">来源 {index}</span>
        <span
          className={`ml-auto px-2 py-0.5 rounded text-xs ${
            relevancePercent >= 70
              ? 'bg-green-100 text-green-700'
              : relevancePercent >= 40
              ? 'bg-yellow-100 text-yellow-700'
              : 'bg-gray-100 text-gray-700'
          }`}
        >
          相关度 {relevancePercent}%
        </span>
      </div>
      <p className="text-muted-foreground line-clamp-3">{source.excerpt}</p>
    </div>
  )
}

export default SourceReference
