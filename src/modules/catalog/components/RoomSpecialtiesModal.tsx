'use client'

import { useEffect, useState } from 'react'
import { Loader2, X } from 'lucide-react'
import { apiErrorMessage } from '@/lib/api-client'
import { createCatalog, listCatalog, updateCatalog } from '../services/catalogService'

interface RoomSpecialtiesModalProps {
  room: any | null
  specialties: any[]
  onClose: () => void
  onSaved: () => Promise<void>
}

export default function RoomSpecialtiesModal({
  room,
  specialties,
  onClose,
  onSaved,
}: RoomSpecialtiesModalProps) {
  const [selectedIds, setSelectedIds] = useState<number[]>([])
  const [existingLinks, setExistingLinks] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!room) return
    let active = true
    setLoading(true)
    setError('')
    listCatalog('room-specialties')
      .then((rows) => {
        if (!active) return
        const links = (rows || []).filter((r: any) => Number(r.roomId) === Number(room.id))
        setExistingLinks(links)
        setSelectedIds(
          links
            .filter((r: any) => r.isActive !== false)
            .map((r: any) => Number(r.specialtyId || r.specialty?.id))
            .filter(Boolean),
        )
      })
      .catch((err) => {
        if (active) setError(apiErrorMessage(err, 'Không tải được chuyên khoa của phòng.'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [room])

  if (!room) return null

  const toggle = (specialtyId: number) => {
    setSelectedIds((prev) =>
      prev.includes(specialtyId) ? prev.filter((id) => id !== specialtyId) : [...prev, specialtyId],
    )
  }

  const handleSave = async () => {
    setSaving(true)
    setError('')
    try {
      const linkBySpecId = new Map(
        existingLinks.map((l: any) => [Number(l.specialtyId || l.specialty?.id), l]),
      )
      for (const spec of specialties) {
        const specId = Number(spec.id)
        const shouldActive = selectedIds.includes(specId)
        const existing = linkBySpecId.get(specId)
        if (existing) {
          const currentlyActive = existing.isActive !== false
          if (currentlyActive !== shouldActive) {
            await updateCatalog('room-specialties', existing.id, {
              roomId: Number(room.id),
              specialtyId: specId,
              priority: existing.priority ?? 1,
              isActive: shouldActive,
            })
          }
        } else if (shouldActive) {
          await createCatalog('room-specialties', {
            roomId: Number(room.id),
            specialtyId: specId,
            priority: 1,
            isActive: true,
          })
        }
      }
      await onSaved()
      onClose()
    } catch (err) {
      setError(apiErrorMessage(err, 'Không lưu được chuyên khoa cho phòng khám.'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={() => !saving && onClose()}
    >
      <div
        className="bg-white rounded shadow-2xl max-w-lg w-full p-6 border border-slate-200 flex flex-col max-h-[85vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-base font-bold text-slate-900">Gán chuyên khoa cho phòng khám</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {room.name} {room.branch?.name ? `— ${room.branch.name}` : ''}
            </p>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="p-1 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {error && (
          <div className="mt-3 rounded border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 font-medium">
            {error}
          </div>
        )}

        <div className="py-4 overflow-y-auto flex-1">
          {loading ? (
            <div className="py-10 flex items-center justify-center gap-2 text-xs text-slate-500">
              <Loader2 className="w-4 h-4 animate-spin text-emerald-700" />
              <span>Đang tải chuyên khoa...</span>
            </div>
          ) : specialties.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-8">Chưa có chuyên khoa nào.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {specialties.map((spec: any) => {
                const specId = Number(spec.id)
                const checked = selectedIds.includes(specId)
                return (
                  <label
                    key={specId}
                    className={`flex items-center gap-2.5 p-2.5 rounded border text-xs cursor-pointer transition-colors ${
                      checked
                        ? 'border-slate-300 bg-slate-50/60 text-slate-900 font-medium'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={saving}
                      onChange={() => toggle(specId)}
                      className="rounded accent-emerald-700 cursor-pointer"
                    />
                    <span className="truncate">{spec.name}</span>
                  </label>
                )
              })}
            </div>
          )}
        </div>

        <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-2">
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="rounded border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer disabled:opacity-60"
          >
            Hủy
          </button>
          <button
            type="button"
            disabled={saving || loading}
            onClick={() => void handleSave()}
            className="inline-flex items-center gap-1.5 rounded bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>Lưu chuyên khoa</span>
          </button>
        </div>
      </div>
    </div>
  )
}
