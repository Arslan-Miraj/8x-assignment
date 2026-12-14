import { useRef } from 'react'
import { toast } from 'sonner'
import { usePaidPlan } from '@/apps/admin/plan/use-paid-plan'
import { Button } from '@/components/ui/button'

export function TableCsv({
  filename,
  headers,
  rows,
}: {
  filename: string
  headers: string[]
  rows: string[][]
}) {
  const paid = usePaidPlan()
  const inputRef = useRef<HTMLInputElement>(null)
  if (!paid) return null

  return (
    <div className="flex shrink-0 gap-2">
      <input
        ref={inputRef}
        type="file"
        accept=".csv,text/csv"
        className="sr-only"
        onChange={(event) => {
          const file = event.target.files?.[0]
          event.target.value = ''
          if (!file) return
          void file.text().then((text) => {
            const count = text.split(/\r?\n/).filter((line) => line.trim()).length
            toast.message(`${file.name} has ${Math.max(0, count - 1)} rows. Saving an import is not available yet.`)
          })
        }}
      />
      <Button type="button" variant="outline" onClick={() => inputRef.current?.click()}>
        Import
      </Button>
      <Button type="button" variant="outline" onClick={() => downloadCsv(filename, headers, rows)}>
        Export
      </Button>
    </div>
  )
}

function downloadCsv(filename: string, headers: string[], rows: string[][]) {
  const lines = [headers, ...rows].map((row) => row.map(csvCell).join(','))
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

function csvCell(value: string) {
  return `"${value.replaceAll('"', '""')}"`
}
