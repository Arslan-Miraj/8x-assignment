import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { TableCsv } from '@/apps/admin/csv/table-csv'
import { orderStatusClass, orderStatusLabels } from '@/apps/admin/orders/order-status'
import { Badge } from '@/components/ui/badge'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { ApiError } from '@/shared/api/client'
import { formatOrderNumber, getOrder, listOrders, type OrderDetail, type OrderStatus, type OrderSummary } from '@/shared/api/orders'
import { getAccessToken } from '@/shared/api/session'
import { getMyStore } from '@/shared/api/stores'

const openOrders = new Set<OrderStatus>(['new', 'preparing', 'ready_to_pick', 'ready_to_deliver'])

export function DashboardPage() {
  const token = getAccessToken()
  const [orders, setOrders] = useState<OrderSummary[]>([])
  const [details, setDetails] = useState<OrderDetail[]>([])
  const [availability, setAvailability] = useState(token ? 'Loading' : 'Sign in')
  const [notice, setNotice] = useState(
    token ? 'Loading your store.' : 'Sign in to load your store.',
  )

  useEffect(() => {
    if (!token) return

    const controller = new AbortController()

    getMyStore(token, controller.signal)
      .then((store) => {
        if (!controller.signal.aborted) setAvailability(store.isPublished ? 'Published' : 'Unpublished')
      })
      .catch((reason) => {
        if (controller.signal.aborted) return
        if (reason instanceof ApiError && reason.status === 404) setAvailability('No store')
        else setAvailability('Unavailable')
      })

    listOrders(token, { page: 1, pageSize: 100 }, controller.signal)
      .then(async (page) => {
        if (controller.signal.aborted) return
        setOrders(page.items)
        const today = page.items.filter((order) => dayKey(order.createdAt) === todayKey())
        const settled = await Promise.allSettled(
          today.slice(0, 20).map((order) => getOrder(token, order.id, controller.signal)),
        )
        if (controller.signal.aborted) return
        setDetails(settled.flatMap((result) => (result.status === 'fulfilled' ? [result.value] : [])))
        setNotice('Figures are from your store.')
      })
      .catch((reason) => {
        if (controller.signal.aborted) return
        setNotice(reason instanceof ApiError ? reason.message : 'Orders could not be loaded.')
      })

    return () => controller.abort()
  }, [token])

  const today = orders.filter((order) => dayKey(order.createdAt) === todayKey())
  const revenuePaisa = today.reduce((sum, order) => sum + paisa(order.total), 0)
  const averagePaisa = today.length === 0 ? 0 : Math.round(revenuePaisa / today.length)
  const metrics = [
    { label: "Today's orders", value: String(today.length), detail: 'Orders received today' },
    { label: "Today's revenue", value: money(fromPaisa(revenuePaisa)), detail: "Today's order totals" },
    {
      label: 'Pending orders',
      value: String(today.filter((order) => openOrders.has(order.status)).length),
      detail: 'Still need action',
    },
    {
      label: 'Delivered orders',
      value: String(today.filter((order) => order.status === 'delivered').length),
      detail: 'Finished today',
    },
    {
      label: 'Average order value',
      value: money(fromPaisa(averagePaisa)),
      detail: "Across today's orders",
    },
  ]
  const recentOrders = orders.slice(0, 10)
  const bestSellers = [...countProducts(details).entries()]
    .sort((left, right) => right[1] - left[1])
    .slice(0, 5)

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold tracking-tight">Today</h2>
          <p className="text-sm text-muted-foreground">{notice}</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium">Store</span>
          <Badge variant="secondary">{availability}</Badge>
        </div>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {metrics.map((metric) => (
          <Card key={metric.label} className="gap-2 py-4">
            <CardHeader className="px-4">
              <CardDescription>{metric.label}</CardDescription>
              <CardTitle className="text-2xl tabular-nums">{metric.value}</CardTitle>
            </CardHeader>
            <CardContent className="px-4 text-sm text-muted-foreground">{metric.detail}</CardContent>
          </Card>
        ))}
      </section>

      <div className="grid gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader className="border-b">
            <div className="flex items-center justify-between gap-3">
              <div className="space-y-1">
                <CardTitle>Recent orders</CardTitle>
                <CardDescription>Newest orders from your store.</CardDescription>
              </div>
              <div className="flex items-center gap-3">
                <TableCsv
                  filename="recent-orders.csv"
                  headers={['Order', 'Customer', 'Status', 'Total']}
                  rows={recentOrders.map((order) => [
                    formatOrderNumber(order.orderNumber),
                    order.customerName,
                    order.status,
                    order.total,
                  ])}
                />
                <Link
                  to="/admin/orders"
                  className="text-sm font-medium text-primary underline-offset-4 hover:underline"
                >
                  All orders
                </Link>
              </div>
            </div>
          </CardHeader>
          <CardContent className="px-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-6">Order</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="pr-6 text-right">Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recentOrders.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="px-6 py-8 text-center text-muted-foreground">
                      No orders yet.
                    </TableCell>
                  </TableRow>
                ) : (
                  recentOrders.map((order) => (
                    <TableRow key={order.id}>
                      <TableCell className="pl-6 font-medium">{formatOrderNumber(order.orderNumber)}</TableCell>
                      <TableCell>{order.customerName}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className={orderStatusClass[order.status]}>
                          {orderStatusLabels[order.status]}
                        </Badge>
                      </TableCell>
                      <TableCell className="pr-6 text-right tabular-nums">{money(order.total)}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader className="border-b">
            <CardTitle>Best-selling products</CardTitle>
            <CardDescription>Ranked by quantity sold today.</CardDescription>
          </CardHeader>
          <CardContent className="px-6">
            {bestSellers.length === 0 ? (
              <p className="text-sm text-muted-foreground">No sales yet.</p>
            ) : (
              <ul className="flex flex-col gap-3 text-sm">
                {bestSellers.map(([name, quantity]) => (
                  <li key={name} className="flex items-center justify-between gap-3">
                    <span>{name}</span>
                    <span className="tabular-nums text-muted-foreground">{quantity}</span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

function countProducts(orders: OrderDetail[]) {
  const totals = new Map<string, number>()
  for (const order of orders) {
    for (const item of order.items) {
      totals.set(item.productName, (totals.get(item.productName) ?? 0) + item.quantity)
    }
  }
  return totals
}

function paisa(amount: string) {
  const [whole, fraction = '00'] = amount.split('.')
  return Number(whole) * 100 + Number(fraction.padEnd(2, '0').slice(0, 2))
}

function fromPaisa(value: number) {
  const whole = Math.trunc(value / 100)
  const fraction = String(Math.abs(value % 100)).padStart(2, '0')
  return `${whole}.${fraction}`
}

function money(amount: string) {
  return `Rs ${amount}`
}

function todayKey() {
  return dayKey(new Date().toISOString())
}

function dayKey(value: string) {
  const date = new Date(value)
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}
