import type { CSSProperties } from 'react'

export function guestBrandStyle(color: string | null | undefined): CSSProperties | undefined {
  if (!color) return undefined
  return {
    '--gs-accent': color,
    '--gs-accent-hover': color,
    '--gs-accent-soft': `color-mix(in srgb, ${color} 14%, white)`,
    '--gs-surface-alt': `color-mix(in srgb, ${color} 10%, white)`,
    '--gs-ink': color,
    '--gs-border': `${color}40`,
    '--gs-muted': `${color}ad`,
  } as CSSProperties
}
