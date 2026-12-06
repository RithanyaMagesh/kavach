import type { ComponentProps, ReactNode } from 'react'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline-danger'
type BtnSize = 'sm' | 'md' | 'lg' | 'xl'

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-primary text-on-primary hover:opacity-90',
  secondary: 'bg-surface text-ink border border-line hover:bg-subtle',
  ghost: 'text-ink hover:bg-subtle',
  danger: 'bg-danger text-white hover:opacity-90',
  'outline-danger': 'border border-danger/60 text-danger-text hover:bg-danger-soft',
}

const SIZES: Record<BtnSize, string> = {
  sm: 'h-8 px-2.5 text-[13px] font-medium gap-1.5',
  md: 'h-9 px-3.5 text-sm font-medium gap-2',
  lg: 'h-11 px-4 text-[15px] font-medium gap-2',
  xl: 'h-16 px-6 text-2xl font-semibold gap-3',
}

export function Button({
  variant = 'secondary',
  size = 'md',
  className = '',
  children,
  ...rest
}: ComponentProps<'button'> & { variant?: Variant; size?: BtnSize }) {
  return (
    <button
      type="button"
      className={`inline-flex shrink-0 items-center justify-center rounded-lg whitespace-nowrap transition-[background-color,opacity,color] duration-150 ease-out disabled:cursor-not-allowed disabled:opacity-50 ${VARIANTS[variant]} ${SIZES[size]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  )
}

type Tone = 'neutral' | 'safe' | 'warn' | 'danger' | 'primary'

const TONES: Record<Tone, string> = {
  neutral: 'bg-subtle text-muted',
  safe: 'bg-safe-soft text-safe',
  warn: 'bg-warn-soft text-warn',
  danger: 'bg-danger-soft text-danger-text',
  primary: 'bg-primary/10 text-primary',
}

export function Badge({ tone = 'neutral', children, className = '' }: { tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-medium whitespace-nowrap ${TONES[tone]} ${className}`}>
      {children}
    </span>
  )
}

export function Meter({ value, max, tone = 'primary', label }: { value: number; max: number; tone?: 'primary' | 'safe' | 'warn' | 'danger'; label: string }) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100))
  const fill = { primary: 'bg-primary', safe: 'bg-safe', warn: 'bg-warn', danger: 'bg-danger' }[tone]
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-subtle" role="progressbar" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={max}>
      <div className={`h-full rounded-full ${fill} transition-[width] duration-300 ease-out`} style={{ width: `${pct}%` }} />
    </div>
  )
}
