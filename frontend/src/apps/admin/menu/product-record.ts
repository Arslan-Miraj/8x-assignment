import type { MenuItem } from '@/apps/admin/menu/menu-model'
import type { ProductInput, SellerProduct } from '@/shared/api/products'

export function menuItemFromProduct(product: SellerProduct): MenuItem {
  return {
    id: product.id,
    categoryId: product.collectionId ?? '',
    name: product.name,
    description: product.description,
    imageUrls: product.imageUrls,
    available: product.isAvailable,
    preparationMinutes: '',
    featured: product.featured,
    price: product.price,
    variants: product.variants.map((variant) => ({
      id: variant.id,
      name: variant.name,
      price: variant.price,
      available: variant.isAvailable,
      sortOrder: variant.sortOrder,
    })),
    groups: product.groups.map((group) => ({
      id: group.id,
      name: group.name,
      selectionType: group.selectionType,
      isRequired: group.isRequired,
      minSelections: group.minSelections,
      maxSelections: group.maxSelections,
      sortOrder: group.sortOrder,
      isActive: group.isActive,
      choices: group.choices.map((choice) => ({
        id: choice.id,
        name: choice.name,
        priceAdjustment: choice.priceAdjustment,
        isAvailable: choice.isAvailable,
        sortOrder: choice.sortOrder,
      })),
    })),
  }
}

export function productInputFromMenu(item: MenuItem): ProductInput {
  return {
    name: item.name.trim(),
    description: item.description.trim(),
    collectionId: item.categoryId,
    imageUrls: item.imageUrls.map((url) => url.trim()).filter(Boolean),
    isAvailable: item.available,
    featured: item.featured,
    price: item.price.trim(),
    variants: item.variants.map((variant, index) => ({
      name: variant.name.trim(),
      price: variant.price.trim(),
      isAvailable: variant.available,
      sortOrder: index,
    })),
    groups: item.groups.map((group, index) => ({
      name: group.name.trim(),
      selectionType: group.selectionType,
      isRequired: group.isRequired,
      minSelections: group.minSelections,
      maxSelections: group.selectionType === 'SINGLE' ? 1 : group.maxSelections,
      sortOrder: index,
      isActive: group.isActive,
      choices: group.choices.map((choice, choiceIndex) => ({
        name: choice.name.trim(),
        priceAdjustment: choice.priceAdjustment.trim(),
        isAvailable: choice.isAvailable,
        sortOrder: choiceIndex,
      })),
    })),
  }
}
