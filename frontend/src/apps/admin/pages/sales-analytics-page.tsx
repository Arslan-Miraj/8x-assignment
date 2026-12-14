import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Info } from 'lucide-react'
import { orderStatusLabels } from '@/apps/admin/orders/order-status'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import {
  getAnalytics,
  type AnalyticsBucket,
  type AnalyticsMetric,
  type AnalyticsPreset,
  type AnalyticsReport,
} from '@/shared/api/analytics'
import { ApiError } from '@/shared/api/client'
import type { OrderStatus } from '@/shared/api/orders'
import { getAccessToken } from '@/shared/api/session'

const presets: Array<{ id: AnalyticsPreset; label: string }> = [
  { id: 'today', label: 'Today' },
  { id: '7d', label: 'Last 7 days' },
  { id: '30d', label: 'Last 30 days' },
  { id: '90d', label: 'Last 90 days' },
  { id: 'custom', label: 'Custom range' },
]

const buckets: Array<{ id: AnalyticsBucket; label: string }> = [
  { id: 'day', label: 'Daily' },
  { id: 'week', label: 'Weekly' },
  { id: 'month', label: 'Monthly' },
]

const statusOrder: OrderStatus[] = [
  'new',
  'preparing',
  'ready_to_pick',
  'ready_to_deliver',
  'delivered',
]

export function SalesAnalyticsPage() {
  const token = getAccessToken()
  const [preset, setPreset] = useState<AnalyticsPreset>('7d')
  const [bucket, setBucket] = useState<AnalyticsBucket>('day')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const customReady = preset !== 'custom' || (from !== '' && to !== '' && from <= to)
  const report = useQuery({
    queryKey: ['analytics', preset, bucket, preset === 'custom' ? from : '', preset === 'custom' ? to : ''],
    enabled: Boolean(token) && customReady,
    queryFn: () => getAnalytics({ preset, bucket, from, to }, token ?? ''),
  })

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap gap-2">
          {presets.map((item) => (
            <Button
              key={item.id}
              type="button"
              size="sm"
              variant={preset === item.id ? 'default' : 'outline'}
              onClick={() => setPreset(item.id)}
            >
              {item.label}
            </Button>
          ))}
        </div>
        {preset === 'custom' ? (
          <div className="flex flex-wrap items-center gap-2">
            <Input type="date" value={from} onChange={(event) => setFrom(event.target.value)} aria-label="Start date" className="w-40" />
            <Input type="date" value={to} onChange={(event) => setTo(event.target.value)} aria-label="End date" className="w-40" />
          </div>
        ) : null}
        <p className="text-sm text-muted-foreground">
          Every section uses this range. The comparison is the previous period of the same length. Times are UTC because the store has no timezone.
        </p>
      </div>

      {!token ? (
        <Card>
          <CardHeader>
            <CardTitle>Sales analytics</CardTitle>
            <CardDescription>Sign in to view sales.</CardDescription>
          </CardHeader>
        </Card>
      ) : preset === 'custom' && from !== '' && to !== '' && from > to ? (
        <Card>
          <CardHeader>
            <CardTitle>Check the dates</CardTitle>
            <CardDescription>The start date must be on or before the end date.</CardDescription>
          </CardHeader>
        </Card>
      ) : report.isLoading ? (
        <AnalyticsSkeleton />
      ) : report.isError ? (
        <Card>
          <CardHeader>
            <CardTitle>Sales could not be loaded</CardTitle>
            <CardDescription>{report.error instanceof ApiError ? report.error.message : 'Something went wrong.'}</CardDescription>
          </CardHeader>
          <CardContent>
            <Button type="button" variant="outline" onClick={() => void report.refetch()}>
              Try again
            </Button>
          </CardContent>
        </Card>
      ) : report.data ? (
        <AnalyticsBody report={report.data} bucket={bucket} onBucket={setBucket} />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Choose a start and end date</CardTitle>
            <CardDescription>Custom range needs both dates.</CardDescription>
          </CardHeader>
        </Card>
      )}
    </div>
  )
}

function AnalyticsBody({
  report,
  bucket,
  onBucket,
}: {
  report: AnalyticsReport
  bucket: AnalyticsBucket
  onBucket: (bucket: AnalyticsBucket) => void
}) {
  const empty = report.kpis.orders.value === '0'
  const cards = [
    {
      label: 'Total revenue',
      metric: report.kpis.revenue,
      money: true,
      hint: 'Sum of order totals.',
    },
    {
      label: 'Total orders',
      metric: report.kpis.orders,
      money: false,
      hint: 'Every order created in this period.',
    },
    {
      label: 'Average order value',
      metric: report.kpis.averageOrderValue,
      money: true,
      hint: 'Revenue divided by every order in this period.',
    },
    {
      label: 'Delivered orders',
      metric: report.kpis.deliveredOrders,
      money: false,
      hint: 'Orders whose status is delivered.',
    },
  ]

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <Card key={card.label}>
            <CardHeader className="gap-1">
              <CardDescription className="flex items-center gap-1.5">
                {card.label}
                <Hint text={card.hint} />
              </CardDescription>
              <CardTitle className="text-2xl tabular-nums">{card.money ? money(card.metric.value) : card.metric.value}</CardTitle>
            </CardHeader>
            <CardContent>
              <Change metric={card.metric} money={card.money} />
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader className="border-b">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle>Revenue</CardTitle>
              <CardDescription>Solid line is this period. Dashed line is the previous period.</CardDescription>
            </div>
            <div className="flex flex-wrap gap-2">
              {buckets.map((item) => (
                <Button
                  key={item.id}
                  type="button"
                  size="sm"
                  variant={bucket === item.id ? 'default' : 'outline'}
                  onClick={() => onBucket(item.id)}
                >
                  {item.label}
                </Button>
              ))}
            </div>
          </div>
        </CardHeader>
        <CardContent className="px-4 pt-4">
          {empty ? <p className="text-sm text-muted-foreground">No orders in this period.</p> : <RevenueChart points={report.revenueSeries.points} />}
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="border-b">
            <CardTitle>Orders</CardTitle>
            <CardDescription>
              {report.orders.averagePerDay} orders per day on average.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4 px-6 pt-4">
            <div className="grid grid-cols-3 gap-3 text-sm">
              <Stat label="New" value={report.orders.statusCounts.new} />
              <Stat label="Preparing" value={report.orders.statusCounts.preparing} />
              <Stat label="Delivered" value={report.orders.statusCounts.delivered} />
            </div>
            <Bars
              rows={statusOrder.map((status) => ({
                label: orderStatusLabels[status],
                value: report.orders.statusCounts[status],
              }))}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="border-b">
            <CardTitle>Ordering trends</CardTitle>
            <CardDescription>
              {report.trends.peakWeekday && report.trends.peakHour !== null
                ? `Peak is ${report.trends.peakWeekday} at ${hourLabel(report.trends.peakHour)} UTC.`
                : 'No orders in this period.'}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-6 px-6 pt-4">
            <div>
              <p className="mb-3 text-sm font-medium">By day of week</p>
              <Bars rows={report.trends.byWeekday.map((row) => ({ label: row.weekday, value: row.orders }))} />
            </div>
            <div>
              <p className="mb-3 text-sm font-medium">By hour</p>
              <HourChart rows={report.trends.byHour} />
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="border-b">
          <CardTitle>Best-selling products</CardTitle>
          <CardDescription>Ranked by revenue. Limited to 20.</CardDescription>
        </CardHeader>
        <CardContent className="px-0">
          {report.products.length === 0 ? (
            <p className="px-6 text-sm text-muted-foreground">No product sales in this period.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-6">Rank</TableHead>
                  <TableHead>Product</TableHead>
                  <TableHead className="text-right">Units sold</TableHead>
                  <TableHead className="pr-6 text-right">Revenue</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {report.products.map((product) => (
                  <TableRow key={product.productId}>
                    <TableCell className="pl-6 tabular-nums">{product.rank}</TableCell>
                    <TableCell>
                      <span className="flex items-center gap-3">
                        {product.imageUrl ? (
                          <img src={product.imageUrl} alt="" className="size-10 rounded-md object-cover" />
                        ) : (
                          <span className="size-10 rounded-md bg-muted" />
                        )}
                        <span>{product.name}</span>
                      </span>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{product.units}</TableCell>
                    <TableCell className="pr-6 text-right tabular-nums">{money(product.revenue)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="border-b">
            <CardTitle>Revenue by collection</CardTitle>
            <CardDescription>Uses each product’s current collection.</CardDescription>
          </CardHeader>
          <CardContent className="px-6 pt-4">
            {report.collections.length === 0 ? (
              <p className="text-sm text-muted-foreground">No collection revenue in this period.</p>
            ) : (
              <Bars
                rows={report.collections.map((row) => ({
                  label: row.name,
                  value: Number(row.revenue),
                  display: money(row.revenue),
                }))}
              />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="border-b">
            <CardTitle className="flex items-center gap-1.5">
              Customers
              <Hint text="Guests have no accounts. A customer is a phone number with at least 7 digits on the order. Different formats of the same number are the same customer only when the digits match." />
            </CardTitle>
            <CardDescription>Matched from the phone number on the order.</CardDescription>
          </CardHeader>
          <CardContent className="px-6 pt-4">
            {report.customers.identifiable ? (
              <div className="grid grid-cols-2 gap-4">
                <Stat label="Unique customers" value={report.customers.totalUnique} />
                <Stat
                  label="New"
                  value={report.customers.newCustomers}
                  hint="Phone numbers whose first order is in this period."
                />
                <Stat
                  label="Returning"
                  value={report.customers.returningCustomers}
                  hint="Phone numbers that also appear on an order before this period."
                />
                <Stat
                  label="Repeat purchase rate"
                  value={`${report.customers.repeatPurchaseRate}%`}
                  hint="Share of those phone numbers with two or more orders in this period."
                />
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                No order in this period has a phone number that can identify a customer. Guest orders are not accounts.
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  )
}

function AnalyticsSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <Skeleton key={index} className="h-28" />
        ))}
      </div>
      <Skeleton className="h-72" />
      <div className="grid gap-4 lg:grid-cols-2">
        <Skeleton className="h-64" />
        <Skeleton className="h-64" />
      </div>
    </div>
  )
}

function Change({ metric, money: isMoney }: { metric: AnalyticsMetric; money: boolean }) {
  if (metric.changePercent === null) {
    return (
      <p className="text-sm text-muted-foreground">
        No percentage. The previous period was {isMoney ? money(metric.previous) : metric.previous}.
      </p>
    )
  }
  const sign = metric.changePercent > 0 ? '+' : ''
  return (
    <p className="text-sm text-muted-foreground tabular-nums">
      {sign}
      {metric.changePercent}% vs {isMoney ? money(metric.previous) : metric.previous}
    </p>
  )
}

function Stat({ label, value, hint }: { label: string; value: number | string; hint?: string }) {
  return (
    <div>
      <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
        {label}
        {hint ? <Hint text={hint} /> : null}
      </p>
      <p className="text-xl font-semibold tabular-nums">{value}</p>
    </div>
  )
}

function Hint({ text }: { text: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button type="button" className="text-muted-foreground" aria-label={text}>
          <Info className="size-3.5" />
        </button>
      </TooltipTrigger>
      <TooltipContent className="max-w-64">{text}</TooltipContent>
    </Tooltip>
  )
}

function Bars({ rows }: { rows: Array<{ label: string; value: number; display?: string }> }) {
  const max = Math.max(1, ...rows.map((row) => row.value))
  return (
    <ul className="flex flex-col gap-2">
      {rows.map((row) => (
        <li key={row.label} className="grid grid-cols-[6.5rem_1fr_auto] items-center gap-3 text-sm">
          <span className="truncate">{row.label}</span>
          <span className="h-2 overflow-hidden rounded-full bg-muted">
            <span className="block h-2 rounded-full bg-foreground/80" style={{ width: `${(row.value / max) * 100}%` }} />
          </span>
          <span className="tabular-nums text-muted-foreground">{row.display ?? row.value}</span>
        </li>
      ))}
    </ul>
  )
}

function HourChart({ rows }: { rows: Array<{ hour: number; orders: number }> }) {
  const max = Math.max(1, ...rows.map((row) => row.orders))
  return (
    <div>
      <div className="flex h-28 items-end gap-1">
        {rows.map((row) => (
          <div key={row.hour} className="flex h-full min-w-0 flex-1 items-end" title={`${hourLabel(row.hour)} UTC, ${row.orders} orders`}>
            <span
              className="block w-full rounded-sm bg-foreground/80"
              style={{ height: `${row.orders === 0 ? 0 : Math.max(6, (row.orders / max) * 100)}%` }}
            />
          </div>
        ))}
      </div>
      <div className="mt-2 flex justify-between text-xs text-muted-foreground">
        <span>00:00</span>
        <span>06:00</span>
        <span>12:00</span>
        <span>18:00</span>
        <span>23:00</span>
      </div>
    </div>
  )
}

function RevenueChart({
  points,
}: {
  points: Array<{ label: string; revenue: string; previousRevenue: string }>
}) {
  const width = 640
  const height = 220
  const pad = { top: 12, right: 8, bottom: 28, left: 44 }
  const innerW = width - pad.left - pad.right
  const innerH = height - pad.top - pad.bottom
  const values = points.flatMap((point) => [Number(point.revenue), Number(point.previousRevenue)])
  const max = Math.max(1, ...values)
  const x = (index: number) =>
    pad.left + (points.length === 1 ? innerW / 2 : (index / (points.length - 1)) * innerW)
  const y = (value: number) => pad.top + innerH - (value / max) * innerH
  const line = (key: 'revenue' | 'previousRevenue') =>
    points
      .map((point, index) => `${index === 0 ? 'M' : 'L'} ${x(index).toFixed(1)} ${y(Number(point[key])).toFixed(1)}`)
      .join(' ')
  const area = `${line('revenue')} L ${x(points.length - 1).toFixed(1)} ${(pad.top + innerH).toFixed(1)} L ${x(0).toFixed(1)} ${(pad.top + innerH).toFixed(1)} Z`
  const labelIndexes =
    points.length <= 8
      ? points.map((_, index) => index)
      : [0, Math.floor((points.length - 1) / 2), points.length - 1]

  return (
    <div className="flex flex-col gap-3">
      <svg viewBox={`0 0 ${width} ${height}`} className="h-56 w-full" role="img" aria-label="Revenue for this period and the previous period">
        <line x1={pad.left} y1={pad.top + innerH} x2={width - pad.right} y2={pad.top + innerH} className="stroke-border" />
        <text x={pad.left} y={pad.top + 10} className="fill-muted-foreground text-[11px]">
          {money(max.toFixed(2))}
        </text>
        <path d={area} className="fill-foreground/10" />
        <path d={line('previousRevenue')} fill="none" className="stroke-muted-foreground" strokeWidth="1.5" strokeDasharray="4 4" />
        <path d={line('revenue')} fill="none" className="stroke-foreground" strokeWidth="2" />
        {labelIndexes.map((index) => (
          <text key={index} x={x(index)} y={height - 6} textAnchor="middle" className="fill-muted-foreground text-[11px]">
            {points[index].label}
          </text>
        ))}
      </svg>
      <div className="flex gap-4 text-xs text-muted-foreground">
        <span className="flex items-center gap-2">
          <span className="h-0.5 w-4 bg-foreground" /> This period
        </span>
        <span className="flex items-center gap-2">
          <span className="h-0.5 w-4 border-t border-dashed border-muted-foreground" /> Previous period
        </span>
      </div>
    </div>
  )
}

function money(amount: string) {
  return `Rs ${amount}`
}

function hourLabel(hour: number) {
  return `${String(hour).padStart(2, '0')}:00`
}
