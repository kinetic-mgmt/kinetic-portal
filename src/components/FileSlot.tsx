import { Upload } from 'lucide-react'
import { Spinner } from './ui'
import { openMediaFile } from '../lib/storage'

// Upload / view control for a single stored media file (path in the media bucket).
export function FileSlot({
  label,
  path,
  uploading,
  onPick,
}: {
  label: string
  path: string | null
  uploading: boolean
  onPick: (file: File | undefined) => void
}) {
  return (
    <div>
      <span className="mb-1.5 block text-[13px] font-medium text-muted">{label}</span>
      <div className="flex items-center gap-2">
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-[10px] border border-border bg-surface-2 px-3 h-10 text-[13px] text-ink hover:bg-surface">
          {uploading ? <Spinner className="h-4 w-4" /> : <Upload size={15} />}
          {uploading ? 'Uploading…' : path ? 'Replace' : 'Upload'}
          <input type="file" className="hidden" onChange={(e) => onPick(e.target.files?.[0])} />
        </label>
        {path && (
          <button
            type="button"
            onClick={() => openMediaFile(path)}
            className="text-[13px] font-medium text-accent hover:underline"
          >
            View
          </button>
        )}
        {!path && !uploading && <span className="text-xs text-faint">None</span>}
      </div>
    </div>
  )
}
