import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { TableCsv } from '@/apps/admin/csv/table-csv'
import { ImagePicker } from '@/apps/admin/images/image-picker'
import { validateCategoryName } from '@/apps/admin/menu/menu-model'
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
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Textarea } from '@/components/ui/textarea'
import { ApiError } from '@/shared/api/client'
import {
  createCollection,
  deleteCollection,
  listCollections,
  renameCollection,
  type Collection,
} from '@/shared/api/collections'
import { listAllProducts } from '@/shared/api/products'
import { getAccessToken } from '@/shared/api/session'
const pageSize = 20

export function CollectionsPage() {
  const queryClient = useQueryClient()
  const token = getAccessToken()
  const products = useQuery({
    queryKey: ['products'],
    queryFn: ({ signal }) => listAllProducts(token ?? '', signal),
    enabled: Boolean(token),
  })
  const productCount = (collectionId: string) =>
    (products.data ?? []).filter((product) => product.collectionId === collectionId).length
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [adding, setAdding] = useState(false)
  const [viewingId, setViewingId] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [imageUrl, setImageUrl] = useState<string | null>(null)
  const [imagePending, setImagePending] = useState(false)
  const [error, setError] = useState('')
  const [renaming, setRenaming] = useState<{
    id: string
    name: string
    imageUrl: string | null
    error: string
    imagePending: boolean
  } | null>(null)
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null)

  const collections = useQuery({
    queryKey: ['collections', page, pageSize],
    queryFn: ({ signal }) => listCollections(token ?? '', { page, pageSize }, signal),
    enabled: Boolean(token),
  })

  const items = collections.data?.items ?? []
  const total = collections.data?.total ?? 0
  const pageCount = Math.max(1, Math.ceil(total / pageSize))
  const names = items.map((collection) => ({ id: collection.id, name: collection.name }))

  function refresh() {
    return queryClient.invalidateQueries({ queryKey: ['collections'] })
  }

  const create = useMutation({
    mutationFn: (input: { name: string; imageUrl: string | null }) =>
      createCollection(token ?? '', input),
    onSuccess: async () => {
      setName('')
      setImageUrl(null)
      setAdding(false)
      setPage(1)
      await refresh()
      toast.success('Collection added')
    },
    onError: (reason: unknown) => setError(messageFrom(reason)),
  })

  const rename = useMutation({
    mutationFn: (input: { id: string; name: string; imageUrl: string | null }) =>
      renameCollection(token ?? '', input.id, { name: input.name, imageUrl: input.imageUrl }),
    onSuccess: async () => {
      setRenaming(null)
      await refresh()
      toast.success('Collection renamed')
    },
    onError: (reason: unknown) => {
      setRenaming((current) => (current ? { ...current, error: messageFrom(reason) } : current))
    },
  })

  const remove = useMutation({
    mutationFn: (collectionId: string) => deleteCollection(token ?? '', collectionId),
    onSuccess: async () => {
      setPendingDeleteId(null)
      await refresh()
      toast.success('Collection deleted')
    },
    onError: (reason: unknown) => {
      setPendingDeleteId(null)
      toast.error(messageFrom(reason))
    },
  })

  function addCollection(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const nextError = validateCategoryName(name, names)
    setError(nextError)
    if (nextError || imagePending) return
    create.mutate({ name, imageUrl })
  }

  function saveRename() {
    if (!renaming || renaming.imagePending) return
    const nextError = validateCategoryName(renaming.name, names, renaming.id)
    if (nextError) {
      setRenaming({ ...renaming, error: nextError })
      return
    }
    rename.mutate({ id: renaming.id, name: renaming.name, imageUrl: renaming.imageUrl })
  }

  const pending = items.find((collection) => collection.id === pendingDeleteId)
  const query = search.trim().toLowerCase()
  const visible = items
    .map((collection, index) => ({ collection, index }))
    .filter(
      ({ collection }) =>
        !query ||
        collection.name.toLowerCase().includes(query) ||
        collection.slug.toLowerCase().includes(query),
    )
  const viewing = items.find((collection) => collection.id === viewingId) ?? null

  return (
    <div className="flex flex-col gap-6">
      <p className="max-w-2xl text-sm text-muted-foreground">
        Collections are saved to your store. Products in a collection are still managed on the{' '}
        <Link to="/admin/products" className="font-medium text-primary underline-offset-4 hover:underline">
          Products
        </Link>{' '}
        page in this browser.
      </p>

      <Card>
        <CardHeader className="border-b">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="w-full sm:max-w-xs">
              <Label htmlFor="collection-search" className="sr-only">
                Search collections
              </Label>
              <Input
                id="collection-search"
                value={search}
                placeholder="Search collections"
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
            <div className="flex flex-wrap items-center justify-end gap-2">
              <TableCsv
                filename="collections.csv"
                headers={['Name', 'Quantity', 'Status']}
                rows={visible.map(({ collection }) => [
                  collection.name,
                  String(productCount(collection.id)),
                  collection.isActive ? 'Active' : 'Inactive',
                ])}
              />
              <Button type="button" onClick={() => setAdding(true)}>
                <Plus />
                Add
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="px-0">
          {!token ? (
            <p className="px-6 py-8 text-sm text-destructive">Sign in to see your collections.</p>
          ) : collections.isPending ? (
            <p className="px-6 py-8 text-sm text-muted-foreground">Loading collections.</p>
          ) : collections.isError ? (
            <p className="px-6 py-8 text-sm text-destructive">{messageFrom(collections.error)}</p>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-14 pl-6">ID</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Quantity</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="pr-6 text-right">
                      <span className="sr-only">Actions</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="px-6 py-8 text-center text-muted-foreground">
                        No collections yet.
                      </TableCell>
                    </TableRow>
                  ) : visible.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="px-6 py-8 text-center text-muted-foreground">
                        No collections match that search.
                      </TableCell>
                    </TableRow>
                  ) : (
                    visible.map(({ collection, index }) => (
                      <CollectionRow
                        key={collection.id}
                        collection={collection}
                        rowNumber={(page - 1) * pageSize + index + 1}
                        quantity={productCount(collection.id)}
                        onOpen={() => setViewingId(collection.id)}
                        onRename={() =>
                          setRenaming({
                            id: collection.id,
                            name: collection.name,
                            imageUrl: collection.imageUrl,
                            error: '',
                            imagePending: false,
                          })
                        }
                        onDelete={() => setPendingDeleteId(collection.id)}
                      />
                    ))
                  )}
                </TableBody>
              </Table>
              <div className="flex items-center justify-end gap-2 px-6 py-4">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((current) => current - 1)}
                >
                  Previous
                </Button>
                <span className="text-sm text-muted-foreground">
                  Page {page} of {pageCount}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= pageCount}
                  onClick={() => setPage((current) => current + 1)}
                >
                  Next
                </Button>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <Sheet
        open={adding}
        onOpenChange={(open) => {
          setAdding(open)
          if (!open) {
            setName('')
            setImageUrl(null)
            setError('')
            setImagePending(false)
          }
        }}
      >
        <SheetContent className="w-full gap-0 overflow-hidden p-0 sm:max-w-md">
          <SheetHeader className="border-b pr-12">
            <SheetTitle>Add collection</SheetTitle>
            <SheetDescription>A collection groups products on your storefront.</SheetDescription>
          </SheetHeader>
          <form className="flex min-h-0 flex-1 flex-col" onSubmit={addCollection}>
            <div className="flex flex-1 flex-col gap-4 overflow-y-auto p-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="new-collection">Name</Label>
                <Input
                  id="new-collection"
                  value={name}
                  maxLength={40}
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? 'new-collection-error' : undefined}
                  onChange={(event) => {
                    setName(event.target.value)
                    if (error) setError('')
                  }}
                />
                {error ? (
                  <p id="new-collection-error" className="text-sm text-destructive">
                    {error}
                  </p>
                ) : null}
              </div>
              <ImagePicker
                id="new-collection-image"
                label="Image"
                hint="A collection has one image."
                images={imageUrl ? [imageUrl] : []}
                onPending={setImagePending}
                onChange={(images) => setImageUrl(images[0] ?? null)}
              />
            </div>
            <SheetFooter className="border-t sm:flex-row sm:justify-end">
              <Button type="button" variant="outline" onClick={() => setAdding(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={create.isPending || imagePending}>
                Save collection
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>

      <Dialog
        open={viewing !== null}
        onOpenChange={(open) => {
          if (!open) setViewingId(null)
        }}
      >
        <DialogContent className="max-h-[min(85vh,40rem)] overflow-y-auto sm:max-w-lg">
          {viewing ? (
            <CollectionPreview
              collection={viewing}
              quantity={productCount(viewing.id)}
            />
          ) : null}
        </DialogContent>
      </Dialog>

      <Dialog
        open={renaming !== null}
        onOpenChange={(open) => {
          if (!open) setRenaming(null)
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit collection</DialogTitle>
            <DialogDescription>Update the name or the image. A collection has one image.</DialogDescription>
          </DialogHeader>
          <form
            className="flex flex-col gap-4"
            onSubmit={(event) => {
              event.preventDefault()
              saveRename()
            }}
          >
            <div className="flex flex-col gap-2">
              <Label htmlFor="rename-collection">Collection name</Label>
              <Input
                id="rename-collection"
                value={renaming?.name ?? ''}
                maxLength={40}
                aria-invalid={Boolean(renaming?.error)}
                aria-describedby={renaming?.error ? 'rename-collection-error' : undefined}
                onChange={(event) =>
                  setRenaming((current) =>
                    current ? { ...current, name: event.target.value, error: '' } : current,
                  )
                }
              />
              {renaming?.error ? (
                <p id="rename-collection-error" className="text-sm text-destructive">
                  {renaming.error}
                </p>
              ) : null}
            </div>
            <ImagePicker
              id="edit-collection-image"
              label="Image"
              hint="A collection has one image."
              images={renaming?.imageUrl ? [renaming.imageUrl] : []}
              onPending={(imagePending) =>
                setRenaming((current) => (current ? { ...current, imagePending } : current))
              }
              onChange={(images) =>
                setRenaming((current) =>
                  current ? { ...current, imageUrl: images[0] ?? null, error: '' } : current,
                )
              }
            />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setRenaming(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={rename.isPending || renaming?.imagePending}>
                Save
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={pendingDeleteId !== null}
        onOpenChange={(open) => {
          if (!open) setPendingDeleteId(null)
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete {pending?.name ?? 'this collection'}?</DialogTitle>
            <DialogDescription>
              This removes it from the store. A collection with child collections cannot be deleted.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setPendingDeleteId(null)}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={remove.isPending || !pendingDeleteId}
              onClick={() => {
                if (pendingDeleteId) remove.mutate(pendingDeleteId)
              }}
            >
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function CollectionRow({
  collection,
  rowNumber,
  quantity,
  onOpen,
  onRename,
  onDelete,
}: {
  collection: Collection
  rowNumber: number
  quantity: number
  onOpen: () => void
  onRename: () => void
  onDelete: () => void
}) {
  return (
    <TableRow className="cursor-pointer" onClick={onOpen}>
      <TableCell className="w-14 pl-6 tabular-nums text-muted-foreground">{rowNumber}</TableCell>
      <TableCell className="font-medium">
        <div className="flex items-center gap-3">
          {collection.imageUrl ? (
            <img src={collection.imageUrl} alt="" className="size-10 rounded-md object-cover" />
          ) : (
            <span className="size-10 rounded-md bg-muted" />
          )}
          {collection.name}
        </div>
      </TableCell>
      <TableCell className="tabular-nums">{quantity}</TableCell>
      <TableCell>
        {collection.isActive ? (
          <Badge variant="outline" className="border-transparent bg-emerald-100 text-emerald-950">
            Active
          </Badge>
        ) : (
          <Badge variant="outline" className="border-transparent bg-amber-100 text-amber-950">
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
            aria-label={`Edit ${collection.name}`}
            onClick={onRename}
          >
            <Pencil />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="hover:bg-red-100 hover:text-red-700"
            aria-label={`Delete ${collection.name}`}
            onClick={onDelete}
          >
            <Trash2 />
          </Button>
        </div>
      </TableCell>
    </TableRow>
  )
}

function CollectionPreview({ collection, quantity }: { collection: Collection; quantity: number }) {
  return (
    <>
      <DialogHeader>
        <DialogTitle>{collection.name}</DialogTitle>
        <DialogDescription>Collection details</DialogDescription>
      </DialogHeader>
      <form className="flex flex-col gap-4" onSubmit={(event) => event.preventDefault()}>
        <fieldset disabled className="flex flex-col gap-4">
          {collection.imageUrl ? (
            <img src={collection.imageUrl} alt="" className="h-40 w-full rounded-md object-cover" />
          ) : (
            <span className="flex h-40 w-full items-center justify-center rounded-md bg-muted text-sm text-muted-foreground">
              No image
            </span>
          )}
          <div className="flex flex-col gap-2">
            <Label htmlFor={`view-name-${collection.id}`}>Name</Label>
            <Input id={`view-name-${collection.id}`} value={collection.name} readOnly />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor={`view-slug-${collection.id}`}>Slug</Label>
            <Input id={`view-slug-${collection.id}`} value={collection.slug} readOnly />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor={`view-description-${collection.id}`}>Description</Label>
            <Textarea id={`view-description-${collection.id}`} value={collection.description ?? ''} readOnly />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor={`view-quantity-${collection.id}`}>Quantity</Label>
              <Input id={`view-quantity-${collection.id}`} value={String(quantity)} readOnly />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor={`view-status-${collection.id}`}>Status</Label>
              <Input
                id={`view-status-${collection.id}`}
                value={collection.isActive ? 'Active' : 'Inactive'}
                readOnly
              />
            </div>
          </div>
        </fieldset>
      </form>
    </>
  )
}

function messageFrom(reason: unknown) {
  if (reason instanceof ApiError) return reason.message
  return 'Something went wrong. Try again.'
}
