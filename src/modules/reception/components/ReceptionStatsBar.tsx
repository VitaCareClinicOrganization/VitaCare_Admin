'use client'

import React from 'react'
import ReceptionStatCard, { type ReceptionStatCardProps } from './ReceptionStatCard'

interface ReceptionStatsBarProps {
  stats: {
    all: number
    pendingCheckin: number
    unpaid: number
    checkedIn: number
    completed: number
    cancelled: number
  }
  dashFilter: string
  setDashFilter: (val: string) => void
  statusFilter?: string
}

export default function ReceptionStatsBar({
  stats,
  dashFilter,
  setDashFilter,
  statusFilter,
}: ReceptionStatsBarProps) {
  const selectedFilter = dashFilter || ({
    pending: 'awaiting_reception', confirmed: 'checked_in', examined: 'completed', cancelled: 'cancelled',
  } as Record<string, string>)[statusFilter || 'all'] || ''
  const cards: { id: string; label: string; val: number; hint: string; tone: ReceptionStatCardProps['tone'] }[] = [
    {
      id: '',
      label: 'Tất cả lịch hẹn',
      val: stats.all,
      hint: 'Toàn bộ danh sách',
      tone: 'slate',
    },
    {
      id: 'awaiting_reception',
      label: 'Chờ tiếp nhận',
      val: stats.pendingCheckin + stats.unpaid,
      hint: 'Chờ thu phí hoặc check-in',
      tone: 'amber',
    },
    {
      id: 'checked_in',
      label: 'Đã check-in',
      val: stats.checkedIn,
      hint: 'Đang đợi vào khám',
      tone: 'emerald',
    },
    {
      id: 'completed',
      label: 'Đã khám',
      val: stats.completed,
      hint: 'Hoàn thành ca khám',
      tone: 'blue',
    },
    {
      id: 'cancelled',
      label: 'Đã hủy',
      val: stats.cancelled,
      hint: 'Đã hủy hoặc quá giờ hẹn',
      tone: 'cancelled',
    },
  ]

  return (
    <section className="mb-6" aria-label="Tóm tắt công việc tiếp nhận">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {cards.map((c) => {
          const isSelected = selectedFilter === c.id
          return (
            <ReceptionStatCard
              key={c.id || 'all'}
              label={c.label}
              value={c.val}
              detail={c.hint}
              tone={c.tone}
              selected={isSelected}
              onClick={() => setDashFilter(isSelected && c.id !== '' ? '' : c.id)}
            />
          )
        })}
      </div>

    </section>
  )
}
