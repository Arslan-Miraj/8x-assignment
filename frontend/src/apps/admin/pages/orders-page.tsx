import { useQuery, useQueryClient } from '@tanstack/react-query'
import { MoreHorizontal } from 'lucide-react'
import { useEffect, useState } from 'react'
import { TableCsv } from '@/apps/admin/csv/table-csv'
import { orderStatusClass, orderStatusLabels } from '@/apps/admin/orders/order-status'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { ApiError } from '@/shared/api/client'
import {
  assignOrderRider,
  getOrder,
  listAvailableRiders,
  listOrders,
  orderStatuses,
  formatOrderNumber,
  updateOrderStatus,
  type OrderDetail,
  type OrderStatus,
  type OrderSummary,
} from '@/shared/api/orders'
import { getAccessToken } from '@/shared/api/session'

const nextActions: Record<OrderStatus, Array<{ status: OrderStatus; label: string }>> = {
  new: [{ status: 'preparing', label: 'Start preparing' }],
  preparing: [
    { status: 'ready_to_pick', label: 'Ready to pick' },
    { status: 'ready_to_deliver', label: 'Ready to deliver' },
  ],
  ready_to_pick: [{ status: 'delivered', label: 'Delivered' }],
  ready_to_deliver: [{ status: 'delivered', label: 'Delivered' }],
  delivered: [],
}

const recentCount = 8
const pageSize = 10
const fetchSize = 100

export function OrdersPage() {
  const token = getAccessToken()
  const queryClient = useQueryClient()
  const [summaries, setSummaries] = useState<OrderSummary[]>([])
  const [orders, setOrders] = useState<OrderDetail[]>([])
  const [recent, setRecent] = useState<OrderDetail[]>([])
  const [status, setStatus] = useState<OrderStatus | 'all'>('all')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(Boolean(token))
  const [error, setError] = useState(token ? '' : 'Sign in to see orders.')
  const [viewing, setViewing] = useState<OrderDetail | null>(null)
  const [assigning, setAssigning] = useState<OrderDetail | null>(null)

  useEffect(() => {
    if (!token) return

    const controller = new AbortController()
    const statusQuery = status === 'all' ? undefined : status

    Promise.all([
      listTodaysOrders(token, statusQuery, controller.signal),
      listOrders(token, { page: 1, pageSize: recentCount }, controller.signal),
    ])
      .then(async ([todayOrders, recentResult]) => {
        if (controller.signal.aborted) return
        const recentItems = await withItems(token, recentResult.items, controller.signal)
        if (controller.signal.aborted) return
        setError('')
        setSummaries(todayOrders)
        setRecent(recentItems)
      })
      .catch((reason) => {
        if (controller.signal.aborted) return
        setError(reason instanceof ApiError ? reason.message : 'Orders could not be loaded.')
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })

    return () => controller.abort()
  }, [token, status])

  const query = search.trim().toLowerCase()
  const matched = summaries.filter((order) => orderMatches(order, query))
  const pageCount = Math.max(1, Math.ceil(matched.length / pageSize))
  const currentPage = Math.min(page, pageCount)
  const pageSummaries = matched.slice((currentPage - 1) * pageSize, currentPage * pageSize)
  const shown = pageSummaries.map(
    (summary) => orders.find((order) => order.id === summary.id) ?? { ...summary, items: [] },
  )

  useEffect(() => {
    if (!token) return
    const queryText = search.trim().toLowerCase()
    const visible = summaries.filter((order) => orderMatches(order, queryText))
    const count = Math.max(1, Math.ceil(visible.length / pageSize))
    const slice = visible.slice((Math.min(page, count) - 1) * pageSize, Math.min(page, count) * pageSize)
    if (slice.length === 0) return
    const controller = new AbortController()
    withItems(token, slice, controller.signal)
      .then((items) => {
        if (!controller.signal.aborted) setOrders(items)
      })
      .catch((reason) => {
        if (controller.signal.aborted) return
        setError(reason instanceof ApiError ? reason.message : 'Orders could not be loaded.')
      })
    return () => controller.abort()
  }, [token, summaries, search, page])

  async function changeStatus(orderId: string, nextStatus: OrderStatus) {
    const token = getAccessToken()
    if (!token) return
    setError('')
    try {
      const updated = await updateOrderStatus(token, orderId, nextStatus)
      const apply = (current: OrderDetail[]) =>
        current.map((order) =>
          order.id === orderId
            ? {
                ...order,
                status: updated.status,
                updatedAt: updated.updatedAt,
                total: updated.total,
                paymentStatus: updated.paymentStatus,
              }
            : order,
        )
      setSummaries((current) =>
        status !== 'all' && nextStatus !== status
          ? current.filter((order) => order.id !== orderId)
          : current.map((order) =>
              order.id === orderId ? { ...order, status: updated.status, updatedAt: updated.updatedAt, total: updated.total, paymentStatus: updated.paymentStatus } : order,
            ),
      )
      setOrders(apply)
      setRecent(apply)
      await queryClient.invalidateQueries({ queryKey: ['orders', 'incoming'] })
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'That status could not be saved.')
    }
  }

  return (
    <div className="flex min-w-0 flex-col gap-8">
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      {loading ? <p className="text-sm text-muted-foreground">Loading orders.</p> : null}

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Recent orders</h2>
        {recent.length === 0 ? (
          <p className="text-sm text-muted-foreground">No orders yet.</p>
        ) : (
          <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {recent.map((order) => (
              <RecentOrderCard key={order.id} order={order} />
            ))}
          </div>
        )}
      </section>

      <Card>
        <CardHeader className="border-b">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="w-full sm:max-w-xs">
              <Label htmlFor="order-search" className="sr-only">
                Search orders
              </Label>
              <Input
                id="order-search"
                value={search}
                placeholder="Search orders"
                onChange={(event) => {
                  setSearch(event.target.value)
                  setPage(1)
                }}
              />
            </div>
            <div className="flex flex-wrap items-center justify-end gap-2">
              <Label htmlFor="order-status-filter" className="sr-only">
                Status
              </Label>
              <Select
                value={status}
                onValueChange={(value) => {
                  setStatus(value as OrderStatus | 'all')
                  setPage(1)
                  setLoading(true)
                }}
              >
                <SelectTrigger id="order-status-filter" className="w-44">
                  <SelectValue placeholder="All statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All statuses</SelectItem>
                  {orderStatuses.map((item) => (
                    <SelectItem key={item} value={item}>
                      {orderStatusLabels[item]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <TableCsv
                filename="orders.csv"
                headers={['Order number', 'Customer', 'Phone', 'Address', 'Total', 'Status']}
                rows={matched.map((order) => [
                  formatOrderNumber(order.orderNumber),
                  order.customerName,
                  order.customerPhone,
                  order.deliveryAddress,
                  order.total,
                  order.status,
                ])}
              />
            </div>
          </div>
        </CardHeader>
        <CardContent className="px-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-6">Order number</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Address</TableHead>
                <TableHead>Items</TableHead>
                <TableHead>Payment</TableHead>
                <TableHead>Total</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="pr-6 text-right">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {!loading && matched.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="px-6 py-8 text-center text-muted-foreground">
                    {query
                      ? 'No orders match that search.'
                      : status === 'all'
                        ? 'No orders today.'
                        : 'No orders with that status today.'}
                  </TableCell>
                </TableRow>
              ) : (
                shown.map((order) => (
                  <TableRow key={order.id}>
                    <TableCell className="pl-6 font-medium">{formatOrderNumber(order.orderNumber)}</TableCell>
                    <TableCell>
                      <span className="block font-medium">{order.customerName}</span>
                      <span className="block text-muted-foreground">{order.customerPhone}</span>
                    </TableCell>
                    <TableCell className="max-w-48 whitespace-normal">{order.deliveryAddress}</TableCell>
                    <TableCell className="max-w-56 whitespace-normal">{itemSummary(order)}</TableCell>
                    <TableCell>
                      <span className="block">{order.paymentMethod}</span>
                      <span className="block text-muted-foreground">{order.paymentStatus}</span>
                    </TableCell>
                    <TableCell className="tabular-nums">{money(order.total)}</TableCell>
                    <TableCell>
                      <StatusBadge status={order.status} />
                    </TableCell>
                    <TableCell className="pr-6 text-right">
                      <OrderActions
                        order={order}
                        onStatus={(nextStatus) => changeStatus(order.id, nextStatus)}
                        onView={() => setViewing(order)}
                        onAssign={() => setAssigning(order)}
                      />
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
          {matched.length > pageSize ? (
            <div className="flex items-center justify-end gap-2 border-t px-6 py-4">
              <Button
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
                variant="outline"
                size="sm"
                disabled={currentPage >= pageCount}
                onClick={() => setPage(currentPage + 1)}
              >
                Next
              </Button>
            </div>
          ) : null}
        </CardContent>
      </Card>
      <OrderViewDialog order={viewing} onClose={() => setViewing(null)} />
      <AssignRiderDialog
        order={assigning}
        token={token}
        onClose={() => setAssigning(null)}
        onAssigned={(updated) => {
          const apply = (current: OrderDetail[]) =>
            current.map((order) => (order.id === updated.id ? { ...order, ...updated } : order))
          setOrders(apply)
          setRecent(apply)
          setSummaries((current) => current.map((order) => (order.id === updated.id ? { ...order, ...updated } : order)))
          setAssigning(null)
        }}
        onError={(message) => setError(message)}
      />
    </div>
  )
}

function RecentOrderCard({ order }: { order: OrderDetail }) {
  return (
    <Card className="h-full min-w-0 gap-2 py-4">
      <CardHeader className="px-4">
        <CardTitle className="truncate">{formatOrderNumber(order.orderNumber)}</CardTitle>
      </CardHeader>
      <CardContent className="flex h-full flex-col gap-2 px-4 text-sm">
        <StatusBadge status={order.status} />
        <p className="text-xs text-muted-foreground">{formatWhen(order.createdAt)}</p>
        <p className="truncate font-medium">{order.customerName}</p>
        <p className="truncate text-muted-foreground">{itemSummary(order)}</p>
        <p className="mt-auto font-medium tabular-nums">{money(order.total)}</p>
      </CardContent>
    </Card>
  )
}

function OrderActions({
  order,
  onStatus,
  onView,
  onAssign,
}: {
  order: OrderDetail
  onStatus: (status: OrderStatus) => void
  onView: () => void
  onAssign: () => void
}) {
  const actions = nextActions[order.status]

  return (
    <div className="flex items-center justify-end gap-1">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button type="button" variant="ghost" size="icon-sm" aria-label={`Actions for ${formatOrderNumber(order.orderNumber)}`}>
            <MoreHorizontal />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {actions.map((action) => (
            <DropdownMenuItem key={action.status} onSelect={() => onStatus(action.status)}>
              {action.label}
            </DropdownMenuItem>
          ))}
          <DropdownMenuItem onSelect={onView}>View order</DropdownMenuItem>
          {order.orderType === 'pickup' ? null : (
            <DropdownMenuItem onSelect={onAssign}>Assign rider</DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}

function OrderViewDialog({ order, onClose }: { order: OrderDetail | null; onClose: () => void }) {
  return (
    <Dialog open={order !== null} onOpenChange={(open) => { if (!open) onClose() }}>
      <DialogContent>
        {order ? (
          <>
            <DialogHeader>
              <DialogTitle>{formatOrderNumber(order.orderNumber)}</DialogTitle>
              <DialogDescription>
                {order.customerName} · {order.customerPhone}
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-3 text-sm">
              <StatusBadge status={order.status} />
              <p>{order.deliveryAddress || 'Pickup'}</p>
              <p>{itemSummary(order)}</p>
              <p>
                {order.paymentMethod} · {order.paymentStatus}
              </p>
              <p className="font-medium">{money(order.total)}</p>
              {order.rider ? <p className="text-muted-foreground">Rider: {order.rider.name}</p> : null}
            </div>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  )
}

function AssignRiderDialog({
  order,
  token,
  onClose,
  onAssigned,
  onError,
}: {
  order: OrderDetail | null
  token: string | null
  onClose: () => void
  onAssigned: (order: OrderDetail) => void
  onError: (message: string) => void
}) {
  const riders = useQuery({
    queryKey: ['orders', 'available-riders'],
    enabled: Boolean(token) && order !== null,
    queryFn: ({ signal }) => listAvailableRiders(token ?? '', signal),
  })
  const [riderId, setRiderId] = useState('')
  const [saving, setSaving] = useState(false)
  const items = riders.data?.items ?? []
  const notice = riders.isError
    ? riders.error instanceof ApiError
      ? riders.error.message
      : 'Riders could not be loaded.'
    : items.length === 0 && riders.isSuccess
      ? 'No riders are available.'
      : ''

  async function save() {
    if (!token || !order || !riderId) return
    setSaving(true)
    try {
      const updated = await assignOrderRider(token, order.id, riderId)
      onAssigned(updated)
      setRiderId('')
    } catch (reason) {
      onError(reason instanceof ApiError ? reason.message : 'The rider could not be assigned.')
      onClose()
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog
      open={order !== null}
      onOpenChange={(open) => {
        if (!open) {
          setRiderId('')
          onClose()
        }
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Assign rider</DialogTitle>
          <DialogDescription>
            {order ? formatOrderNumber(order.orderNumber) : 'Choose a rider for this order.'}
          </DialogDescription>
        </DialogHeader>
        {riders.isPending ? <p className="text-sm text-muted-foreground">Loading riders.</p> : null}
        {notice ? <p className="text-sm text-muted-foreground">{notice}</p> : null}
        <div className="grid gap-2">
          {items.map((rider) => (
            <label key={rider.id} className="flex items-center justify-between gap-3 text-sm">
              <span className="flex items-center gap-2">
                <input
                  type="radio"
                  name="order-rider"
                  checked={riderId === rider.id}
                  onChange={() => setRiderId(rider.id)}
                />
                {rider.name}
              </span>
              <span className="text-muted-foreground">{rider.phone}</span>
            </label>
          ))}
        </div>
        <DialogFooter>
          <Button type="button" disabled={!riderId || saving} onClick={() => void save()}>
            {saving ? 'Saving' : 'Assign rider'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function StatusBadge({ status }: { status: OrderStatus }) {
  return (
    <Badge variant="outline" className={`w-fit ${orderStatusClass[status]}`}>
      {orderStatusLabels[status]}
    </Badge>
  )
}

function itemSummary(order: OrderDetail) {
  if (order.items.length === 0) return '—'
  return order.items
    .map((item) => {
      const variant = item.variantDescription ? ` (${item.variantDescription})` : ''
      return `${item.productName}${variant} × ${item.quantity}`
    })
    .join(', ')
}

function orderMatches(order: OrderSummary, query: string) {
  if (!query) return true
  return [order.orderNumber, formatOrderNumber(order.orderNumber), order.customerName, order.customerPhone, order.deliveryAddress]
    .join(' ')
    .toLowerCase()
    .includes(query)
}

function money(amount: string) {
  return `Rs ${amount}`
}

function formatWhen(value: string) {
  return new Intl.DateTimeFormat('en-PK', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}

async function withItems(token: string, items: OrderSummary[], signal: AbortSignal) {
  const settled = await Promise.allSettled(items.map((order) => getOrder(token, order.id, signal)))
  return items.map((order, index) => {
    const result = settled[index]
    return result?.status === 'fulfilled' ? result.value : { ...order, items: [] }
  })
}

async function listTodaysOrders(
  token: string,
  status: OrderStatus | undefined,
  signal: AbortSignal,
) {
  const today = dayKey(new Date().toISOString())
  const collected: OrderSummary[] = []
  let page = 1

  for (;;) {
    const result = await listOrders(token, { status, page, pageSize: fetchSize }, signal)
    if (signal.aborted) return collected
    let older = false
    for (const order of result.items) {
      if (dayKey(order.createdAt) === today) collected.push(order)
      else older = true
    }
    if (older || result.items.length < fetchSize) return collected
    page += 1
  }
}

function dayKey(value: string) {
  const date = new Date(value)
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}
