import { useState, type FormEvent } from 'react'
import { MoreHorizontal, Plus } from 'lucide-react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { TableCsv } from '@/apps/admin/csv/table-csv'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { ApiError } from '@/shared/api/client'
import { createRider, listRiders, updateRider, type Rider } from '@/shared/api/riders'
import { getAccessToken } from '@/shared/api/session'

const csvHeaders = ['ID', 'Name', 'Phone', 'Status']
const pageSize = 10
const phonePattern = /^[\d+\s()-]+$/
const statusLabel: Record<Rider['availability'], string> = {
  available: 'Available',
  busy: 'Busy',
  inactive: 'Inactive',
}
const statuses = Object.keys(statusLabel) as Rider['availability'][]

export function RidersPage() {
  const queryClient = useQueryClient()
  const token = getAccessToken()
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [sheet, setSheet] = useState<null | 'add' | Rider>(null)
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [availability, setAvailability] = useState<Rider['availability']>('available')
  const [error, setError] = useState('')
  const riders = useQuery({
    queryKey: ['riders'],
    enabled: Boolean(token),
    queryFn: ({ signal }) => listRiders(token ?? '', signal),
  })
  const editing = sheet && sheet !== 'add' ? sheet : null

  const save = useMutation({
    mutationFn: (input: { name: string; phone: string; availability: Rider['availability'] }) =>
      editing
        ? updateRider(token ?? '', editing.id, input)
        : createRider(token ?? '', { name: input.name, phone: input.phone }),
    onSuccess: async () => {
      setSheet(null)
      resetForm()
      await queryClient.invalidateQueries({ queryKey: ['riders'] })
      toast.success(editing ? 'Rider updated' : 'Rider added')
    },
    onError: (reason: unknown) => setError(messageFrom(reason)),
  })

  const items = riders.data?.items ?? []
  const counts = countsByCreatedAt(items)
  const query = search.trim().toLowerCase()
  const visible = items.filter(
    (rider) =>
      !query ||
      String(counts.get(rider.id) ?? '').includes(query) ||
      rider.name.toLowerCase().includes(query) ||
      rider.phone.toLowerCase().includes(query),
  )
  const ordered = [...visible].sort((a, b) => (counts.get(a.id) ?? 0) - (counts.get(b.id) ?? 0))
  const pageCount = Math.max(1, Math.ceil(ordered.length / pageSize))
  const currentPage = Math.min(page, pageCount)
  const pageItems = ordered.slice((currentPage - 1) * pageSize, currentPage * pageSize)
  const notice = !token ? 'Sign in to see your riders.' : riders.isError ? messageFrom(riders.error) : ''

  function resetForm() {
    setName('')
    setPhone('')
    setAvailability('available')
    setError('')
  }

  function openAdd() {
    resetForm()
    setSheet('add')
  }

  function openEdit(rider: Rider) {
    setName(rider.name)
    setPhone(rider.phone)
    setAvailability(rider.availability)
    setError('')
    setSheet(rider)
  }

  function saveRider(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const nextError = riderProblem(name, phone)
    setError(nextError)
    if (nextError) return
    save.mutate({ name: name.trim(), phone: phone.trim(), availability })
  }

  return (
    <Card>
      <CardHeader className="border-b">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="w-full sm:max-w-xs">
            <Label htmlFor="rider-search" className="sr-only">
              Search riders
            </Label>
            <Input
              id="rider-search"
              value={search}
              placeholder="Search riders"
              onChange={(event) => {
                setSearch(event.target.value)
                setPage(1)
              }}
            />
          </div>
          <div className="flex flex-wrap items-center justify-end gap-2">
            <TableCsv
              filename="riders.csv"
              headers={csvHeaders}
              rows={ordered.map((rider) => [
                String(counts.get(rider.id) ?? ''),
                rider.name,
                rider.phone,
                statusLabel[rider.availability],
              ])}
            />
            <Button type="button" onClick={openAdd}>
              <Plus />
              Add
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="px-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="pl-6">ID</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Phone</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="pr-6 text-right">
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {pageItems.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="px-6 py-8 text-center text-muted-foreground">
                  {riders.isPending && token
                    ? 'Loading riders.'
                    : notice || (query ? 'No riders match that search.' : 'No riders yet.')}
                </TableCell>
              </TableRow>
            ) : (
              pageItems.map((rider) => (
                <TableRow key={rider.id}>
                  <TableCell className="pl-6 tabular-nums">{counts.get(rider.id)}</TableCell>
                  <TableCell>{rider.name}</TableCell>
                  <TableCell>{rider.phone}</TableCell>
                  <TableCell>{statusLabel[rider.availability]}</TableCell>
                  <TableCell className="pr-6 text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button type="button" variant="ghost" size="icon-sm" aria-label={`Actions for ${rider.name}`}>
                          <MoreHorizontal />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onSelect={() => openEdit(rider)}>Edit</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
        <div className="flex items-center justify-end gap-2 border-t px-6 py-4">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={currentPage <= 1}
            onClick={() => setPage(currentPage - 1)}
          >
            Previous
          </Button>
          <span className="text-sm text-muted-foreground">
            Page {currentPage} of {pageCount}
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={currentPage >= pageCount}
            onClick={() => setPage(currentPage + 1)}
          >
            Next
          </Button>
        </div>
      </CardContent>

      <Sheet
        open={sheet !== null}
        onOpenChange={(open) => {
          if (!open) {
            setSheet(null)
            resetForm()
          }
        }}
      >
        <SheetContent overlay={false} className="w-full gap-0 overflow-hidden p-0 sm:max-w-md">
          <SheetHeader className="border-b pr-12">
            <SheetTitle>{editing ? 'Edit rider' : 'Add rider'}</SheetTitle>
            <SheetDescription>A phone number can belong to one rider in this store.</SheetDescription>
          </SheetHeader>
          <form className="flex min-h-0 flex-1 flex-col" onSubmit={saveRider}>
            <div className="flex flex-1 flex-col gap-4 overflow-y-auto p-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="rider-name">Name</Label>
                <Input
                  id="rider-name"
                  value={name}
                  maxLength={80}
                  onChange={(event) => {
                    setName(event.target.value)
                    if (error) setError('')
                  }}
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="rider-phone">Phone</Label>
                <Input
                  id="rider-phone"
                  value={phone}
                  maxLength={20}
                  onChange={(event) => {
                    setPhone(event.target.value)
                    if (error) setError('')
                  }}
                />
              </div>
              {editing ? (
                <div className="flex flex-col gap-2">
                  <Label htmlFor="rider-status">Status</Label>
                  <Select value={availability} onValueChange={(value) => setAvailability(value as Rider['availability'])}>
                    <SelectTrigger id="rider-status" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {statuses.map((status) => (
                        <SelectItem key={status} value={status}>
                          {statusLabel[status]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              ) : null}
              {error ? <p className="text-sm text-destructive">{error}</p> : null}
            </div>
            <SheetFooter className="border-t sm:flex-row sm:justify-end">
              <Button type="button" variant="outline" onClick={() => setSheet(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={save.isPending}>
                {editing ? 'Save changes' : 'Save rider'}
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>
    </Card>
  )
}

function countsByCreatedAt(items: { id: string; createdAt?: string }[]) {
  const ranked = [...items].sort(
    (a, b) => (a.createdAt ?? '').localeCompare(b.createdAt ?? '') || a.id.localeCompare(b.id),
  )
  return new Map(ranked.map((item, index) => [item.id, index + 1]))
}

function riderProblem(name: string, phone: string) {
  if (!name.trim() || name.trim().length > 80) return 'Enter a name.'
  const number = phone.trim()
  if (!number || number.length > 20 || !phonePattern.test(number) || !/\d/.test(number)) {
    return 'Enter a valid phone number.'
  }
  return ''
}

function messageFrom(reason: unknown) {
  if (reason instanceof ApiError) return reason.message
  return 'Riders could not be loaded.'
}
