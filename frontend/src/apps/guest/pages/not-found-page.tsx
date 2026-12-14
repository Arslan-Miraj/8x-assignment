import { StoreSection } from '@/apps/guest/layout/store-frame'

export function GuestNotFoundPage() {
  return (
    <StoreSection>
      <h1 className="gs-h1">Page not found</h1>
      <p className="gs-body mt-4 text-[var(--gs-muted)]">
        This page is not part of this store.
      </p>
    </StoreSection>
  )
}
