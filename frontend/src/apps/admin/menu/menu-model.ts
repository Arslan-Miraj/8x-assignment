export type SelectionType = 'SINGLE' | 'MULTIPLE'

export type MenuChoice = {
  id: string
  name: string
  priceAdjustment: string
  isAvailable: boolean
  sortOrder: number
}

export type MenuGroup = {
  id: string
  name: string
  selectionType: SelectionType
  isRequired: boolean
  minSelections: number
  maxSelections: number | null
  sortOrder: number
  isActive: boolean
  choices: MenuChoice[]
}

export type MenuVariant = {
  id: string
  name: string
  price: string
  available: boolean
  sortOrder: number
}

export type MenuItem = {
  id: string
  categoryId: string
  name: string
  description: string
  imageUrls: string[]
  available: boolean
  preparationMinutes: string
  featured: boolean
  price: string
  variants: MenuVariant[]
  groups: MenuGroup[]
}

export type MenuCategory = {
  id: string
  name: string
}

export type MenuDraft = {
  categories: MenuCategory[]
  items: MenuItem[]
}

const storageKey = 'shopfront-admin-menu-v2'

function emptyMenu(): MenuDraft {
  return { categories: [], items: [] }
}

export function loadMenu(): MenuDraft {
  try {
    const raw = localStorage.getItem(storageKey)
    if (!raw) return emptyMenu()
    const parsed: unknown = JSON.parse(raw)
    if (!isMenuDraft(parsed)) return emptyMenu()
    return {
      categories: parsed.categories,
      items: parsed.items.map((item) => normalizeStoredItem(item)),
    }
  } catch {
    return emptyMenu()
  }
}

export function saveMenu(menu: MenuDraft) {
  localStorage.setItem(storageKey, JSON.stringify(menu))
}

export function createBlankItem(categoryId: string): MenuItem {
  return {
    id: crypto.randomUUID(),
    categoryId,
    name: '',
    description: '',
    imageUrls: [],
    available: true,
    preparationMinutes: '',
    featured: false,
    price: '',
    variants: [],
    groups: [],
  }
}

export function createBlankVariant(sortOrder: number): MenuVariant {
  return {
    id: crypto.randomUUID(),
    name: '',
    price: '',
    available: true,
    sortOrder,
  }
}

export function createBlankGroup(sortOrder = 0): MenuGroup {
  return {
    id: crypto.randomUUID(),
    name: '',
    selectionType: 'SINGLE',
    isRequired: false,
    minSelections: 0,
    maxSelections: 1,
    sortOrder,
    isActive: true,
    choices: [createBlankChoice(0)],
  }
}

export function createBlankChoice(sortOrder = 0): MenuChoice {
  return {
    id: crypto.randomUUID(),
    name: '',
    priceAdjustment: '0',
    isAvailable: true,
    sortOrder,
  }
}

export function validateCategoryName(
  name: string,
  categories: MenuCategory[],
  ignoreId?: string,
) {
  const trimmed = name.trim()
  if (!trimmed) return 'Enter a collection name.'
  if (trimmed.length > 40) return 'Use 40 characters or fewer.'
  const duplicate = categories.some(
    (category) =>
      category.id !== ignoreId && category.name.toLowerCase() === trimmed.toLowerCase(),
  )
  if (duplicate) return 'That collection already exists.'
  return ''
}

export function validateMenuItem(item: MenuItem, categories: MenuCategory[]) {
  const errors: Record<string, string> = {}

  if (!item.name.trim()) errors.name = 'Enter a product name.'
  else if (item.name.trim().length > 80) errors.name = 'Use 80 characters or fewer.'

  if (item.description.trim().length > 500) {
    errors.description = 'Use 500 characters or fewer.'
  }

  if (!isMoney(item.price.trim())) {
    errors.price = 'Enter the base price, such as 850 or 850.50.'
  }

  item.variants.forEach((variant) => {
    if (!variant.name.trim()) errors[`variant.${variant.id}.name`] = 'Enter a variant name.'
    else if (variant.name.trim().length > 40) {
      errors[`variant.${variant.id}.name`] = 'Use 40 characters or fewer.'
    }
    if (!isMoney(variant.price.trim())) {
      errors[`variant.${variant.id}.price`] = 'Enter the selling price, such as 850 or 850.50.'
    }
  })

  if (item.imageUrls.some((url) => !isHttpUrl(url.trim()))) {
    errors.imageUrls = 'Upload a JPEG, PNG, WEBP, or GIF image.'
  }

  if (!categories.some((category) => category.id === item.categoryId)) {
    errors.categoryId = 'Choose a collection.'
  }

  if (item.preparationMinutes.trim() && !isWholeMinutes(item.preparationMinutes.trim())) {
    errors.preparationMinutes = 'Enter whole minutes, or leave preparation time blank.'
  }

  item.groups.forEach((group) => {
    if (!group.name.trim()) errors[`group.${group.id}.name`] = 'Enter a name for this choice group.'
    else if (group.name.trim().length > 80) {
      errors[`group.${group.id}.name`] = 'Use 80 characters or fewer.'
    }

    if (group.selectionType !== 'SINGLE' && group.selectionType !== 'MULTIPLE') {
      errors[`group.${group.id}.limits`] = 'Choose single or multiple.'
    }

    if (group.choices.length === 0) {
      errors[`group.${group.id}.limits`] = 'Add at least one choice.'
    }

    group.choices.forEach((choice) => {
      if (!choice.name.trim()) errors[`choice.${choice.id}.name`] = 'Enter a choice name.'
      else if (choice.name.trim().length > 80) {
        errors[`choice.${choice.id}.name`] = 'Use 80 characters or fewer.'
      }
      if (!isMoney(choice.priceAdjustment.trim())) {
        errors[`choice.${choice.id}.priceAdjustment`] = 'Enter 0 when this choice has no extra charge.'
      }
    })

    if (group.choices.length === 0) return

    const maximum = group.selectionType === 'SINGLE' ? 1 : group.maxSelections
    if (group.isRequired && group.minSelections < 1) {
      errors[`group.${group.id}.limits`] = 'A required group needs a minimum of at least 1.'
      return
    }
    if (group.minSelections < 0 || (maximum !== null && maximum < 1)) {
      errors[`group.${group.id}.limits`] = 'Minimum must be 0 or more, and maximum must be at least 1.'
      return
    }
    if (maximum !== null && maximum < group.minSelections) {
      errors[`group.${group.id}.limits`] = 'Maximum must be at least the minimum.'
      return
    }
    if (
      group.minSelections > group.choices.length ||
      (maximum !== null && maximum > group.choices.length)
    ) {
      const count = group.choices.length
      errors[`group.${group.id}.limits`] =
        `This group has ${count} ${count === 1 ? 'choice' : 'choices'}. Lower the minimum or maximum, or add another choice.`
    }
  })

  return errors
}

export function normalizeMenuItem(item: MenuItem): MenuItem {
  return {
    ...item,
    name: item.name.trim(),
    description: item.description.trim(),
    imageUrls: item.imageUrls.map((url) => url.trim()).filter(Boolean),
    variants: item.variants.map((variant, index) => ({
      ...variant,
      name: variant.name.trim(),
      price: variant.price.trim(),
      sortOrder: index,
    })),
    preparationMinutes: item.preparationMinutes.trim(),
    groups: item.groups.map((group, index) => ({
      ...group,
      name: group.name.trim(),
      maxSelections: group.selectionType === 'SINGLE' ? 1 : group.maxSelections,
      sortOrder: index,
      choices: group.choices.map((choice, choiceIndex) => ({
        ...choice,
        name: choice.name.trim(),
        priceAdjustment: choice.priceAdjustment.trim(),
        sortOrder: choiceIndex,
      })),
    })),
  }
}

export function formatRupees(amount: string) {
  const value = Number(amount)
  if (!Number.isFinite(value)) return 'Rs. —'
  const formatted = new Intl.NumberFormat('en-PK', {
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(value)
  return `Rs. ${formatted}`
}

export function formatExtraPrice(amount: string) {
  if (!isMoney(amount) || Number(amount) === 0) return 'No additional charge'
  return `+${formatRupees(amount)}`
}

export function extraPriceHint(amount: string) {
  const trimmed = amount.trim()
  if (!isMoney(trimmed)) return null
  return formatExtraPrice(trimmed)
}

export function selectionSummary(
  group: Pick<MenuGroup, 'selectionType' | 'isRequired' | 'isActive' | 'minSelections' | 'maxSelections'>,
) {
  const requirement = group.isRequired ? 'Required' : 'Optional'
  const availability = group.isActive ? '' : ' · Inactive'
  if (group.selectionType === 'SINGLE') return `${requirement} · Single${availability}`
  if (group.maxSelections == null) {
    if (group.minSelections === 0) return `${requirement} · Multiple${availability}`
    return `${requirement} · Multiple · at least ${group.minSelections}${availability}`
  }
  if (group.minSelections === group.maxSelections) {
    return `${requirement} · Multiple · pick ${group.minSelections}${availability}`
  }
  if (group.minSelections === 0) {
    return `${requirement} · Multiple · pick up to ${group.maxSelections}${availability}`
  }
  return `${requirement} · Multiple · pick ${group.minSelections} to ${group.maxSelections}${availability}`
}

export function formatVariantPrices(variants: MenuVariant[]) {
  const amounts = variants.map((variant) => variant.price.trim()).filter(isMoney).map(Number)
  if (amounts.length === 0) return 'Rs. —'
  const low = Math.min(...amounts)
  const high = Math.max(...amounts)
  if (low === high) return formatRupees(String(low))
  return `${formatRupees(String(low))} – ${formatRupees(String(high))}`
}

function storedVariants(item: MenuItem & { price?: string; variants?: unknown }): MenuVariant[] {
  if (Array.isArray(item.variants)) {
    const variants = item.variants.flatMap((entry, index) => {
      if (!entry || typeof entry !== 'object') return []
      const variant = entry as Partial<MenuVariant>
      return [
        {
          id: typeof variant.id === 'string' ? variant.id : crypto.randomUUID(),
          name: typeof variant.name === 'string' ? variant.name : '',
          price: typeof variant.price === 'string' ? variant.price : '',
          available: variant.available !== false,
          sortOrder: index,
        },
      ]
    })
    if (variants.length > 0) return variants
  }

  const price = typeof item.price === 'string' ? item.price : ''
  return [
    {
      id: crypto.randomUUID(),
      name: price.trim() ? 'Regular' : '',
      price,
      available: true,
      sortOrder: 0,
    },
  ]
}

function storedGroups(value: unknown): MenuGroup[] {
  if (!Array.isArray(value)) return []
  return value.flatMap((entry, index) => {
    if (!entry || typeof entry !== 'object') return []
    const group = entry as Partial<MenuGroup> & {
      required?: boolean
      choices?: unknown
    }
    const selectionType: SelectionType =
      group.selectionType === 'MULTIPLE' || group.selectionType === 'SINGLE'
        ? group.selectionType
        : group.maxSelections === 1
          ? 'SINGLE'
          : 'MULTIPLE'
    const choices = storedChoices(group.choices)
    return [
      {
        id: typeof group.id === 'string' ? group.id : crypto.randomUUID(),
        name: typeof group.name === 'string' ? group.name : '',
        selectionType,
        isRequired: typeof group.isRequired === 'boolean' ? group.isRequired : group.required === true,
        minSelections: typeof group.minSelections === 'number' ? group.minSelections : 0,
        maxSelections:
          selectionType === 'SINGLE'
            ? 1
            : typeof group.maxSelections === 'number'
              ? group.maxSelections
              : null,
        sortOrder: index,
        isActive: group.isActive !== false,
        choices,
      },
    ]
  })
}

function storedChoices(value: unknown): MenuChoice[] {
  if (!Array.isArray(value)) return [createBlankChoice(0)]
  const choices = value.flatMap((entry, index) => {
    if (!entry || typeof entry !== 'object') return []
    const choice = entry as Partial<MenuChoice> & { extraPrice?: string }
    const price =
      typeof choice.priceAdjustment === 'string'
        ? choice.priceAdjustment
        : typeof choice.extraPrice === 'string'
          ? choice.extraPrice
          : '0'
    return [
      {
        id: typeof choice.id === 'string' ? choice.id : crypto.randomUUID(),
        name: typeof choice.name === 'string' ? choice.name : '',
        priceAdjustment: price,
        isAvailable: choice.isAvailable !== false,
        sortOrder: index,
      },
    ]
  })
  return choices.length > 0 ? choices : [createBlankChoice(0)]
}

function normalizeStoredItem(item: MenuItem & { imageUrl?: string; price?: string }): MenuItem {
  const legacy = typeof item.imageUrl === 'string' && item.imageUrl.trim() ? [item.imageUrl.trim()] : []
  const imageUrls = Array.isArray(item.imageUrls)
    ? item.imageUrls.filter((url): url is string => typeof url === 'string' && url.trim().length > 0)
    : legacy
  return {
    id: item.id,
    categoryId: item.categoryId,
    name: item.name,
    description: item.description,
    imageUrls,
    variants: storedVariants(item),
    available: item.available,
    preparationMinutes: item.preparationMinutes,
    featured: item.featured,
    price: item.price ?? '',
    groups: storedGroups(item.groups),
  }
}

function isMenuDraft(value: unknown): value is MenuDraft {
  if (!value || typeof value !== 'object') return false
  const draft = value as MenuDraft
  return Array.isArray(draft.categories) && Array.isArray(draft.items)
}

function isMoney(value: string) {
  return /^(?:0|[1-9]\d*)(?:\.\d{1,2})?$/.test(value)
}

function isWholeMinutes(value: string) {
  return /^[1-9]\d*$/.test(value)
}

function isHttpUrl(value: string) {
  try {
    const url = new URL(value)
    return url.protocol === 'http:' || url.protocol === 'https:'
  } catch {
    return false
  }
}
