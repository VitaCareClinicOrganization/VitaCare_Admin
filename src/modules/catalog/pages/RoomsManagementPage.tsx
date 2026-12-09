'use client'

import { useState } from 'react'
import SystemCatalogCrudPage from './SystemCatalogCrudPage'

export default function RoomsManagementPage() {
  const [tab, setTab] = useState<'rooms' | 'room-specialties'>('rooms')

  return (
    <div>
      <div className="mb-5 flex flex-wrap gap-2 border-b border-slate-200">
        <button
          type="button"
          onClick={() => setTab('rooms')}
          className={`rounded-none -mb-px px-4 py-2.5 text-sm font-semibold cursor-pointer transition-colors ${
            tab === 'rooms'
              ? 'border-b-2 border-emerald-700 text-emerald-700'
              : 'border-b-2 border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Danh sách phòng khám
        </button>
        <button
          type="button"
          onClick={() => setTab('room-specialties')}
          className={`rounded-none -mb-px px-4 py-2.5 text-sm font-semibold cursor-pointer transition-colors ${
            tab === 'room-specialties'
              ? 'border-b-2 border-emerald-700 text-emerald-700'
              : 'border-b-2 border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Phòng theo chuyên khoa
        </button>
      </div>
      <SystemCatalogCrudPage key={tab} resource={tab} />
    </div>
  )
}
