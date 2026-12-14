import { createContext, useContext } from 'react'

export type CartChoice = {
  id: string
  name: string
  priceAdjustment: string
}

export type CartLine = {
  key: string
  productId: string
  name: string
  imageUrl: string | null
  quantity: number
  unitPrice: string
  variantId: string | null
  variantName: string | null
  choices: CartChoice[]
}

export type CartDraft = Omit<CartLine, 'key' | 'quantity'>

export type CartContextValue = {
  lines: readonly CartLine[]
  itemCount: number
  subtotal: number
  isOpen: boolean
  openCart: () => void
  closeCart: () => void
  addLine: (draft: CartDraft) => void
  changeQuantity: (key: string, quantity: number) => void
  clearCart: () => void
}

export const CartContext = createContext<CartContextValue | null>(null)

export function useCart() {
  const value = useContext(CartContext)
  if (!value) {
    throw new Error('useCart must be used within CartProvider')
  }
  return value
}

export function lineKey(draft: CartDraft) {
  const choices = draft.choices.map((choice) => choice.id).sort()
  return [draft.productId, draft.variantId ?? '', ...choices].join('|')
}

export function lineTotal(line: CartLine) {
  const extras = line.choices.reduce((sum, choice) => sum + Number(choice.priceAdjustment), 0)
  return (Number(line.unitPrice) + extras) * line.quantity
}
