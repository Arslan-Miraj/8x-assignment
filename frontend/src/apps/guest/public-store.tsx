import { createContext, useContext, type ReactNode } from 'react'
import type { PublicStore } from '@/shared/api/stores'

const PublicStoreContext = createContext<PublicStore | null>(null)

export function PublicStoreProvider({
  store,
  children,
}: {
  store: PublicStore | null
  children: ReactNode
}) {
  return <PublicStoreContext.Provider value={store}>{children}</PublicStoreContext.Provider>
}

export function usePublicStore() {
  return useContext(PublicStoreContext)
}
