'use client'

import type { ReactNode } from 'react'

type StatTone = 'slate' | 'amber' | 'blue' | 'emerald' | 'rose' | 'cancelled'

export interface ReceptionStatCardProps {
  label: string
  value: ReactNode
  detail?: ReactNode
  tone?: StatTone
  loading?: boolean
  selected?: boolean
  onClick?: () => void
  title?: string
  className?: string
}

const tones: Record<StatTone, string> = {
  slate: 'bg-white text-slate-900',
  amber: 'bg-amber-50/40 text-amber-900',
  blue: 'bg-blue-50/40 text-blue-900',
  emerald: 'bg-emerald-50/40 text-emerald-900',
  rose: 'bg-rose-50/40 text-rose-900',
  cancelled: 'bg-slate-50/70 text-slate-600',
}
const borders: Record<StatTone, string> = {
  slate: 'border-slate-200/90', amber: 'border-amber-200', blue: 'border-blue-200',
  emerald: 'border-emerald-200', rose: 'border-rose-200', cancelled: 'border-slate-200',
}
const selectedTones: Record<StatTone, string> = {
  slate: 'bg-slate-200 text-slate-950',
  amber: 'bg-amber-100 text-amber-950',
  blue: 'bg-blue-100 text-blue-950',
  emerald: 'bg-emerald-100 text-emerald-950',
  rose: 'bg-rose-100 text-rose-950',
  cancelled: 'bg-slate-200 text-slate-900',
}

export default function ReceptionStatCard({
  label, value, detail, tone = 'slate', loading = false, selected,
  onClick, title, className = '',
}: ReceptionStatCardProps) {
  const content = <>
    <span className={`block text-[11px] uppercase tracking-wider ${selected ? 'font-extrabold text-current' : 'font-bold text-slate-500'}`}>{label}</span>
    <span className="mt-1 block break-words text-2xl font-extrabold">{loading ? '—' : value}</span>
    {detail != null && <span className={`mt-1 block text-[11px] ${selected ? 'font-medium text-current' : 'text-slate-400'}`}>{detail}</span>}
  </>
  const classes = `min-w-0 rounded border p-4 text-left transition-colors ${selected ? selectedTones[tone] : tones[tone]} ${borders[tone]} ${className}`

  return onClick ? (
    <button type="button" onClick={onClick} title={title} aria-pressed={selected} aria-busy={loading}
      className={`${classes} cursor-pointer hover:brightness-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600`}>
      {content}
    </button>
  ) : <div className={classes} title={title} aria-busy={loading}>{content}</div>
}
