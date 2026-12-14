import { useState, type FormEvent, type ReactNode } from 'react'
import { ChevronDown, Plus, Trash2 } from 'lucide-react'
import { Collapsible } from 'radix-ui'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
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
import { Textarea } from '@/components/ui/textarea'
import { ImagePicker } from '@/apps/admin/images/image-picker'
import { cn } from '@/lib/utils'
import {
  createBlankChoice,
  createBlankGroup,
  createBlankVariant,
  extraPriceHint,
  normalizeMenuItem,
  selectionSummary,
  validateMenuItem,
  type MenuCategory,
  type MenuChoice,
  type MenuGroup,
  type MenuItem,
  type MenuVariant,
} from '@/apps/admin/menu/menu-model'

export function MenuItemEditor({
  item,
  isNew,
  categories,
  onOpenChange,
  onSave,
}: {
  item: MenuItem
  isNew: boolean
  categories: MenuCategory[]
  onOpenChange: (open: boolean) => void
  onSave: (item: MenuItem) => void
}) {
  const [draft, setDraft] = useState<MenuItem>(() => ({
    ...item,
    variants: item.variants ?? [],
  }))
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [section, setSection] = useState<EditorSection | null>(isNew ? null : 'product')

  function dropError(key: string) {
    setErrors((current) => {
      if (!(key in current)) return current
      const next = { ...current }
      delete next[key]
      return next
    })
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const next = normalizeMenuItem(draft)
    const nextErrors = validateMenuItem(next, categories)
    setDraft(next)
    setErrors(nextErrors)
    const errorId = firstErrorId(nextErrors, next)
    if (errorId) {
      const errorSection = sectionForErrors(nextErrors, next)
      if (errorSection) setSection(errorSection)
      requestAnimationFrame(() => {
        document.getElementById(errorId)?.focus()
      })
      return
    }
    onSave(next)
  }

  function updateGroup(groupId: string, patch: Partial<MenuGroup>) {
    setDraft((current) => ({
      ...current,
      groups: current.groups.map((group) => (group.id === groupId ? { ...group, ...patch } : group)),
    }))
  }

  function updateChoice(groupId: string, choiceId: string, patch: Partial<MenuChoice>) {
    setDraft((current) => ({
      ...current,
      groups: current.groups.map((group) =>
        group.id === groupId
          ? {
              ...group,
              choices: group.choices.map((choice) =>
                choice.id === choiceId ? { ...choice, ...patch } : choice,
              ),
            }
          : group,
      ),
    }))
  }

  return (
    <Sheet open onOpenChange={onOpenChange}>
      <SheetContent className="w-full gap-0 overflow-hidden p-0 sm:max-w-2xl">
        <SheetHeader className="border-b pr-12">
          <SheetTitle>{isNew ? 'Add product' : 'Edit product'}</SheetTitle>
          <SheetDescription>
            Set a base price. Variants are optional, and a variant price replaces the base price.
          </SheetDescription>
        </SheetHeader>
        <form noValidate className="flex min-h-0 flex-1 flex-col" onSubmit={submit}>
          <div className="flex flex-1 flex-col gap-3 overflow-y-auto p-4">
            <EditorSection
              title="Product"
              summary={draft.name.trim() || 'Name, price, and collection'}
              open={section === 'product'}
              attention={productSectionHasError(errors)}
              onOpenChange={(open) => selectEditorSection(setSection, 'product', open)}
            >
            <div className="grid gap-4 sm:grid-cols-2">
              <Field id="item-name" label="Product name" error={errors.name} className="sm:col-span-2">
                <Input
                  id="item-name"
                  value={draft.name}
                  maxLength={80}
                  aria-invalid={Boolean(errors.name)}
                  aria-describedby={errors.name ? 'item-name-error' : undefined}
                  onChange={(event) => {
                    setDraft((current) => ({ ...current, name: event.target.value }))
                    dropError('name')
                  }}
                />
              </Field>
              <Field id="item-price" label="Base price (Rs.)" error={errors.price}>
                <Input
                  id="item-price"
                  inputMode="decimal"
                  value={draft.price}
                  aria-invalid={Boolean(errors.price)}
                  aria-describedby={errors.price ? 'item-price-error' : undefined}
                  onChange={(event) => {
                    setDraft((current) => ({ ...current, price: event.target.value }))
                    dropError('price')
                  }}
                />
              </Field>
              <Field
                id="item-description"
                label="Description"
                error={errors.description}
                className="sm:col-span-2"
              >
                <Textarea
                  id="item-description"
                  value={draft.description}
                  maxLength={500}
                  aria-invalid={Boolean(errors.description)}
                  aria-describedby={errors.description ? 'item-description-error' : undefined}
                  onChange={(event) => {
                    setDraft((current) => ({ ...current, description: event.target.value }))
                    dropError('description')
                  }}
                />
              </Field>
              <Field id="item-prep" label="Preparation time (minutes)" error={errors.preparationMinutes}>
                <Input
                  id="item-prep"
                  inputMode="numeric"
                  value={draft.preparationMinutes}
                  placeholder="Optional"
                  aria-invalid={Boolean(errors.preparationMinutes)}
                  aria-describedby={errors.preparationMinutes ? 'item-prep-error' : undefined}
                  onChange={(event) => {
                    setDraft((current) => ({ ...current, preparationMinutes: event.target.value }))
                    dropError('preparationMinutes')
                  }}
                />
              </Field>
              <div className="sm:col-span-2">
                <ImagePicker
                  id="item-images"
                  label="Images"
                  hint="The first image is featured. Add more to show them after it."
                  images={draft.imageUrls}
                  multiple
                  error={errors.imageUrls}
                  onChange={(imageUrls) => {
                    setDraft((current) => ({ ...current, imageUrls }))
                    dropError('imageUrls')
                  }}
                />
              </div>
              <Field id="item-category" label="Collection" error={errors.categoryId}>
                <Select
                  value={
                    categories.some((category) => category.id === draft.categoryId)
                      ? draft.categoryId
                      : ''
                  }
                  onValueChange={(categoryId) => {
                    setDraft((current) => ({ ...current, categoryId }))
                    dropError('categoryId')
                  }}
                >
                  <SelectTrigger
                    id="item-category"
                    className="w-full"
                    aria-invalid={Boolean(errors.categoryId)}
                    aria-describedby={errors.categoryId ? 'item-category-error' : undefined}
                  >
                    <SelectValue placeholder="Choose a collection" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((category) => (
                      <SelectItem key={category.id} value={category.id}>
                        {category.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <div className="flex flex-col justify-end gap-3 pb-1">
                <div className="flex items-center gap-2">
                  <Checkbox
                    id="item-available"
                    checked={draft.available}
                    onCheckedChange={(checked) =>
                      setDraft((current) => ({ ...current, available: checked === true }))
                    }
                  />
                  <Label htmlFor="item-available">Available to order</Label>
                </div>
                <div className="flex items-center gap-2">
                  <Checkbox
                    id="item-featured"
                    checked={draft.featured}
                    onCheckedChange={(checked) =>
                      setDraft((current) => ({ ...current, featured: checked === true }))
                    }
                  />
                  <Label htmlFor="item-featured">Featured product</Label>
                </div>
              </div>
            </div>
            </EditorSection>

            <EditorSection
              title="Variants"
              summary={variantSummary(draft.variants.length)}
              open={section === 'variants'}
              attention={variantSectionHasError(errors, draft)}
              onOpenChange={(open) => selectEditorSection(setSection, 'variants', open)}
            >
            <section className="flex flex-col gap-3">
              <p className="text-sm text-muted-foreground">
                Variants are optional. A new variant starts at the base price, and its price replaces the base price.
              </p>
              {errors.variants ? (
                <p id="item-variants-error" className="text-sm text-destructive">
                  {errors.variants}
                </p>
              ) : null}
              <div className="flex flex-col gap-3">
                {draft.variants.map((variant) => (
                  <VariantRow
                    key={variant.id}
                    variant={variant}
                    canRemove
                    nameError={errors[`variant.${variant.id}.name`]}
                    priceError={errors[`variant.${variant.id}.price`]}
                    onChange={(patch) => {
                      setDraft((current) => ({
                        ...current,
                        variants: current.variants.map((entry) =>
                          entry.id === variant.id ? { ...entry, ...patch } : entry,
                        ),
                      }))
                      if ('name' in patch) dropError(`variant.${variant.id}.name`)
                      if ('price' in patch) dropError(`variant.${variant.id}.price`)
                    }}
                    onRemove={() =>
                      setDraft((current) => ({
                        ...current,
                        variants: current.variants
                          .filter((entry) => entry.id !== variant.id)
                          .map((entry, index) => ({ ...entry, sortOrder: index })),
                      }))
                    }
                  />
                ))}
              </div>
              <Button
                type="button"
                variant="outline"
                className="self-start"
                onClick={() => {
                  const variant = {
                    ...createBlankVariant(draft.variants.length),
                    price: draft.price.trim(),
                  }
                  setDraft((current) => ({ ...current, variants: [...current.variants, variant] }))
                  dropError('variants')
                  requestAnimationFrame(() => {
                    document.getElementById(`variant-${variant.id}-name`)?.focus()
                  })
                }}
              >
                <Plus />
                Add variant
              </Button>
            </section>
            </EditorSection>

            <EditorSection
              title="Customization"
              summary={groupSummary(draft.groups.length)}
              open={section === 'customization'}
              attention={customizationSectionHasError(errors, draft)}
              onOpenChange={(open) => selectEditorSection(setSection, 'customization', open)}
            >
            <section className="flex flex-col gap-3">
              <p className="text-sm text-muted-foreground">
                A group is a single choice or several choices. Each choice adds its own charge on
                top of the variant price.
              </p>
              {draft.groups.length === 0 ? (
                <p className="text-sm text-muted-foreground">No customization groups yet.</p>
              ) : (
                draft.groups.map((group, index) => (
                  <GroupEditor
                    key={group.id}
                    group={group}
                    index={index}
                    errors={errors}
                    onChange={(patch) => {
                      updateGroup(group.id, patch)
                      if ('name' in patch) dropError(`group.${group.id}.name`)
                      if (
                        'minSelections' in patch ||
                        'maxSelections' in patch ||
                        'isRequired' in patch ||
                        'selectionType' in patch ||
                        'choices' in patch
                      ) {
                        dropError(`group.${group.id}.limits`)
                      }
                    }}
                    onChoiceChange={(choiceId, patch) => {
                      updateChoice(group.id, choiceId, patch)
                      if ('name' in patch) dropError(`choice.${choiceId}.name`)
                      if ('priceAdjustment' in patch) dropError(`choice.${choiceId}.priceAdjustment`)
                    }}
                    onAddChoice={() =>
                      updateGroup(group.id, {
                        choices: [...group.choices, createBlankChoice()],
                      })
                    }
                    onRemoveChoice={(choiceId) =>
                      updateGroup(group.id, {
                        choices: group.choices.filter((choice) => choice.id !== choiceId),
                      })
                    }
                    onRemove={() =>
                      setDraft((current) => ({
                        ...current,
                        groups: current.groups.filter((entry) => entry.id !== group.id),
                      }))
                    }
                  />
                ))
              )}
              <Button
                type="button"
                variant="outline"
                className="self-start"
                onClick={() => {
                  const group = createBlankGroup()
                  setDraft((current) => ({ ...current, groups: [...current.groups, group] }))
                  requestAnimationFrame(() => {
                    document.getElementById(`group-${group.id}-name`)?.focus()
                  })
                }}
              >
                <Plus />
                Add customization group
              </Button>
            </section>
            </EditorSection>
          </div>
          <SheetFooter className="border-t sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit">Save product</Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  )
}

type EditorSection = 'product' | 'variants' | 'customization'

function selectEditorSection(
  setSection: (value: EditorSection | ((current: EditorSection | null) => EditorSection | null)) => void,
  next: EditorSection,
  open: boolean,
) {
  setSection((current) => {
    if (open) return next
    return current === next ? null : current
  })
}

function EditorSection({
  title,
  summary,
  open,
  attention,
  onOpenChange,
  children,
}: {
  title: string
  summary: string
  open: boolean
  attention: boolean
  onOpenChange: (open: boolean) => void
  children: ReactNode
}) {
  return (
    <Collapsible.Root open={open} onOpenChange={onOpenChange} className="rounded-lg border">
      <Collapsible.Trigger
        type="button"
        className="flex w-full items-center gap-3 px-3 py-3 text-left"
      >
        <span className="text-sm font-medium">{title}</span>
        <span
          className={cn(
            'min-w-0 flex-1 truncate text-sm',
            attention ? 'text-destructive' : 'text-muted-foreground',
          )}
        >
          {attention ? 'Check this section' : summary}
        </span>
        <ChevronDown
          className={cn('size-4 shrink-0 text-muted-foreground transition-transform', open && 'rotate-180')}
        />
      </Collapsible.Trigger>
      <Collapsible.Content className="overflow-hidden border-t px-3 py-4 data-[state=closed]:hidden">
        {children}
      </Collapsible.Content>
    </Collapsible.Root>
  )
}

function variantSummary(count: number) {
  if (count === 0) return 'Optional'
  return count === 1 ? '1 variant' : `${count} variants`
}

function groupSummary(count: number) {
  if (count === 0) return 'None'
  return count === 1 ? '1 group' : `${count} groups`
}

function productSectionHasError(errors: Record<string, string>) {
  return Boolean(
    errors.name || errors.price || errors.description || errors.preparationMinutes || errors.imageUrls || errors.categoryId,
  )
}

function variantSectionHasError(errors: Record<string, string>, item: MenuItem) {
  if (errors.variants) return true
  return item.variants.some(
    (variant) => errors[`variant.${variant.id}.name`] || errors[`variant.${variant.id}.price`],
  )
}

function customizationSectionHasError(errors: Record<string, string>, item: MenuItem) {
  return item.groups.some(
    (group) =>
      errors[`group.${group.id}.name`] ||
      errors[`group.${group.id}.limits`] ||
      group.choices.some(
        (choice) => errors[`choice.${choice.id}.name`] || errors[`choice.${choice.id}.priceAdjustment`],
      ),
  )
}

function sectionForErrors(errors: Record<string, string>, item: MenuItem): EditorSection | null {
  if (errors.name || errors.price || errors.description) return 'product'
  if (variantSectionHasError(errors, item)) return 'variants'
  if (errors.preparationMinutes || errors.imageUrls || errors.categoryId) return 'product'
  if (customizationSectionHasError(errors, item)) return 'customization'
  return null
}

function GroupEditor({
  group,
  index,
  errors,
  onChange,
  onChoiceChange,
  onAddChoice,
  onRemoveChoice,
  onRemove,
}: {
  group: MenuGroup
  index: number
  errors: Record<string, string>
  onChange: (patch: Partial<MenuGroup>) => void
  onChoiceChange: (choiceId: string, patch: Partial<MenuChoice>) => void
  onAddChoice: () => void
  onRemoveChoice: (choiceId: string) => void
  onRemove: () => void
}) {
  const nameError = errors[`group.${group.id}.name`]
  const limitsError = errors[`group.${group.id}.limits`]
  const nameId = `group-${group.id}-name`
  const minId = `group-${group.id}-min`
  const maxId = `group-${group.id}-max`

  return (
    <fieldset className="flex flex-col gap-3 rounded-lg border p-3">
      <legend className="px-1 text-sm font-medium">Group {index + 1}</legend>
      <div className="flex items-start justify-between gap-2">
        <Badge variant="outline">{selectionSummary(group)}</Badge>
        <Button type="button" variant="ghost" size="sm" onClick={onRemove}>
          <Trash2 />
          Remove group
        </Button>
      </div>
      <Field id={nameId} label="Group name" error={nameError}>
        <Input
          id={nameId}
          value={group.name}
          maxLength={80}
          placeholder="Add extras"
          aria-invalid={Boolean(nameError)}
          aria-describedby={nameError ? `${nameId}-error` : undefined}
          onChange={(event) => onChange({ name: event.target.value })}
        />
      </Field>
      <Field id={`group-${group.id}-type`} label="Selection">
        <Select
          value={group.selectionType}
          onValueChange={(value) => {
            if (value === 'SINGLE') {
              onChange({
                selectionType: 'SINGLE',
                maxSelections: 1,
                minSelections: Math.min(group.minSelections, 1),
              })
              return
            }
            onChange({ selectionType: 'MULTIPLE' })
          }}
        >
          <SelectTrigger id={`group-${group.id}-type`} className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="SINGLE">Single</SelectItem>
            <SelectItem value="MULTIPLE">Multiple</SelectItem>
          </SelectContent>
        </Select>
      </Field>
      <div className="flex flex-wrap gap-4">
        <div className="flex items-center gap-2">
          <Checkbox
            id={`group-${group.id}-required`}
            checked={group.isRequired}
            onCheckedChange={(checked) => {
              const isRequired = checked === true
              onChange({
                isRequired,
                minSelections: isRequired ? Math.max(1, group.minSelections) : group.minSelections,
              })
            }}
          />
          <Label htmlFor={`group-${group.id}-required`}>Required</Label>
        </div>
        <div className="flex items-center gap-2">
          <Checkbox
            id={`group-${group.id}-active`}
            checked={group.isActive}
            onCheckedChange={(checked) => onChange({ isActive: checked === true })}
          />
          <Label htmlFor={`group-${group.id}-active`}>Active</Label>
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field id={minId} label="Minimum selections" error={limitsError}>
          <Input
            id={minId}
            type="number"
            min={0}
            inputMode="numeric"
            value={group.minSelections}
            aria-invalid={Boolean(limitsError)}
            aria-describedby={limitsError ? `${minId}-error` : undefined}
            onChange={(event) => onChange({ minSelections: readCount(event.target.value) })}
          />
        </Field>
        {group.selectionType === 'MULTIPLE' ? (
          <Field id={maxId} label="Maximum selections">
            <Input
              id={maxId}
              type="number"
              min={1}
              inputMode="numeric"
              value={group.maxSelections ?? ''}
              placeholder="No maximum"
              aria-invalid={Boolean(limitsError)}
              aria-describedby={limitsError ? `${minId}-error` : undefined}
              onChange={(event) => onChange({ maxSelections: readOptionalCount(event.target.value) })}
            />
          </Field>
        ) : null}
      </div>
      <div className="flex flex-col gap-2">
        <p className="text-sm font-medium">Choices</p>
        {group.choices.map((choice) => {
          const choiceNameError = errors[`choice.${choice.id}.name`]
          const priceError = errors[`choice.${choice.id}.priceAdjustment`]
          const priceHint = extraPriceHint(choice.priceAdjustment)
          const choiceNameId = `choice-${choice.id}-name`
          const priceId = `choice-${choice.id}-price`
          return (
            <div
              key={choice.id}
              className="grid gap-2 rounded-md bg-muted/40 p-2 sm:grid-cols-[1fr_9rem_auto_auto]"
            >
              <Field id={choiceNameId} label="Choice" error={choiceNameError}>
                <Input
                  id={choiceNameId}
                  value={choice.name}
                  maxLength={80}
                  placeholder="Extra Cheese"
                  aria-invalid={Boolean(choiceNameError)}
                  aria-describedby={choiceNameError ? `${choiceNameId}-error` : undefined}
                  onChange={(event) => onChoiceChange(choice.id, { name: event.target.value })}
                />
              </Field>
              <Field id={priceId} label="Extra (Rs.)" error={priceError}>
                <Input
                  id={priceId}
                  inputMode="decimal"
                  value={choice.priceAdjustment}
                  aria-invalid={Boolean(priceError)}
                  aria-describedby={
                    priceError ? `${priceId}-error` : priceHint ? `${priceId}-hint` : undefined
                  }
                  onChange={(event) =>
                    onChoiceChange(choice.id, { priceAdjustment: event.target.value })
                  }
                />
                {priceError || !priceHint ? null : (
                  <p id={`${priceId}-hint`} className="text-xs text-muted-foreground">
                    {priceHint}
                  </p>
                )}
              </Field>
              <div className="flex h-9 items-center gap-2 sm:self-end">
                <Checkbox
                  id={`choice-${choice.id}-available`}
                  checked={choice.isAvailable}
                  onCheckedChange={(checked) =>
                    onChoiceChange(choice.id, { isAvailable: checked === true })
                  }
                />
                <Label htmlFor={`choice-${choice.id}-available`}>Available</Label>
              </div>
              <div className="flex items-end">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={`Remove ${choice.name || 'choice'}`}
                  disabled={group.choices.length === 1}
                  onClick={() => onRemoveChoice(choice.id)}
                >
                  <Trash2 />
                </Button>
              </div>
            </div>
          )
        })}
        <Button type="button" variant="outline" size="sm" className="self-start" onClick={onAddChoice}>
          <Plus />
          Add choice
        </Button>
      </div>
    </fieldset>
  )
}

function VariantRow({
  variant,
  canRemove,
  nameError,
  priceError,
  onChange,
  onRemove,
}: {
  variant: MenuVariant
  canRemove: boolean
  nameError?: string
  priceError?: string
  onChange: (patch: Partial<MenuVariant>) => void
  onRemove: () => void
}) {
  return (
    <div className="grid gap-3 rounded-lg border p-3 sm:grid-cols-[minmax(0,1fr)_8rem_auto_auto] sm:items-end">
      <Field id={`variant-${variant.id}-name`} label="Name" error={nameError}>
        <Input
          id={`variant-${variant.id}-name`}
          value={variant.name}
          maxLength={40}
          placeholder="Regular"
          aria-invalid={Boolean(nameError)}
          aria-describedby={nameError ? `variant-${variant.id}-name-error` : undefined}
          onChange={(event) => onChange({ name: event.target.value })}
        />
      </Field>
      <Field id={`variant-${variant.id}-price`} label="Price (Rs.)" error={priceError}>
        <Input
          id={`variant-${variant.id}-price`}
          inputMode="decimal"
          value={variant.price}
          placeholder="850"
          aria-invalid={Boolean(priceError)}
          aria-describedby={priceError ? `variant-${variant.id}-price-error` : undefined}
          onChange={(event) => onChange({ price: event.target.value })}
        />
      </Field>
      <div className="flex h-9 items-center gap-2">
        <Checkbox
          id={`variant-${variant.id}-available`}
          checked={variant.available}
          onCheckedChange={(checked) => onChange({ available: checked === true })}
        />
        <Label htmlFor={`variant-${variant.id}-available`}>Available</Label>
      </div>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label={`Remove ${variant.name || 'variant'}`}
        disabled={!canRemove}
        onClick={onRemove}
      >
        <Trash2 />
      </Button>
    </div>
  )
}

function Field({
  id,
  label,
  error,
  className,
  children,
}: {
  id: string
  label: string
  error?: string
  className?: string
  children: ReactNode
}) {
  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  )
}

function readCount(value: string) {
  const parsed = Number.parseInt(value, 10)
  if (Number.isNaN(parsed)) return 0
  return Math.max(0, parsed)
}

function readOptionalCount(value: string) {
  if (!value.trim()) return null
  const parsed = Number.parseInt(value, 10)
  if (Number.isNaN(parsed)) return null
  return Math.max(0, parsed)
}

function firstErrorId(errors: Record<string, string>, item: MenuItem) {
  if (errors.name) return 'item-name'
  if (errors.price) return 'item-price'
  if (errors.description) return 'item-description'
  if (errors.variants) return 'item-variants-error'
  for (const variant of item.variants) {
    if (errors[`variant.${variant.id}.name`]) return `variant-${variant.id}-name`
    if (errors[`variant.${variant.id}.price`]) return `variant-${variant.id}-price`
  }
  if (errors.preparationMinutes) return 'item-prep'
  if (errors.imageUrls) return 'item-images'
  if (errors.categoryId) return 'item-category'
  for (const group of item.groups) {
    if (errors[`group.${group.id}.name`]) return `group-${group.id}-name`
    if (errors[`group.${group.id}.limits`]) return `group-${group.id}-min`
    for (const choice of group.choices) {
      if (errors[`choice.${choice.id}.name`]) return `choice-${choice.id}-name`
      if (errors[`choice.${choice.id}.priceAdjustment`]) return `choice-${choice.id}-price`
    }
  }
  return null
}
