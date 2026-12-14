import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

export function StoreFrame({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        'mx-auto w-full max-w-[var(--gs-max-width)] px-[var(--gs-gutter)]',
        className,
      )}
    >
      {children}
    </div>
  )
}

export function StoreSection({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <section className={cn('py-[var(--gs-section)]', className)}>
      <StoreFrame>{children}</StoreFrame>
    </section>
  )
}
