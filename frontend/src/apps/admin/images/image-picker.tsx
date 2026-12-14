import { useRef, useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button, buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { Label } from '@/components/ui/label'
import { ApiError } from '@/shared/api/client'
import { uploadImage } from '@/shared/api/uploads'

const accepted = 'image/jpeg,image/png,image/webp,image/gif'

export function ImagePicker({
  id,
  label,
  hint,
  images,
  multiple = false,
  error,
  onChange,
  onPending,
}: {
  id: string
  label: string
  hint: string
  images: string[]
  multiple?: boolean
  error?: string
  onChange: (images: string[]) => void
  onPending?: (pending: boolean) => void
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState('')
  const message = uploadError || error

  async function onFiles(list: FileList | null) {
    const files = list ? [...list] : []
    if (files.length === 0) return
    const chosen = multiple ? files : files.slice(0, 1)
    setUploading(true)
    onPending?.(true)
    setUploadError('')
    try {
      const urls: string[] = []
      for (const file of chosen) {
        const uploaded = await uploadImage(file)
        urls.push(uploaded.imageUrl)
      }
      onChange(multiple ? [...images, ...urls] : urls)
    } catch (reason) {
      setUploadError(reason instanceof ApiError ? reason.message : 'The image could not be saved.')
    } finally {
      setUploading(false)
      onPending?.(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  function feature(index: number) {
    const next = [...images]
    const [chosen] = next.splice(index, 1)
    if (!chosen) return
    onChange([chosen, ...next])
  }

  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      <input
        ref={inputRef}
        id={id}
        type="file"
        accept={accepted}
        multiple={multiple}
        className="sr-only"
        disabled={uploading}
        onChange={(event) => void onFiles(event.target.files)}
      />
      {images.length > 0 ? (
        <ul className="flex flex-wrap gap-3">
          {images.map((url, index) => (
            <li key={`${url}-${index}`} className="flex w-28 flex-col gap-2">
              <img src={url} alt="" className="h-24 w-full rounded-md object-cover" />
              {multiple && index === 0 ? (
                <Badge variant="secondary" className="w-fit">
                  Featured
                </Badge>
              ) : null}
              <div className="flex flex-col gap-1">
                {multiple && index > 0 ? (
                  <Button type="button" variant="outline" size="xs" onClick={() => feature(index)}>
                    Make featured
                  </Button>
                ) : null}
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  onClick={() => onChange(images.filter((_, imageIndex) => imageIndex !== index))}
                >
                  Remove
                </Button>
              </div>
            </li>
          ))}
        </ul>
      ) : null}
      <label
        htmlFor={id}
        className={cn(
          buttonVariants({ variant: 'outline', size: 'sm' }),
          'w-fit cursor-pointer',
          uploading && 'pointer-events-none opacity-50',
        )}
      >
        {uploading ? 'Uploading…' : images.length > 0 && !multiple ? 'Replace image' : 'Add image'}
      </label>
      {message ? (
        <p id={`${id}-error`} className="text-sm text-destructive">
          {message}
        </p>
      ) : (
        <p id={`${id}-hint`} className="text-sm text-muted-foreground">
          {hint}
        </p>
      )}
    </div>
  )
}
