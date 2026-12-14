import { useEffect, useState } from 'react'
import { loadMenu, saveMenu, type MenuDraft } from '@/apps/admin/menu/menu-model'

export function useCatalog() {
  const [catalog, setCatalog] = useState<MenuDraft>(loadMenu)

  useEffect(() => {
    saveMenu(catalog)
  }, [catalog])

  return [catalog, setCatalog] as const
}
