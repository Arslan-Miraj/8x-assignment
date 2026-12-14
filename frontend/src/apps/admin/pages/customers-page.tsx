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
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Textarea } from '@/components/ui/textarea'
import { ApiError } from '@/shared/api/client'
import { createCustomer, listCustomers, updateCustomer, type Customer } from '@/shared/api/customers'
import { getAccessToken } from '@/shared/api/session'

const csvHeaders = ['ID', 'Name', 'WhatsApp number', 'Address', 'Orders']
const pageSize = 10
const phonePattern = /^[\d+\s()-]+$/

export function CustomersPage() {
  const queryClient = useQueryClient()
  const token = getAccessToken()
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [sheet, setSheet] = useState<null | 'add' | Customer>(null)
  const [name, setName] = useState('')
  const [whatsappNumber, setWhatsappNumber] = useState('')
  const [address, setAddress] = useState('')
  const [error, setError] = useState('')
  const customers = useQuery({
    queryKey: ['customers'],
    enabled: Boolean(token),
    queryFn: ({ signal }) => listCustomers(token ?? '', signal),
  })
  const editing = sheet && sheet !== 'add' ? sheet : null

  const save = useMutation({
    mutationFn: (input: { name: string; whatsappNumber: string; address: string }) =>
      editing
        ? updateCustomer(token ?? '', editing.id, input)
        : createCustomer(token ?? '', input),
    onSuccess: async () => {
      setSheet(null)
      resetForm()
      await queryClient.invalidateQueries({ queryKey: ['customers'] })
      toast.success(editing ? 'Customer updated' : 'Customer added')
    },
    onError: (reason: unknown) => setError(messageFrom(reason)),
  })

  const items = customers.data?.items ?? []
  const counts = countsByCreatedAt(items)
  const query = search.trim().toLowerCase()
  const visible = items.filter(
    (customer) =>
      !query ||
      String(counts.get(customer.id) ?? '').includes(query) ||
      customer.name.toLowerCase().includes(query) ||
      customer.whatsappNumber.toLowerCase().includes(query) ||
      customer.address.toLowerCase().includes(query),
  )
  const ordered = [...visible].sort(
    (a, b) => (counts.get(a.id) ?? 0) - (counts.get(b.id) ?? 0),
  )
  const pageCount = Math.max(1, Math.ceil(ordered.length / pageSize))
  const currentPage = Math.min(page, pageCount)
  const pageItems = ordered.slice((currentPage - 1) * pageSize, currentPage * pageSize)
  const notice = !token
    ? 'Sign in to see your customers.'
    : customers.isError
      ? messageFrom(customers.error)
      : ''

  function resetForm() {
    setName('')
    setWhatsappNumber('')
    setAddress('')
    setError('')
  }

  function openAdd() {
    resetForm()
    setSheet('add')
  }

  function openEdit(customer: Customer) {
    setName(customer.name)
    setWhatsappNumber(customer.whatsappNumber)
    setAddress(customer.address)
    setError('')
    setSheet(customer)
  }

  function saveCustomer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const nextError = customerProblem(name, whatsappNumber, address)
    setError(nextError)
    if (nextError) return
    save.mutate({ name: name.trim(), whatsappNumber: whatsappNumber.trim(), address: address.trim() })
  }

  return (
    <Card>
      <CardHeader className="border-b">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="w-full sm:max-w-xs">
            <Label htmlFor="customer-search" className="sr-only">
              Search customers
            </Label>
            <Input
              id="customer-search"
              value={search}
              placeholder="Search customers"
              onChange={(event) => {
                setSearch(event.target.value)
                setPage(1)
              }}
            />
          </div>
          <div className="flex flex-wrap items-center justify-end gap-2">
            <TableCsv
              filename="customers.csv"
              headers={csvHeaders}
              rows={ordered.map((customer) => [
                String(counts.get(customer.id) ?? ''),
                customer.name,
                customer.whatsappNumber,
                customer.address,
                String(customer.orderCount),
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
              <TableHead>WhatsApp number</TableHead>
              <TableHead>Address</TableHead>
              <TableHead>Orders</TableHead>
              <TableHead className="pr-6 text-right">
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {pageItems.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="px-6 py-8 text-center text-muted-foreground">
                  {customers.isPending && token
                    ? 'Loading customers.'
                    : notice || (query ? 'No customers match that search.' : 'No customers yet.')}
                </TableCell>
              </TableRow>
            ) : (
              pageItems.map((customer) => (
                <TableRow key={customer.id}>
                  <TableCell className="pl-6 tabular-nums">{counts.get(customer.id)}</TableCell>
                  <TableCell>{customer.name}</TableCell>
                  <TableCell>{customer.whatsappNumber}</TableCell>
                  <TableCell>{customer.address}</TableCell>
                  <TableCell>{customer.orderCount}</TableCell>
                  <TableCell className="pr-6 text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button type="button" variant="ghost" size="icon-sm" aria-label={`Actions for ${customer.name}`}>
                          <MoreHorizontal />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onSelect={() => openEdit(customer)}>Edit</DropdownMenuItem>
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
            <SheetTitle>{editing ? 'Edit customer' : 'Add customer'}</SheetTitle>
            <SheetDescription>The same WhatsApp number stays one customer.</SheetDescription>
          </SheetHeader>
          <form className="flex min-h-0 flex-1 flex-col" onSubmit={saveCustomer}>
            <div className="flex flex-1 flex-col gap-4 overflow-y-auto p-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="customer-name">Name</Label>
                <Input
                  id="customer-name"
                  value={name}
                  maxLength={80}
                  onChange={(event) => {
                    setName(event.target.value)
                    if (error) setError('')
                  }}
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="customer-whatsapp">WhatsApp number</Label>
                <Input
                  id="customer-whatsapp"
                  value={whatsappNumber}
                  maxLength={20}
                  onChange={(event) => {
                    setWhatsappNumber(event.target.value)
                    if (error) setError('')
                  }}
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="customer-address">Address</Label>
                <Textarea
                  id="customer-address"
                  value={address}
                  maxLength={300}
                  onChange={(event) => {
                    setAddress(event.target.value)
                    if (error) setError('')
                  }}
                />
              </div>
              {error ? <p className="text-sm text-destructive">{error}</p> : null}
            </div>
            <SheetFooter className="border-t sm:flex-row sm:justify-end">
              <Button type="button" variant="outline" onClick={() => setSheet(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={save.isPending}>
                {editing ? 'Save changes' : 'Save customer'}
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

function customerProblem(name: string, phone: string, address: string) {
  if (!name.trim() || name.trim().length > 80) return 'Enter a name.'
  const number = phone.trim()
  if (!number || number.length > 20 || !phonePattern.test(number) || !/\d/.test(number)) {
    return 'Enter a valid WhatsApp number.'
  }
  if (!address.trim() || address.trim().length > 300) return 'Enter an address.'
  return ''
}

function messageFrom(reason: unknown) {
  if (reason instanceof ApiError) return reason.message
  return 'Customers could not be loaded.'
}
