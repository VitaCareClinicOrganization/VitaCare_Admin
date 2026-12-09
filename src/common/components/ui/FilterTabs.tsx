import React from 'react'

export interface FilterTabItem {
  id: string
  label: string
  count?: number
  activeClassName?: string
  activeCountClassName?: string
}

export interface FilterTabsProps {
  tabs: FilterTabItem[]
  active: string
  onChange: (id: string) => void
  size?: 'xs' | 'sm' | 'md'
  tone?: 'emerald' | 'soft' | 'dark' | 'slate'
  className?: string
}

export function FilterTabs({
  tabs,
  active,
  onChange,
  size = 'sm',
  tone = 'dark',
  className = '',
}: FilterTabsProps) {
  const pad = size === 'xs' ? 'px-2.5 py-1 text-xs' : size === 'sm' ? 'px-3 py-1.5 text-xs' : 'px-4 py-2 text-sm'

  return (
    <div className={`flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5 max-w-full [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden ${className}`}>
      {tabs.map((tab) => {
        const isSelected = active === tab.id
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChange(tab.id)}
            className={`flex items-center gap-1.5 font-semibold rounded border transition-all cursor-pointer shrink-0 whitespace-nowrap ${pad} ${
              isSelected
                ? tab.activeClassName
                  ? tab.activeClassName
                  : tone === 'emerald'
                    ? 'bg-emerald-700 text-white border-emerald-700 shadow-xs'
                    : tone === 'soft'
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      : 'bg-slate-900 text-white border-slate-900 shadow-xs'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <span>{tab.label}</span>
            {tab.count !== undefined && (
              <span
                className={`px-1.5 py-0.2 rounded text-[10px] font-bold ${
                  isSelected
                    ? tab.activeCountClassName
                      ? tab.activeCountClassName
                      : tone === 'emerald'
                        ? 'bg-emerald-800 text-white'
                        : tone === 'soft'
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-slate-800 text-slate-200'
                    : 'bg-slate-100 text-slate-500'
                }`}
              >
                {tab.count}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}
