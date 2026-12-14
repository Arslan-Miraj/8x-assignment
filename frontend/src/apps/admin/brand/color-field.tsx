import { cn } from '@/lib/utils'

const pickerFallback = '#0C0C10'

type BrandColorFieldProps = {
  value: string
  colors: readonly string[]
  onChange: (color: string) => void
  variant: 'onboarding' | 'settings'
  focusFirst?: boolean
}

export function BrandColorField({
  value,
  colors,
  onChange,
  variant,
  focusFirst = false,
}: BrandColorFieldProps) {
  const current = hexOrEmpty(value)
  const choices =
    !current || colors.some((color) => sameColor(color, current)) ? colors : [current, ...colors]
  const onboarding = variant === 'onboarding'

  return (
    <div className={onboarding ? 'm-color-field' : 'flex flex-col gap-3'}>
      <div
        className={onboarding ? 'm-swatches' : 'flex flex-wrap gap-3'}
        role="group"
        aria-label="Primary color"
      >
        {choices.map((color, index) => {
          const selected = sameColor(current, color)
          return (
            <button
              key={color}
              type="button"
              className={
                onboarding
                  ? selected
                    ? 'm-swatch is-selected'
                    : 'm-swatch'
                  : cn(
                      'size-10 rounded-full border border-black/10',
                      selected && 'ring-2 ring-offset-2 ring-foreground',
                    )
              }
              style={{ background: color }}
              aria-label={color}
              aria-pressed={selected}
              data-step-focus={focusFirst && index === 0 ? true : undefined}
              onClick={() => onChange(color.toUpperCase())}
            />
          )
        })}
      </div>
      <div className={onboarding ? 'm-color-custom' : 'flex flex-wrap items-center gap-3'}>
        <input
          type="color"
          className={onboarding ? 'm-color-input' : 'h-10 w-14 cursor-pointer rounded-md border border-input bg-transparent p-1'}
          value={current || pickerFallback}
          aria-label="Custom primary color"
          onChange={(event) => onChange(event.target.value.toUpperCase())}
        />
        <span className={onboarding ? undefined : 'text-sm text-muted-foreground'}>
          {current || 'Store default'}
        </span>
        {current ? (
          <button
            type="button"
            className={onboarding ? 'm-text-button' : 'text-sm font-medium underline-offset-4 hover:underline'}
            onClick={() => onChange('')}
          >
            Use default
          </button>
        ) : null}
      </div>
    </div>
  )
}

function hexOrEmpty(value: string) {
  const color = value.trim()
  return /^#[0-9A-Fa-f]{6}$/.test(color) ? color.toUpperCase() : ''
}

function sameColor(left: string, right: string) {
  return left.toLowerCase() === right.toLowerCase()
}
