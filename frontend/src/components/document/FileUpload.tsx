import { useCallback, useState } from 'react'
import { Upload, FileText, X, Loader2 } from 'lucide-react'
import { observer } from 'mobx-react-lite'
import { documentStore } from '../../stores/DocumentStore'

interface FileUploadProps {
  onUploadComplete?: (documentId: string) => void
  spaceId?: string
}

export const FileUpload = observer(function FileUpload({ onUploadComplete, spaceId }: FileUploadProps) {
  const [dragActive, setDragActive] = useState(false)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true)
    } else if (e.type === 'dragleave') {
      setDragActive(false)
    }
  }, [])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)

    const files = e.dataTransfer.files
    if (files?.[0]) {
      handleFile(files[0])
    }
  }, [])

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (files?.[0]) {
      handleFile(files[0])
    }
  }, [])

  const handleFile = (file: File) => {
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      alert('只支持PDF文件')
      return
    }
    if (file.size > 50 * 1024 * 1024) {
      alert('文件大小不能超过50MB')
      return
    }
    setSelectedFile(file)
  }

  const handleUpload = async () => {
    if (!selectedFile) return

    try {
      const documentId = await documentStore.uploadDocument(selectedFile, spaceId)
      onUploadComplete?.(documentId)
    } catch (e) {
      // 错误已在store中处理
    }
  }

  const handleRemove = () => {
    setSelectedFile(null)
    documentStore.clearError()
  }

  const isLoading = documentStore.isUploading || documentStore.isProcessing

  return (
    <div className="w-full">
      {!selectedFile ? (
        <div
          className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors cursor-pointer ${
            dragActive
              ? 'border-primary bg-primary/5'
              : 'border-muted hover:border-primary/50'
          }`}
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
          onClick={() => document.getElementById('file-input')?.click()}
        >
          <input
            id="file-input"
            type="file"
            accept=".pdf"
            className="hidden"
            onChange={handleChange}
          />
          <Upload className="w-10 h-10 mx-auto mb-4 text-muted-foreground" />
          <p className="text-lg font-medium mb-1">点击或拖拽上传PDF文档</p>
          <p className="text-sm text-muted-foreground">支持PDF格式，最大50MB</p>
        </div>
      ) : (
        <div className="border rounded-lg p-4">
          <div className="flex items-center gap-3">
            <FileText className="w-10 h-10 text-primary" />
            <div className="flex-1 min-w-0">
              <p className="font-medium truncate">{selectedFile.name}</p>
              <p className="text-sm text-muted-foreground">
                {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
              </p>
            </div>
            {!isLoading && (
              <button
                onClick={handleRemove}
                className="p-2 hover:bg-muted rounded-full"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>

          {documentStore.error && (
            <p className="mt-3 text-sm text-destructive">{documentStore.error}</p>
          )}

          {documentStore.isProcessing && documentStore.documentStatus && (
            <div className="mt-3">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{documentStore.documentStatus.message}</span>
              </div>
              <div className="mt-2 h-2 bg-muted rounded-full overflow-hidden">
                <div
                  className="h-full bg-primary transition-all"
                  style={{ width: `${documentStore.documentStatus.progress}%` }}
                />
              </div>
            </div>
          )}

          {!isLoading && !documentStore.error && (
            <button
              onClick={handleUpload}
              className="mt-4 w-full py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors"
            >
              开始上传
            </button>
          )}

          {documentStore.isUploading && (
            <div className="mt-4 flex items-center justify-center gap-2 py-2 text-muted-foreground">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>正在上传...</span>
            </div>
          )}
        </div>
      )}
    </div>
  )
})

export default FileUpload
