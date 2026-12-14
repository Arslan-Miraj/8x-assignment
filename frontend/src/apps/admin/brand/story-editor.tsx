import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Bold, Italic, List } from 'lucide-react'
import { htmlToStory, storyToHtml } from '@/shared/brand-story'

export function StoryEditor({
  value,
  onChange,
}: {
  value: string
  onChange: (value: string) => void
}) {
  const editor = useRef<HTMLDivElement>(null)
  const [focused, setFocused] = useState(false)

  useEffect(() => {
    const node = editor.current
    if (!node || node.dataset.source === value || document.activeElement === node) return
    node.innerHTML = storyToHtml(value)
    node.dataset.source = value
  }, [value])

  function emit() {
    const node = editor.current
    if (!node) return
    const next = htmlToStory(node.innerHTML)
    node.dataset.source = next
    onChange(next)
  }

  function format(command: 'bold' | 'italic' | 'insertUnorderedList') {
    editor.current?.focus()
    document.execCommand(command)
    emit()
  }

  return (
    <div className="overflow-hidden rounded-lg border bg-background">
      <div className="flex gap-1 border-b bg-muted/50 p-1.5">
        <FormatButton label="Bold" onClick={() => format('bold')}>
          <Bold />
        </FormatButton>
        <FormatButton label="Italic" onClick={() => format('italic')}>
          <Italic />
        </FormatButton>
        <FormatButton label="List" onClick={() => format('insertUnorderedList')}>
          <List />
        </FormatButton>
      </div>
      <div className="relative">
        {!value && !focused ? (
          <p className="pointer-events-none absolute top-3 right-4 left-4 text-sm text-muted-foreground">
            Tell guests how this place started.
          </p>
        ) : null}
        <div
          ref={editor}
          role="textbox"
          aria-multiline="true"
          aria-label="Brand story"
          contentEditable
          suppressContentEditableWarning
          className="min-h-56 px-4 py-3 text-sm leading-7 outline-none [&_p+p]:mt-3 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-5"
          onFocus={() => setFocused(true)}
          onBlur={() => {
            setFocused(false)
            emit()
          }}
          onInput={emit}
        />
      </div>
    </div>
  )
}

function FormatButton({
  label,
  onClick,
  children,
}: {
  label: string
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={label}
      className="grid size-8 place-items-center rounded-md text-foreground hover:bg-background [&_svg]:size-4"
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
    >
      {children}
    </button>
  )
}
