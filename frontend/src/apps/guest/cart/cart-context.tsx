import { useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  CartContext,
  lineKey,
  lineTotal,
  type CartContextValue,
  type CartDraft,
  type CartLine,
} from '@/apps/guest/cart/cart-state'

export function CartProvider({ slug, children }: { slug: string; children: ReactNode }) {
  const [cart, setCart] = useState<{ slug: string; lines: CartLine[] }>({ slug: '', lines: [] })
  const [isOpen, setOpen] = useState(false)
  const lines = cart.slug === slug ? cart.lines : []

  useEffect(() => {
    setCart({ slug, lines: readCart(slug) })
    setOpen(false)
  }, [slug])

  useEffect(() => {
    if (cart.slug !== slug) return
    sessionStorage.setItem(storageKey(slug), JSON.stringify(cart.lines))
  }, [cart, slug])

  const value = useMemo<CartContextValue>(() => {
    return {
      lines,
      itemCount: lines.reduce((sum, line) => sum + line.quantity, 0),
      subtotal: lines.reduce((sum, line) => sum + lineTotal(line), 0),
      isOpen,
      openCart: () => setOpen(true),
      closeCart: () => setOpen(false),
      addLine: (draft: CartDraft) => {
        const key = lineKey(draft)
        setCart((current) => {
          const source = current.slug === slug ? current.lines : []
          const existing = source.find((line) => line.key === key)
          const next = existing
            ? source.map((line) => (line.key === key ? { ...line, quantity: line.quantity + 1 } : line))
            : [...source, { ...draft, key, quantity: 1 }]
          return { slug, lines: next }
        })
      },
      changeQuantity: (key, quantity) => {
        setCart((current) => {
          const source = current.slug === slug ? current.lines : []
          const next =
            quantity < 1
              ? source.filter((line) => line.key !== key)
              : source.map((line) => (line.key === key ? { ...line, quantity } : line))
          return { slug, lines: next }
        })
      },
      clearCart: () => setCart({ slug, lines: [] }),
    }
  }, [isOpen, lines, slug])

  return <CartContext value={value}>{children}</CartContext>
}

function storageKey(slug: string) {
  return `shopfront.cart.${slug}`
}

function readCart(slug: string): CartLine[] {
  try {
    const raw = sessionStorage.getItem(storageKey(slug))
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(isCartLine)
  } catch {
    return []
  }
}

function isCartLine(value: unknown): value is CartLine {
  if (!value || typeof value !== 'object') return false
  const line = value as Partial<CartLine>
  return (
    typeof line.key === 'string' &&
    typeof line.productId === 'string' &&
    typeof line.name === 'string' &&
    typeof line.quantity === 'number' &&
    typeof line.unitPrice === 'string' &&
    Array.isArray(line.choices)
  )
}
