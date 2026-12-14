import { useState } from 'react'
import type { PublicProduct } from '@/shared/api/products'
import { useCart, type CartChoice } from '@/apps/guest/cart/cart-state'
import { guestBrandStyle } from '@/apps/guest/brand-style'
import { asMoney, formatPkr } from '@/apps/guest/money'
import { usePublicStore } from '@/apps/guest/public-store'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

type PublicVariant = PublicProduct['variants'][number]
type PublicGroup = PublicProduct['groups'][number]

export function AddToCartButton({
  product,
  hover = false,
}: {
  product: PublicProduct
  hover?: boolean
}) {
  const { addLine, openCart } = useCart()
  const [open, setOpen] = useState(false)
  const closed = usePublicStore()?.isOpen === false
  if (!product.isAvailable || closed) return null

  function add(choices: CartChoice[] = [], variant?: PublicVariant) {
    addLine({
      productId: product.id,
      name: product.name,
      imageUrl: product.imageUrl,
      unitPrice: variant?.price ?? product.price,
      variantId: variant?.id ?? null,
      variantName: variant?.name ?? null,
      choices,
    })
    setOpen(false)
    openCart()
  }

  return (
    <>
      <button
        type="button"
        className={hover ? 'gs-card-add' : 'gs-button mt-8 w-fit'}
        onClick={() => {
          if (asksQuestions(product)) setOpen(true)
          else add()
        }}
      >
        Add to cart
      </button>
      {open ? (
        <AddToCartDialog product={product} onClose={() => setOpen(false)} onAdd={add} />
      ) : null}
    </>
  )
}

function asksQuestions(product: PublicProduct) {
  return product.variants.length > 0 || product.groups.some((group) => group.choices.length > 0)
}

function AddToCartDialog({
  product,
  onClose,
  onAdd,
}: {
  product: PublicProduct
  onClose: () => void
  onAdd: (choices: CartChoice[], variant?: PublicVariant) => void
}) {
  const variants = product.variants.filter((variant) => variant.isAvailable)
  const [variantId, setVariantId] = useState(variants.length === 1 ? variants[0].id : '')
  const [picked, setPicked] = useState<Record<string, string[]>>({})
  const variant = variants.find((item) => item.id === variantId)
  const chosen = selectedChoices(product, picked)
  const price = asMoney(variant?.price ?? product.price) + chosen.reduce((sum, choice) => sum + asMoney(choice.priceAdjustment), 0)
  const problems = product.groups.map((group) => groupProblem(group, picked[group.id] ?? []))
  const ready = (variants.length === 0 || Boolean(variant)) && problems.every((problem) => !problem)
  const theme = guestBrandStyle(usePublicStore()?.primaryColor)

  return (
    <Dialog open onOpenChange={(next) => { if (!next) onClose() }}>
      <DialogContent
        className="guest-store max-h-[85svh] overflow-y-auto bg-[var(--gs-surface)] text-[var(--gs-ink)]"
        style={theme}
      >
        <DialogHeader>
          <DialogTitle className="font-['League_Spartan'] text-2xl">{product.name}</DialogTitle>
          <DialogDescription className="text-[var(--gs-muted)]">{formatPkr(price)}</DialogDescription>
        </DialogHeader>
        {variants.length > 0 ? (
          <fieldset className="grid gap-2">
            <legend className="gs-body font-bold">Variant</legend>
            {variants.map((item) => (
              <label key={item.id} className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2">
                  <input
                    type="radio"
                    name={`${product.id}-variant`}
                    checked={variantId === item.id}
                    onChange={() => setVariantId(item.id)}
                  />
                  <span className="gs-body">{item.name}</span>
                </span>
                <span className="gs-body text-[var(--gs-muted)]">{formatPkr(item.price)}</span>
              </label>
            ))}
          </fieldset>
        ) : product.variants.length > 0 ? (
          <p className="gs-body text-[var(--gs-danger)]">No variant is available.</p>
        ) : null}
        {product.groups.map((group, index) => (
          <fieldset key={group.id} className="grid gap-2">
            <legend className="gs-body font-bold">
              {group.name}
              {group.isRequired ? ' · Required' : ''}
            </legend>
            {group.choices.map((choice) => {
              const selected = (picked[group.id] ?? []).includes(choice.id)
              return (
                <label key={choice.id} className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-2">
                    <input
                      type={group.selectionType === 'SINGLE' ? 'radio' : 'checkbox'}
                      name={`${product.id}-${group.id}`}
                      checked={selected}
                      onChange={() => setPicked((current) => toggleChoice(group, choice.id, current))}
                    />
                    <span className="gs-body">{choice.name}</span>
                  </span>
                  {asMoney(choice.priceAdjustment) > 0 ? (
                    <span className="gs-body text-[var(--gs-muted)]">+{formatPkr(choice.priceAdjustment)}</span>
                  ) : null}
                </label>
              )
            })}
            {problems[index] ? <p className="text-sm text-[var(--gs-danger)]">{problems[index]}</p> : null}
          </fieldset>
        ))}
        <DialogFooter>
          <button type="button" className="gs-button w-full" disabled={!ready} onClick={() => onAdd(chosen, variant)}>
            Add to cart · {formatPkr(price)}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function selectedChoices(product: PublicProduct, picked: Record<string, string[]>) {
  return product.groups.flatMap((group) =>
    group.choices.filter((choice) => (picked[group.id] ?? []).includes(choice.id)),
  )
}

function toggleChoice(group: PublicGroup, choiceId: string, picked: Record<string, string[]>) {
  const chosen = picked[group.id] ?? []
  if (group.selectionType === 'SINGLE') {
    const next = chosen[0] === choiceId && !group.isRequired ? [] : [choiceId]
    return { ...picked, [group.id]: next }
  }
  if (chosen.includes(choiceId)) {
    return { ...picked, [group.id]: chosen.filter((id) => id !== choiceId) }
  }
  if (group.maxSelections !== null && chosen.length >= group.maxSelections) return picked
  return { ...picked, [group.id]: [...chosen, choiceId] }
}

function groupProblem(group: PublicGroup, chosen: string[]) {
  const minimum = group.isRequired ? Math.max(group.minSelections, 1) : group.minSelections
  const maximum = group.selectionType === 'SINGLE' ? 1 : group.maxSelections
  if (chosen.length < minimum) {
    return minimum === 1 ? `Choose ${group.name}.` : `Choose at least ${minimum} for ${group.name}.`
  }
  if (maximum !== null && chosen.length > maximum) {
    return `Choose up to ${maximum} for ${group.name}.`
  }
  return ''
}
