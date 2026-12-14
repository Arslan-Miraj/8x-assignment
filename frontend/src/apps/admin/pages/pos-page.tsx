import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Minus, Plus } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ApiError } from '@/shared/api/client'
import { listAllCollections } from '@/shared/api/collections'
import { findCustomerByPhone } from '@/shared/api/customers'
import { createSellerOrder, formatOrderNumber } from '@/shared/api/orders'
import { listAllProducts, type ProductGroupRecord, type SellerProduct } from '@/shared/api/products'
import { getAccessToken } from '@/shared/api/session'

type PosLine = {
  key: string
  productId: string
  name: string
  detail: string
  variantId: string | null
  choiceIds: string[]
  unitCents: number
  quantity: number
}

type Lookup = 'idle' | 'found' | 'new'

export function PosPage() {
  const token = getAccessToken()
  const queryClient = useQueryClient()
  const collectionsQuery = useQuery({
    queryKey: ['collections', 'pos'],
    enabled: Boolean(token),
    queryFn: ({ signal }) => listAllCollections(token ?? '', signal),
  })
  const productsQuery = useQuery({
    queryKey: ['products', 'pos'],
    enabled: Boolean(token),
    queryFn: ({ signal }) => listAllProducts(token ?? '', signal),
  })
  const collections = useMemo(
    () => (collectionsQuery.data ?? []).filter((collection) => collection.isActive),
    [collectionsQuery.data],
  )
  const [collectionId, setCollectionId] = useState('all')
  const choseCollection = useRef(false)
  const [lines, setLines] = useState<PosLine[]>([])
  const [asking, setAsking] = useState<SellerProduct | null>(null)
  const [phone, setPhone] = useState('')
  const [lookup, setLookup] = useState<Lookup>('idle')
  const [looking, setLooking] = useState(false)
  const [name, setName] = useState('')
  const [address, setAddress] = useState('')
  const [orderType, setOrderType] = useState<'pickup' | 'delivery'>('pickup')
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState('')

  useEffect(() => {
    if (choseCollection.current || collections.length === 0) return
    setCollectionId(collections[0].id)
  }, [collections])

  const products = (productsQuery.data ?? []).filter(
    (product) =>
      product.isPublished &&
      product.isAvailable &&
      (collectionId === 'all' || product.collectionId === collectionId),
  )
  const totalCents = lines.reduce((sum, line) => sum + line.unitCents * line.quantity, 0)
  const ready =
    Boolean(token) &&
    lookup !== 'idle' &&
    lines.length > 0 &&
    name.trim().length > 0 &&
    address.trim().length > 0 &&
    phone.trim().length > 0

  function changePhone(value: string) {
    setPhone(value)
    setLookup('idle')
    setName('')
    setAddress('')
    setNotice('')
  }

  async function lookUp() {
    if (!token || !phone.trim()) return
    setLooking(true)
    setNotice('')
    try {
      const customer = await findCustomerByPhone(token, phone.trim())
      setName(customer.name)
      setAddress(customer.address)
      setLookup('found')
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) {
        setName('')
        setAddress('')
        setLookup('new')
      } else {
        setLookup('idle')
        setNotice(error instanceof ApiError ? error.message : 'The customer could not be looked up.')
      }
    } finally {
      setLooking(false)
    }
  }

  function addConfigured(line: Omit<PosLine, 'key' | 'quantity'>) {
    const key = lineKey(line.productId, line.variantId, line.choiceIds)
    setLines((current) => {
      const existing = current.find((item) => item.key === key)
      if (!existing) return [...current, { ...line, key, quantity: 1 }]
      return current.map((item) =>
        item.key === key ? { ...item, quantity: Math.min(item.quantity + 1, 99) } : item,
      )
    })
    setAsking(null)
    setNotice('')
  }

  function addProduct(product: SellerProduct) {
    if (needsQuestions(product)) {
      setAsking(product)
      return
    }
    addConfigured({
      productId: product.id,
      name: product.name,
      detail: '',
      variantId: null,
      choiceIds: [],
      unitCents: cents(product.price),
    })
  }

  async function placeOrder() {
    if (!token || !ready) return
    setSaving(true)
    setNotice('')
    try {
      const order = await createSellerOrder(token, {
        customerName: name.trim(),
        customerPhone: phone.trim(),
        deliveryAddress: orderType === 'delivery' ? address.trim() : '',
        ...(orderType === 'pickup' ? { customerAddress: address.trim() } : {}),
        orderType,
        paymentStatus: 'paid',
        items: lines.map((line) => ({
          productId: line.productId,
          variantId: line.variantId,
          choiceIds: line.choiceIds,
          quantity: line.quantity,
        })),
      })
      setLines([])
      setNotice(`Cash order ${formatOrderNumber(order.orderNumber)} is saved.`)
      await queryClient.invalidateQueries({ queryKey: ['orders'] })
      await queryClient.invalidateQueries({ queryKey: ['customers'] })
    } catch (error) {
      setNotice(error instanceof ApiError ? error.message : 'The order could not be saved.')
    } finally {
      setSaving(false)
    }
  }

  const loadError = !token
    ? 'Sign in to take an order.'
    : collectionsQuery.isError || productsQuery.isError
      ? 'Products could not be loaded.'
      : ''

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <Card>
        <CardHeader className="border-b">
          <CardTitle>Point of sale</CardTitle>
          <CardDescription>Pick a collection, then add published products.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 pt-4">
          <div className="flex flex-wrap gap-2">
            <CollectionButton
              pressed={collectionId === 'all'}
              onClick={() => {
                choseCollection.current = true
                setCollectionId('all')
              }}
            >
              All
            </CollectionButton>
            {collections.map((collection) => (
              <CollectionButton
                key={collection.id}
                pressed={collectionId === collection.id}
                onClick={() => {
                  choseCollection.current = true
                  setCollectionId(collection.id)
                }}
              >
                {collection.name}
              </CollectionButton>
            ))}
          </div>
          {products.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {productsQuery.isPending && token ? 'Loading products.' : loadError || 'No products in this collection.'}
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
              {products.map((product) => (
                <button
                  key={product.id}
                  type="button"
                  className="text-left"
                  onClick={() => addProduct(product)}
                >
                  {product.imageUrls[0] ? (
                    <img
                      src={product.imageUrls[0]}
                      alt=""
                      className="aspect-[3/2] w-full rounded-2xl object-cover"
                    />
                  ) : (
                    <span className="flex aspect-[3/2] w-full items-center justify-center rounded-2xl bg-muted text-sm text-muted-foreground">
                      No image
                    </span>
                  )}
                  <span className="mt-2 flex items-baseline justify-between gap-2">
                    <span className="font-medium leading-tight">{product.name}</span>
                    <span className="shrink-0 text-sm text-muted-foreground">{money(product.price)}</span>
                  </span>
                </button>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="border-b">
          <CardTitle>Ticket</CardTitle>
          <CardDescription>Cash only. Pickup or delivery.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 pt-4">
          {lines.length === 0 ? (
            <p className="text-sm text-muted-foreground">No items yet.</p>
          ) : (
            <ul className="grid gap-3">
              {lines.map((line) => (
                <li key={line.key} className="grid gap-1">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-medium">{line.name}</p>
                      {line.detail ? <p className="text-sm text-muted-foreground">{line.detail}</p> : null}
                    </div>
                    <p className="text-sm">{money(fromCents(line.unitCents * line.quantity))}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      size="icon-sm"
                      variant="outline"
                      aria-label={`Decrease ${line.name}`}
                      onClick={() =>
                        setLines((current) =>
                          line.quantity === 1
                            ? current.filter((item) => item.key !== line.key)
                            : current.map((item) =>
                                item.key === line.key ? { ...item, quantity: item.quantity - 1 } : item,
                              ),
                        )
                      }
                    >
                      <Minus />
                    </Button>
                    <span className="w-6 text-center text-sm">{line.quantity}</span>
                    <Button
                      type="button"
                      size="icon-sm"
                      variant="outline"
                      aria-label={`Increase ${line.name}`}
                      disabled={line.quantity >= 99}
                      onClick={() =>
                        setLines((current) =>
                          current.map((item) =>
                            item.key === line.key ? { ...item, quantity: item.quantity + 1 } : item,
                          ),
                        )
                      }
                    >
                      <Plus />
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <div className="flex items-center justify-between border-t pt-3 font-medium">
            <span>Total</span>
            <span>{money(fromCents(totalCents))}</span>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="pos-phone">Phone</Label>
            <div className="flex gap-2">
              <Input
                id="pos-phone"
                value={phone}
                inputMode="tel"
                autoComplete="tel"
                onChange={(event) => changePhone(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault()
                    void lookUp()
                  }
                }}
              />
              <Button type="button" variant="outline" disabled={!token || !phone.trim() || looking} onClick={() => void lookUp()}>
                {looking ? 'Looking' : 'Look up'}
              </Button>
            </div>
            {lookup === 'found' ? (
              <p className="text-sm text-muted-foreground">Customer found. You can edit the name and address.</p>
            ) : null}
            {lookup === 'new' ? (
              <p className="text-sm text-muted-foreground">No customer for this phone. Add a name and address.</p>
            ) : null}
          </div>
          {lookup !== 'idle' ? (
            <>
              <div className="grid gap-2">
                <Label htmlFor="pos-name">Name</Label>
                <Input id="pos-name" value={name} maxLength={80} onChange={(event) => setName(event.target.value)} />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="pos-address">Address</Label>
                <Input
                  id="pos-address"
                  value={address}
                  maxLength={300}
                  onChange={(event) => setAddress(event.target.value)}
                />
              </div>
            </>
          ) : null}
          <fieldset className="grid gap-2">
            <legend className="text-sm font-medium">Order type</legend>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="radio"
                name="pos-order-type"
                checked={orderType === 'pickup'}
                onChange={() => setOrderType('pickup')}
              />
              Pickup
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="radio"
                name="pos-order-type"
                checked={orderType === 'delivery'}
                onChange={() => setOrderType('delivery')}
              />
              Delivery
            </label>
          </fieldset>
          <p className="text-sm text-muted-foreground">Payment is cash.</p>
          {notice ? <p className="text-sm">{notice}</p> : null}
          <Button type="button" disabled={!ready || saving} onClick={() => void placeOrder()}>
            {saving ? 'Saving' : 'Place cash order'}
          </Button>
        </CardContent>
      </Card>
      {asking ? (
        <ProductDialog
          product={asking}
          onClose={() => setAsking(null)}
          onAdd={(line) => addConfigured(line)}
        />
      ) : null}
    </div>
  )
}

function CollectionButton({
  pressed,
  onClick,
  children,
}: {
  pressed: boolean
  onClick: () => void
  children: string
}) {
  return (
    <Button type="button" size="sm" variant={pressed ? 'default' : 'outline'} aria-pressed={pressed} onClick={onClick}>
      {children}
    </Button>
  )
}

function ProductDialog({
  product,
  onClose,
  onAdd,
}: {
  product: SellerProduct
  onClose: () => void
  onAdd: (line: Omit<PosLine, 'key' | 'quantity'>) => void
}) {
  const variants = product.variants.filter((variant) => variant.isAvailable)
  const groups = activeGroups(product)
  const [variantId, setVariantId] = useState(variants.length === 1 ? variants[0].id : '')
  const [picked, setPicked] = useState<Record<string, string[]>>({})
  const variant = variants.find((item) => item.id === variantId)
  const choices = groups.flatMap((group) =>
    group.choices.filter((choice) => choice.isAvailable && (picked[group.id] ?? []).includes(choice.id)),
  )
  const unitCents =
    cents(variant?.price ?? product.price) + choices.reduce((sum, choice) => sum + cents(choice.priceAdjustment), 0)
  const problems = groups.map((group) => groupProblem(group, picked[group.id] ?? []))
  const ready = (product.variants.length === 0 || Boolean(variant)) && problems.every((problem) => !problem)

  return (
    <Dialog open onOpenChange={(next) => { if (!next) onClose() }}>
      <DialogContent className="max-h-[85svh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{product.name}</DialogTitle>
          <DialogDescription>{money(fromCents(unitCents))}</DialogDescription>
        </DialogHeader>
        {variants.length > 0 ? (
          <fieldset className="grid gap-2">
            <legend className="text-sm font-medium">Variant</legend>
            {variants.map((item) => (
              <label key={item.id} className="flex items-center justify-between gap-3 text-sm">
                <span className="flex items-center gap-2">
                  <input
                    type="radio"
                    name={`${product.id}-variant`}
                    checked={variantId === item.id}
                    onChange={() => setVariantId(item.id)}
                  />
                  {item.name}
                </span>
                <span className="text-muted-foreground">{money(item.price)}</span>
              </label>
            ))}
          </fieldset>
        ) : product.variants.length > 0 ? (
          <p className="text-sm text-destructive">No variant is available.</p>
        ) : null}
        {groups.map((group, index) => (
          <fieldset key={group.id} className="grid gap-2">
            <legend className="text-sm font-medium">
              {group.name}
              {group.isRequired ? ' · Required' : ''}
            </legend>
            {group.choices
              .filter((choice) => choice.isAvailable)
              .map((choice) => {
                const selected = (picked[group.id] ?? []).includes(choice.id)
                return (
                  <label key={choice.id} className="flex items-center justify-between gap-3 text-sm">
                    <span className="flex items-center gap-2">
                      <input
                        type={group.selectionType === 'SINGLE' ? 'radio' : 'checkbox'}
                        name={`${product.id}-${group.id}`}
                        checked={selected}
                        onChange={() => setPicked((current) => toggleChoice(group, choice.id, current))}
                      />
                      {choice.name}
                    </span>
                    {cents(choice.priceAdjustment) > 0 ? (
                      <span className="text-muted-foreground">+{money(choice.priceAdjustment)}</span>
                    ) : null}
                  </label>
                )
              })}
            {problems[index] ? <p className="text-sm text-destructive">{problems[index]}</p> : null}
          </fieldset>
        ))}
        <DialogFooter>
          <Button
            type="button"
            disabled={!ready}
            onClick={() =>
              onAdd({
                productId: product.id,
                name: product.name,
                detail: [variant?.name, ...choices.map((choice) => choice.name)].filter(Boolean).join(' / '),
                variantId: variant?.id ?? null,
                choiceIds: choices.map((choice) => choice.id),
                unitCents,
              })
            }
          >
            Add · {money(fromCents(unitCents))}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function activeGroups(product: SellerProduct) {
  return product.groups.filter((group) => group.isActive && group.choices.some((choice) => choice.isAvailable))
}

function needsQuestions(product: SellerProduct) {
  return product.variants.length > 0 || activeGroups(product).length > 0
}

function lineKey(productId: string, variantId: string | null, choiceIds: string[]) {
  return [productId, variantId ?? '', [...choiceIds].sort().join(',')].join(':')
}

function toggleChoice(group: ProductGroupRecord, choiceId: string, picked: Record<string, string[]>) {
  const chosen = picked[group.id] ?? []
  if (group.selectionType === 'SINGLE') {
    const next = chosen[0] === choiceId && !group.isRequired ? [] : [choiceId]
    return { ...picked, [group.id]: next }
  }
  if (chosen.includes(choiceId)) return { ...picked, [group.id]: chosen.filter((id) => id !== choiceId) }
  if (group.maxSelections !== null && chosen.length >= group.maxSelections) return picked
  return { ...picked, [group.id]: [...chosen, choiceId] }
}

function groupProblem(group: ProductGroupRecord, chosen: string[]) {
  const minimum = group.isRequired ? Math.max(group.minSelections, 1) : group.minSelections
  const maximum = group.selectionType === 'SINGLE' ? 1 : group.maxSelections
  if (chosen.length < minimum) {
    return minimum === 1 ? `Choose ${group.name}.` : `Choose at least ${minimum} for ${group.name}.`
  }
  if (maximum !== null && chosen.length > maximum) return `Choose at most ${maximum} for ${group.name}.`
  return ''
}

function cents(value: string) {
  const [whole, fraction = ''] = value.split('.')
  const sign = whole.startsWith('-') ? -1 : 1
  return sign * (Number(whole.replace('-', '') || '0') * 100 + Number((fraction + '00').slice(0, 2)))
}

function fromCents(value: number) {
  const absolute = Math.abs(value)
  const sign = value < 0 ? '-' : ''
  return `${sign}${Math.floor(absolute / 100)}.${String(absolute % 100).padStart(2, '0')}`
}

function money(amount: string) {
  return `Rs ${amount}`
}
