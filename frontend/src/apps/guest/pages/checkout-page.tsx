import { useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import kidBurger from '@/apps/guest/characters/kid-burger.webp'
import { lineTotal, useCart, type CartLine } from '@/apps/guest/cart/cart-state'
import { StoreSection } from '@/apps/guest/layout/store-frame'
import { formatPkr } from '@/apps/guest/money'
import { usePublicStore } from '@/apps/guest/public-store'
import { storeHref } from '@/apps/guest/store-paths'
import { ApiError } from '@/shared/api/client'
import { placedOrderKey } from '@/apps/guest/placed-order'
import { placeOrder } from '@/shared/api/orders'

type CheckoutValues = {
  name: string
  phone: string
  address: string
}

type CheckoutErrors = Partial<CheckoutValues>

const emptyValues: CheckoutValues = {
  name: '',
  phone: '',
  address: '',
}

function fieldErrors(values: CheckoutValues): CheckoutErrors {
  const errors: CheckoutErrors = {}
  if (values.name.trim() === '') errors.name = 'Enter your name.'
  const phone = values.phone.trim()
  if (phone === '') errors.phone = 'Enter your phone number.'
  else if (!/^[\d+\s()-]+$/.test(phone) || !/\d/.test(phone)) {
    errors.phone = 'Enter a valid phone number.'
  }
  if (values.address.trim() === '') errors.address = 'Enter your delivery address.'
  return errors
}

export function CheckoutPage() {
  const { slug = '' } = useParams()
  const closed = usePublicStore()?.isOpen === false
  const { lines, subtotal, clearCart, openCart } = useCart()
  const navigate = useNavigate()
  const saving = useRef(false)
  const [values, setValues] = useState(emptyValues)
  const [errors, setErrors] = useState<CheckoutErrors>({})
  const [notice, setNotice] = useState('')
  const [pending, setPending] = useState(false)

  function update(field: keyof CheckoutValues, value: string) {
    setValues((current) => ({ ...current, [field]: value }))
    setNotice('')
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving.current) return
    const nextErrors = fieldErrors(values)
    setErrors(nextErrors)
    const focusId = nextErrors.name
      ? 'customer-name'
      : nextErrors.phone
        ? 'customer-phone'
        : nextErrors.address
          ? 'delivery-address'
          : ''
    if (focusId) {
      setNotice('')
      event.currentTarget.querySelector<HTMLElement>(`#${focusId}`)?.focus()
      return
    }
    if (lines.length === 0) {
      setNotice('Your cart is empty.')
      return
    }
    saving.current = true
    setPending(true)
    setNotice('')
    try {
      const order = await placeOrder({
        slug,
        customerName: values.name.trim(),
        customerPhone: values.phone.trim(),
        deliveryAddress: values.address.trim(),
        items: lines.map((line) => ({
          productId: line.productId,
          variantId: line.variantId,
          choiceIds: line.choices.map((choice) => choice.id),
          quantity: line.quantity,
        })),
      })
      sessionStorage.setItem(placedOrderKey(slug, order.orderNumber), JSON.stringify(order))
      clearCart()
      navigate(`/${encodeURIComponent(slug)}/orders/${encodeURIComponent(order.orderNumber)}`)
    } catch (reason) {
      setNotice(reason instanceof ApiError ? reason.message : 'The order could not be placed.')
    } finally {
      saving.current = false
      setPending(false)
    }
  }

  return (
    <StoreSection className="gs-checkout-section">
      {closed ? (
        <h1 className="gs-h1">This store is closed.</h1>
      ) : (
        <form className="gs-checkout" onSubmit={onSubmit} noValidate>
          <div className="gs-checkout-intro">
            <div>
              <h1 className="gs-h1">Checkout</h1>
              <p className="gs-body">We deliver to the address below. You pay when the order arrives.</p>
            </div>
            <img className="gs-checkout-character" src={kidBurger} alt="" />
          </div>
          <div className="gs-checkout-layout">
            <div className="gs-checkout-card">
              <Field id="customer-name" label="Name" error={errors.name}>
                <Input
                  id="customer-name"
                  className="gs-field"
                  name="name"
                  autoComplete="name"
                  placeholder="Your name"
                  value={values.name}
                  aria-invalid={errors.name ? true : undefined}
                  aria-describedby={errors.name ? 'customer-name-error' : undefined}
                  onChange={(event) => update('name', event.target.value)}
                />
              </Field>
              <Field id="customer-phone" label="Phone number" error={errors.phone}>
                <Input
                  id="customer-phone"
                  className="gs-field"
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  placeholder="03xx xxxxxxx"
                  value={values.phone}
                  aria-invalid={errors.phone ? true : undefined}
                  aria-describedby={errors.phone ? 'customer-phone-error' : undefined}
                  onChange={(event) => update('phone', event.target.value)}
                />
              </Field>
              <Field id="delivery-address" label="Delivery address" error={errors.address}>
                <Textarea
                  id="delivery-address"
                  className="gs-field"
                  name="address"
                  autoComplete="street-address"
                  placeholder="Street, area, city"
                  value={values.address}
                  aria-invalid={errors.address ? true : undefined}
                  aria-describedby={errors.address ? 'delivery-address-error' : undefined}
                  onChange={(event) => update('address', event.target.value)}
                />
              </Field>
            </div>
            <aside className="gs-checkout-aside">
              <h2>Your order</h2>
              {lines.length === 0 ? (
                <p className="gs-body text-[var(--gs-muted)]">
                  Your cart is empty.{' '}
                  <Link className="gs-checkout-edit" to={storeHref(slug, 'shop')}>
                    Browse the shop
                  </Link>
                </p>
              ) : (
                <ul className="gs-checkout-lines">
                  {lines.map((line) => (
                    <OrderLine key={line.key} line={line} />
                  ))}
                </ul>
              )}
              {lines.length > 0 ? (
                <button type="button" className="gs-checkout-edit" onClick={openCart}>
                  Edit cart
                </button>
              ) : null}
              <div className="gs-checkout-totals">
                <div className="gs-checkout-row">
                  <span>Subtotal</span>
                  <span>{formatPkr(lines.length === 0 ? 0 : subtotal)}</span>
                </div>
                <div className="gs-checkout-row">
                  <span>Cash on delivery</span>
                  <span className="gs-checkout-quiet">Pay when it arrives</span>
                </div>
              </div>
              <button type="submit" className="gs-button gs-checkout-submit" disabled={pending}>
                Place order
              </button>
              {notice ? (
                <p role="status" className="gs-body text-[var(--gs-muted)]">
                  {notice}
                </p>
              ) : null}
            </aside>
          </div>
        </form>
      )}
    </StoreSection>
  )
}

function Field({
  id,
  label,
  error,
  children,
}: {
  id: string
  label: string
  error?: string
  children: ReactNode
}) {
  return (
    <div className="gs-checkout-field">
      <Label htmlFor={id} className="gs-checkout-label">
        {label}
      </Label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="gs-checkout-error">
          {error}
        </p>
      ) : null}
    </div>
  )
}

function OrderLine({ line }: { line: CartLine }) {
  const details = [line.variantName, ...line.choices.map((choice) => choice.name)].filter(Boolean)
  return (
    <li className="gs-checkout-line">
      {line.imageUrl ? (
        <img src={line.imageUrl} alt="" />
      ) : (
        <span className="gs-checkout-thumb" />
      )}
      <div className="min-w-0">
        <p className="gs-checkout-line-name">{line.name}</p>
        <p className="gs-checkout-meta">
          {details.length > 0 ? `${details.join(' · ')} · ` : ''}× {line.quantity}
        </p>
      </div>
      <p className="gs-checkout-price">{formatPkr(lineTotal(line))}</p>
    </li>
  )
}
