import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { TableCsv } from '@/apps/admin/csv/table-csv'
import { MenuItemEditor } from '@/apps/admin/menu/menu-item-editor'
import {
  createBlankItem,
  formatExtraPrice,
  formatRupees,
  selectionSummary,
  type MenuItem,
} from '@/apps/admin/menu/menu-model'
import { menuItemFromProduct, productInputFromMenu } from '@/apps/admin/menu/product-record'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { ApiError } from '@/shared/api/client'
import { listAllCollections } from '@/shared/api/collections'
import { createProduct, deleteProduct, listAllProducts, updateProduct } from '@/shared/api/products'
import { getAccessToken } from '@/shared/api/session'

const pageSize = 10

export function ProductsPage() {
  const token = getAccessToken()
  const queryClient = useQueryClient()
  const productsQuery = useQuery({
    queryKey: ['products'],
    queryFn: ({ signal }) => listAllProducts(token ?? '', signal),
    enabled: Boolean(token),
  })
  const catalogItems = (productsQuery.data ?? []).map(menuItemFromProduct)
  const [collectionId, setCollectionId] = useState('all')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [editing, setEditing] = useState<{ item: MenuItem; isNew: boolean } | null>(null)
  const [viewingId, setViewingId] = useState<string | null>(null)
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null)
  const collectionsQuery = useQuery({
    queryKey: ['collections', 'options'],
    queryFn: ({ signal }) => listAllCollections(token ?? '', signal),
    enabled: Boolean(token),
  })
  const collections = collectionsQuery.data ?? []
  const selectedCollection = collections.find((collection) => collection.id === collectionId) ?? null
  if (
    collectionsQuery.isSuccess &&
    collectionId !== 'all' &&
    !collections.some((collection) => collection.id === collectionId)
  ) {
    setCollectionId('all')
  }
  const query = search.trim().toLowerCase()
  const visibleProducts = catalogItems
    .filter((product) => collectionId === 'all' || product.categoryId === collectionId)
    .filter((product) => !query || product.name.toLowerCase().includes(query))
    .map((product, index) => ({ product, index }))
    .sort(
      (left, right) =>
        Number(right.product.featured) - Number(left.product.featured) || left.index - right.index,
    )
    .map(({ product }) => product)
  const pageCount = Math.max(1, Math.ceil(visibleProducts.length / pageSize))
  const currentPage = Math.min(page, pageCount)
  const pageItems = visibleProducts.slice((currentPage - 1) * pageSize, currentPage * pageSize)
  const defaultCollectionId = selectedCollection?.id ?? collections[0]?.id ?? ''

  function saveProduct(product: MenuItem) {
    if (!token) {
      toast.error('Sign in to save products.')
      return
    }
    const request = editing?.isNew
      ? createProduct(token, productInputFromMenu(product))
      : updateProduct(token, product.id, productInputFromMenu(product))
    void request
      .then(async () => {
        setEditing(null)
        if (collectionId !== 'all') setCollectionId(product.categoryId)
        await queryClient.invalidateQueries({ queryKey: ['products'] })
        toast.success('Product saved')
      })
      .catch((reason: unknown) => {
        toast.error(reason instanceof ApiError ? reason.message : 'The product could not be saved.')
      })
  }

  function confirmDelete() {
    if (!pendingDeleteId || !token) return
    void deleteProduct(token, pendingDeleteId)
      .then(async () => {
        setPendingDeleteId(null)
        await queryClient.invalidateQueries({ queryKey: ['products'] })
        toast.success('Product deleted')
      })
      .catch((reason: unknown) => {
        toast.error(reason instanceof ApiError ? reason.message : 'The product could not be deleted.')
      })
  }

  const pendingProduct = catalogItems.find((product) => product.id === pendingDeleteId)
  const viewingProduct = catalogItems.find((product) => product.id === viewingId) ?? null
  const viewingCollection =
    collections.find((collection) => collection.id === viewingProduct?.categoryId)?.name ?? '—'

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader className="border-b">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="w-full sm:max-w-xs">
              <Label htmlFor="product-search" className="sr-only">
                Search products
              </Label>
              <Input
                id="product-search"
                value={search}
                placeholder="Search products"
                onChange={(event) => {
                  setSearch(event.target.value)
                  setPage(1)
                }}
              />
            </div>
            <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
              <div className="w-full sm:w-52">
                <Label htmlFor="product-collection-filter" className="sr-only">
                  Collection
                </Label>
                <Select
                  value={collectionId}
                  onValueChange={(value) => {
                    setCollectionId(value)
                    setPage(1)
                  }}
                >
                  <SelectTrigger id="product-collection-filter" className="w-full">
                    <SelectValue placeholder="All collections" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All collections</SelectItem>
                    {collections.map((collection) => (
                      <SelectItem key={collection.id} value={collection.id}>
                        {collection.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <TableCsv
                filename="products.csv"
                headers={['Name', 'Collection', 'Price', 'Status']}
                rows={visibleProducts.map((product) => [
                  product.name,
                  collections.find((collection) => collection.id === product.categoryId)?.name ?? '',
                  product.price,
                  product.available ? 'Available' : 'Unavailable',
                ])}
              />
              <Button
                type="button"
                disabled={!defaultCollectionId}
                onClick={() => {
                  if (!defaultCollectionId) return
                  setEditing({ item: createBlankItem(defaultCollectionId), isNew: true })
                }}
              >
                <Plus />
                Add product
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="px-0">
          {collectionsQuery.isError && visibleProducts.length > 0 ? (
            <p className="px-6 pt-4 text-sm text-destructive">
              {collectionsQuery.error instanceof ApiError
                ? collectionsQuery.error.message
                : 'Collections could not be loaded.'}
            </p>
          ) : null}
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-14 pl-6">ID</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Collection</TableHead>
                <TableHead>Price</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="pr-6 text-right">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {!token ? (
                <TableRow>
                  <TableCell colSpan={6} className="px-6 py-8 text-center text-muted-foreground">
                    Sign in to see products.
                  </TableCell>
                </TableRow>
              ) : productsQuery.isPending ? (
                <TableRow>
                  <TableCell colSpan={6} className="px-6 py-8 text-center text-muted-foreground">
                    Loading products…
                  </TableCell>
                </TableRow>
              ) : productsQuery.isError ? (
                <TableRow>
                  <TableCell colSpan={6} className="px-6 py-8 text-center text-destructive">
                    {productsQuery.error instanceof ApiError
                      ? productsQuery.error.message
                      : 'Products could not be loaded.'}
                  </TableCell>
                </TableRow>
              ) : collectionsQuery.isPending && visibleProducts.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="px-6 py-8 text-center text-muted-foreground">
                    Loading collections…
                  </TableCell>
                </TableRow>
              ) : collectionsQuery.isError && visibleProducts.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="px-6 py-8 text-center text-destructive">
                    {collectionsQuery.error instanceof ApiError
                      ? collectionsQuery.error.message
                      : 'Collections could not be loaded.'}
                  </TableCell>
                </TableRow>
              ) : collectionsQuery.isSuccess && collections.length === 0 && visibleProducts.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="px-6 py-8 text-center text-muted-foreground">
                    <Link
                      to="/admin/collections"
                      className="font-medium text-primary underline-offset-4 hover:underline"
                    >
                      Add a collection
                    </Link>{' '}
                    before adding products.
                  </TableCell>
                </TableRow>
              ) : visibleProducts.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="px-6 py-8 text-center text-muted-foreground">
                    {query
                      ? 'No products match that search.'
                      : selectedCollection
                        ? `No products in ${selectedCollection.name} yet.`
                        : 'No products yet.'}
                  </TableCell>
                </TableRow>
              ) : (
                pageItems.map((product, index) => (
                  <TableRow
                    key={product.id}
                    className="cursor-pointer"
                    onClick={() => setViewingId(product.id)}
                  >
                    <TableCell className="pl-6 tabular-nums text-muted-foreground">
                      {(currentPage - 1) * pageSize + index + 1}
                    </TableCell>
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-3">
                        {product.imageUrls[0] ? (
                          <img
                            src={product.imageUrls[0]}
                            alt=""
                            className="size-10 rounded-md object-cover"
                          />
                        ) : (
                          <span className="size-10 rounded-md bg-muted" />
                        )}
                        {product.name}
                      </div>
                    </TableCell>
                    <TableCell>
                      {collections.find((collection) => collection.id === product.categoryId)?.name ?? '—'}
                    </TableCell>
                    <TableCell className="tabular-nums">{formatRupees(product.price)}</TableCell>
                    <TableCell>
                      {product.available ? (
                        <Badge
                          variant="outline"
                          className="border-transparent bg-emerald-100 text-emerald-950"
                        >
                          Active
                        </Badge>
                      ) : (
                        <Badge
                          variant="outline"
                          className="border-transparent bg-amber-100 text-amber-950"
                        >
                          Inactive
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="pr-6 text-right" onClick={(event) => event.stopPropagation()}>
                      <div className="flex justify-end gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          className="hover:bg-sky-100 hover:text-sky-700"
                          aria-label={`Edit ${product.name}`}
                          onClick={() => setEditing({ item: structuredClone(product), isNew: false })}
                        >
                          <Pencil />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          className="hover:bg-red-100 hover:text-red-700"
                          aria-label={`Delete ${product.name}`}
                          onClick={() => setPendingDeleteId(product.id)}
                        >
                          <Trash2 />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
          {visibleProducts.length > 0 ? (
            <div className="flex items-center justify-end gap-2 border-t px-6 py-4">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={currentPage <= 1}
                onClick={() => setPage(currentPage - 1)}
              >
                Previous
              </Button>
              <span className="text-sm text-muted-foreground">
                Page {currentPage} of {pageCount}
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={currentPage >= pageCount}
                onClick={() => setPage(currentPage + 1)}
              >
                Next
              </Button>
            </div>
          ) : null}
        </CardContent>
      </Card>

      <Dialog
        open={viewingProduct !== null}
        onOpenChange={(open) => {
          if (!open) setViewingId(null)
        }}
      >
        <DialogContent className="max-h-[min(85vh,40rem)] overflow-y-auto sm:max-w-lg">
          {viewingProduct ? (
            <ProductPreview product={viewingProduct} collectionName={viewingCollection} />
          ) : null}
        </DialogContent>
      </Dialog>

      {editing ? (
        <MenuItemEditor
          key={editing.item.id}
          item={editing.item}
          isNew={editing.isNew}
          categories={collections.map((collection) => ({
            id: collection.id,
            name: collection.name,
          }))}
          onOpenChange={(open) => {
            if (!open) setEditing(null)
          }}
          onSave={saveProduct}
        />
      ) : null}

      <Dialog
        open={pendingDeleteId !== null}
        onOpenChange={(open) => {
          if (!open) setPendingDeleteId(null)
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete {pendingProduct?.name ?? 'this product'}?</DialogTitle>
            <DialogDescription>
              This removes the product and its customization from this browser.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setPendingDeleteId(null)}>
              Cancel
            </Button>
            <Button type="button" variant="destructive" onClick={confirmDelete}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function ProductPreview({
  product,
  collectionName,
}: {
  product: MenuItem
  collectionName: string
}) {
  return (
    <>
      <DialogHeader>
        <DialogTitle>{product.name}</DialogTitle>
        <DialogDescription>
          {collectionName} · {formatRupees(product.price)}
        </DialogDescription>
      </DialogHeader>
      <div className="flex flex-wrap items-center gap-2">
        {product.available ? (
          <Badge variant="outline" className="border-transparent bg-emerald-100 text-emerald-950">
            Active
          </Badge>
        ) : (
          <Badge variant="outline" className="border-transparent bg-amber-100 text-amber-950">
            Inactive
          </Badge>
        )}
        {product.featured ? <Badge variant="outline">Featured</Badge> : null}
        {product.preparationMinutes.trim() ? (
          <span className="text-sm text-muted-foreground">{product.preparationMinutes.trim()} min</span>
        ) : null}
      </div>
      {product.imageUrls.length > 0 ? (
        <div className="flex gap-2 overflow-x-auto">
          {product.imageUrls.map((url, index) => (
            <img
              key={`${url}-${index}`}
              src={url}
              alt={index === 0 ? `${product.name} featured` : ''}
              className="size-16 rounded-md object-cover"
            />
          ))}
        </div>
      ) : null}
      {product.description.trim() ? <p className="text-sm">{product.description}</p> : null}
      <div className="flex flex-col gap-2">
        <p className="text-sm font-medium">Variants</p>
        <ul className="flex flex-col gap-1 text-sm">
          {product.variants.map((variant) => (
            <li key={variant.id} className="flex items-center justify-between gap-3">
              <span>
                {variant.name}
                {variant.available ? '' : ' · Unavailable'}
              </span>
              <span className="tabular-nums">{formatRupees(variant.price)}</span>
            </li>
          ))}
        </ul>
      </div>
      <div className="flex flex-col gap-2">
        <p className="text-sm font-medium">Customization</p>
        {product.groups.length === 0 ? (
          <p className="text-sm text-muted-foreground">No customization groups.</p>
        ) : (
          product.groups.map((group) => (
            <div key={group.id} className="flex flex-col gap-1">
              <p className="text-sm">{group.name}</p>
              <p className="text-xs text-muted-foreground">{selectionSummary(group)}</p>
              <ul className="flex flex-col gap-1 text-sm text-muted-foreground">
                {group.choices.map((choice) => (
                  <li key={choice.id}>
                    {choice.name} · {formatExtraPrice(choice.priceAdjustment)}
                    {choice.isAvailable ? '' : ' · Unavailable'}
                  </li>
                ))}
              </ul>
            </div>
          ))
        )}
      </div>
    </>
  )
}
