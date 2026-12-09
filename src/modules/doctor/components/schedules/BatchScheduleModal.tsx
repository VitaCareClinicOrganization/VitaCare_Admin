'use client'

import React, { useMemo, useState } from 'react'
import { CLINIC_SESSIONS } from '@/common/constants/clinic-sessions'
import { Calendar, Clock, Layers, Check, AlertCircle } from 'lucide-react'
import { createBatchSchedules } from '@/modules/admin/services/schedules'
import { AdminButton, AdminInput, AdminModal, AdminSelect } from '@/common/components/ui'
import { filterRoomsForDoctor } from './scheduleUtils'

interface Props {
  isOpen: boolean
  onClose: () => void
  doctors: any[]
  branches: any[]
  rooms: any[]
  onSuccess?: () => Promise<void> | void
  initialDoctorId?: string
  initialBranchId?: string
  initialDate?: string
}

const DAYS_OF_WEEK = [
  { id: 1, label: 'Thứ 2', short: 'T2' },
  { id: 2, label: 'Thứ 3', short: 'T3' },
  { id: 3, label: 'Thứ 4', short: 'T4' },
  { id: 4, label: 'Thứ 5', short: 'T5' },
  { id: 5, label: 'Thứ 6', short: 'T6' },
  { id: 6, label: 'Thứ 7', short: 'T7' },
  { id: 0, label: 'Chủ Nhật', short: 'CN' },
]

const SHIFT_OPTIONS = CLINIC_SESSIONS.map((session) => ({ ...session, label: `Ca ${session.label}` }))

const formatYMD = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

export default function BatchScheduleModal({
  isOpen,
  onClose,
  doctors,
  branches,
  rooms,
  onSuccess,
  initialDoctorId,
  initialBranchId,
  initialDate,
}: Props) {
  const today = useMemo(() => formatYMD(new Date()), [])
  const defaultEnd = useMemo(() => {
    const d = new Date()
    d.setDate(d.getDate() + 14) // +2 weeks
    return formatYMD(d)
  }, [])

  const [doctorId, setDoctorId] = useState(initialDoctorId || doctors[0]?.doctor?.id || doctors[0]?.id || '')
  const [branchId, setBranchId] = useState(initialBranchId || branches[0]?.id || '')
  const [roomId, setRoomId] = useState('')
  const [selectedDays, setSelectedDays] = useState<number[]>([1, 2, 3, 4, 5])
  const [startDate, setStartDate] = useState(today)
  const [endDate, setEndDate] = useState(defaultEnd)
  const [selectedShiftIds, setSelectedShiftIds] = useState<string[]>(['morning'])
  const [capacityPerSlot, setCapacityPerSlot] = useState(10)
  const SLOT_DURATION_MIN = 30

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [resultMsg, setResultMsg] = useState('')

  // Sync initial values when modal opens
  React.useEffect(() => {
    if (isOpen) {
      const targetDocId = initialDoctorId || doctorId || doctors[0]?.doctor?.id || doctors[0]?.id || ''
      setDoctorId(targetDocId)

      const doc = doctors.find((d) => (d.doctor?.id || d.id) === targetDocId)
      const autoBranchId =
        initialBranchId ||
        doc?.branchAssignments?.[0]?.branchId ||
        doc?.branchAssignments?.[0]?.branch?.id ||
        branchId ||
        branches[0]?.id ||
        ''
      setBranchId(autoBranchId)
      setRoomId('')

      if (initialDate) {
        setStartDate(initialDate)
        setEndDate(initialDate)
        const d = new Date(`${initialDate}T00:00:00`)
        setSelectedDays([d.getDay()])
      } else {
        setStartDate(formatYMD(new Date()))
        setEndDate(defaultEnd)
        setSelectedDays([1, 2, 3, 4, 5])
      }

      setError('')
      setResultMsg('')
    }
  }, [isOpen, initialDoctorId, initialBranchId, initialDate, doctors, branches, defaultEnd])

  const availableRooms = useMemo(() => {
    const doctor = doctors.find((d) => (d.doctor?.id || d.id) === doctorId)
    return filterRoomsForDoctor(rooms, branchId, doctor)
  }, [rooms, doctors, doctorId, branchId])

  const handleDoctorChange = (docId: string) => {
    setDoctorId(docId)
    const doc = doctors.find((d) => (d.doctor?.id || d.id) === docId)
    const autoBranchId =
      doc?.branchAssignments?.[0]?.branchId ||
      doc?.branchAssignments?.[0]?.branch?.id ||
      branchId ||
      branches[0]?.id ||
      ''
    if (autoBranchId) {
      setBranchId(autoBranchId)
      setRoomId('')
    }
  }

  const handleBranchChange = (bId: string) => {
    setBranchId(bId)
    setRoomId('')
  }

  const toggleDay = (dayId: number) => {
    if (selectedDays.includes(dayId)) {
      setSelectedDays(selectedDays.filter((d) => d !== dayId))
    } else {
      setSelectedDays([...selectedDays, dayId].sort())
    }
  }

  const toggleShift = (shiftId: string) => {
    if (selectedShiftIds.includes(shiftId)) {
      if (selectedShiftIds.length === 1) return // Keep at least one shift selected
      setSelectedShiftIds(selectedShiftIds.filter((id) => id !== shiftId))
    } else {
      setSelectedShiftIds([...selectedShiftIds, shiftId])
    }
  }


  const setRangePreset = (weeks: number) => {
    const start = new Date(startDate || today)
    const end = new Date(start)
    if (weeks === 0) {
      setEndDate(formatYMD(start))
      setSelectedDays([start.getDay()])
    } else {
      end.setDate(end.getDate() + weeks * 7)
      setEndDate(formatYMD(end))
    }
  }

  const selectedShifts = useMemo(() => {
    return SHIFT_OPTIONS.filter((s) => selectedShiftIds.includes(s.id))
  }, [selectedShiftIds])

  // Calculate slots per day across selected shifts
  const slotsPerDay = useMemo(() => {
    if (selectedShifts.length === 0) return 0
    return selectedShifts.reduce((acc, s) => {
      const [sh, sm] = s.start.split(':').map(Number)
      const [eh, em] = s.end.split(':').map(Number)
      const diffMin = eh * 60 + em - (sh * 60 + sm)
      if (diffMin <= 0) return acc
      return acc + Math.floor(diffMin / SLOT_DURATION_MIN)
    }, 0)
  }, [selectedShifts])

  // Calculate estimated days in date range matching selected days
  const estimatedDays = useMemo(() => {
    if (!startDate || !endDate || selectedDays.length === 0) return 0
    const s = new Date(`${startDate}T00:00:00`)
    const e = new Date(`${endDate}T00:00:00`)
    if (s > e) return 0
    let count = 0
    const curr = new Date(s)
    while (curr <= e) {
      if (selectedDays.includes(curr.getDay())) count++
      curr.setDate(curr.getDate() + 1)
    }
    return count
  }, [startDate, endDate, selectedDays])

  const totalEstimatedShifts = estimatedDays * selectedShifts.length
  const totalEstimatedSlots = estimatedDays * slotsPerDay

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!doctorId || !branchId) return setError('Vui lòng chọn bác sĩ và chi nhánh làm việc.')
    if (!roomId) return setError('Vui lòng chọn phòng khám cho ca làm việc.')
    if (selectedDays.length === 0) return setError('Vui lòng chọn ít nhất 1 ngày trong tuần.')
    if (selectedShifts.length === 0) return setError('Vui lòng chọn ít nhất 1 ca làm việc.')
    if (!startDate || !endDate) return setError('Vui lòng chọn khoảng ngày áp dụng.')
    if (startDate > endDate) return setError('Ngày bắt đầu không được sau ngày kết thúc.')
    if (!Number.isInteger(capacityPerSlot) || capacityPerSlot < 1 || capacityPerSlot > 50) {
      return setError('Số lượt mỗi khung 30 phút phải từ 1 đến 50.')
    }

    setLoading(true)
    setError('')
    setResultMsg('')

    try {
      const shiftsPayload = selectedShifts.map((s) => ({
        startTime: s.start,
        endTime: s.end,
      }))

      const res = await createBatchSchedules({
        doctorId,
        branchId,
        roomId,
        startDate,
        endDate,
        daysOfWeek: selectedDays,
        shifts: shiftsPayload,
        slotDurationMin: SLOT_DURATION_MIN,
        capacityPerSlot,
        status: 'OPEN',
      })

      if (res.createdCount === 0) {
        setError(res.message || 'Không có ca làm việc nào được tạo (do trùng lịch hoặc bác sĩ báo nghỉ).')
        return
      }

      setResultMsg(res.message || `Đã tạo thành công ${res.createdCount} ca làm việc.`)
      if (onSuccess) await onSuccess()
      setTimeout(() => {
        onClose()
      }, 1400)
    } catch (err: any) {
      setError(err?.message || 'Không thể lưu ca làm việc.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AdminModal
      isOpen={isOpen}
      onClose={onClose}
      title="Phân ca làm việc Bác sĩ"
      maxWidth="3xl"
      loading={loading}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
        )}

        {resultMsg && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800">
            <Check className="h-4 w-4 shrink-0 text-emerald-600" />
            <span className="font-semibold">{resultMsg}</span>
          </div>
        )}

        {/* Doctor, Branch, Room */}
        <div className="grid gap-3 sm:grid-cols-3">
          <AdminSelect
            label="Bác sĩ tiếp nhận"
            required
            value={doctorId}
            onChange={(e) => handleDoctorChange(e.target.value)}
          >
            <option value="">-- Chọn bác sĩ --</option>
            {doctors.map((d) => (
              <option key={d.id} value={d.doctor?.id || d.id}>
                {d.academicRank ? `${d.academicRank} ` : ''}
                {d.fullName}
              </option>
            ))}
          </AdminSelect>

          <AdminSelect
            label="Chi nhánh làm việc"
            required
            value={branchId}
            onChange={(e) => handleBranchChange(e.target.value)}
          >
            <option value="">-- Chọn chi nhánh --</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </AdminSelect>

          <AdminSelect
            label="Phòng khám"
            required
            value={roomId}
            onChange={(e) => setRoomId(e.target.value)}
          >
            <option value="">-- Chọn phòng khám --</option>
            {availableRooms.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name || r.code}
              </option>
            ))}
          </AdminSelect>
        </div>

        <fieldset disabled={loading} className="space-y-3 disabled:opacity-60">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-2 text-sm font-semibold text-slate-800">
              <Calendar className="h-4 w-4 text-emerald-700" />Ngày làm việc
            </span>
            <div className="flex flex-wrap items-center gap-1">
              <span className="mr-1 text-xs text-slate-400">Chọn nhanh</span>
              {[
                { id: 'workdays', label: 'Thứ 2–Thứ 6', days: [1, 2, 3, 4, 5] },
                { id: 'weekends', label: 'Cuối tuần', days: [6, 0] },
                { id: 'all', label: 'Cả tuần', days: [0, 1, 2, 3, 4, 5, 6] },
              ].map((preset) => {
                const active = selectedDays.length === preset.days.length && preset.days.every((day) => selectedDays.includes(day))
                return <button key={preset.id} type="button" aria-pressed={active}
                  onClick={() => setSelectedDays(preset.days)}
                  className={`rounded px-2.5 py-1 text-xs transition-colors cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 ${active ? 'border border-emerald-600 bg-white font-semibold text-emerald-700' : 'border border-transparent text-slate-500 hover:bg-slate-100 hover:text-slate-700'}`}>
                  {preset.label}
                </button>
              })}
            </div>
          </div>
          <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
            {DAYS_OF_WEEK.map((day) => {
              const selected = selectedDays.includes(day.id)
              return <button key={day.id} type="button" aria-label={day.label} aria-pressed={selected} onClick={() => toggleDay(day.id)}
                className={`flex h-10 items-center justify-center gap-1 rounded border text-xs font-semibold transition-colors cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 ${selected ? 'border-emerald-600 bg-white text-emerald-700 ring-1 ring-emerald-600/15' : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50'}`}>
                <span className="sm:hidden">{day.short}</span><span className="hidden sm:inline">{day.label}</span>
              </button>
            })}
          </div>
        </fieldset>

        <fieldset disabled={loading} className="grid gap-4 border-t border-slate-100 pt-4 sm:grid-cols-[minmax(0,1fr)_190px] disabled:opacity-60">
          <div className="space-y-3">
            <div className="flex h-5 flex-wrap items-center gap-x-3 gap-y-1">
              <span className="flex items-center gap-2 text-sm font-semibold text-slate-800"><Clock className="h-4 w-4 text-emerald-700" />Ca làm việc</span>
              <span className="text-xs text-slate-400">Có thể chọn nhiều ca</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {SHIFT_OPTIONS.map((shift) => {
                const selected = selectedShiftIds.includes(shift.id)
                return <button key={shift.id} type="button" aria-pressed={selected} onClick={() => toggleShift(shift.id)}
                  className={`relative flex h-10 items-center justify-between gap-1 rounded border px-2.5 text-left transition-colors cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-600 sm:px-3 ${selected ? 'border-emerald-600 bg-white text-emerald-800 ring-1 ring-emerald-600/15' : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'}`}>
                  <span className="text-xs font-semibold whitespace-nowrap">{shift.label}</span>
                  <span className={`whitespace-nowrap text-[11px] ${selected ? 'text-emerald-700' : 'text-slate-500'}`}>{shift.start}–{shift.end}</span>
                </button>
              })}
            </div>
          </div>
          <div className="space-y-3">
            <label htmlFor="batch-capacity-per-slot" className="flex h-5 items-center text-sm font-semibold text-slate-800">Số lượt / khung 30p</label>
            <div className="space-y-1.5">
              <input
                id="batch-capacity-per-slot"
                type="number"
                min={1}
                max={50}
                step={1}
                value={capacityPerSlot}
                onChange={(event) => setCapacityPerSlot(Math.max(1, Math.min(50, Number(event.target.value) || 1)))}
                className="h-10 w-full rounded border border-slate-200 bg-white px-3 text-sm font-medium text-slate-800 focus:border-emerald-600 focus:outline-none"
              />
              <p className="text-[11px] text-slate-400">Từ 1 đến 50 lượt / khung 30 phút</p>
            </div>
          </div>
        </fieldset>

        {/* Date Range & Quick Presets */}
        <div className="rounded-xl border border-slate-200 bg-white p-3">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-slate-500" />
              Khoảng thời gian áp dụng:
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setRangePreset(0)}
                className="rounded-xl border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-semibold text-slate-700 hover:bg-white cursor-pointer"
              >
                Chỉ 1 ngày
              </button>
              <button
                type="button"
                onClick={() => setRangePreset(2)}
                className="rounded-xl border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-semibold text-slate-700 hover:bg-white cursor-pointer"
              >
                +2 Tuần
              </button>
              <button
                type="button"
                onClick={() => setRangePreset(4)}
                className="rounded-xl border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-semibold text-slate-700 hover:bg-white cursor-pointer"
              >
                +4 Tuần (1 Tháng)
              </button>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <AdminInput
              label="Từ ngày"
              type="date"
              required
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
            <AdminInput
              label="Đến ngày"
              type="date"
              required
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>

          {/* Realtime Summary Preview */}
          <div className="mt-3 flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2 text-xs text-slate-700 border border-slate-200">
            <span className="flex items-center gap-1.5 font-medium">
              <Layers className="h-3.5 w-3.5 text-emerald-700" />
              Dự kiến sinh:{' '}
              <b className="text-slate-900">{totalEstimatedShifts} ca làm việc</b>
              <span className="text-slate-500 font-normal">
                ({selectedShifts.length} ca/ngày × {estimatedDays} ngày)
              </span>
            </span>
            <span className="font-bold text-emerald-800 bg-white px-2.5 py-1 rounded border border-slate-200 text-xs shadow-2xs">
              {totalEstimatedSlots} khung 30p · {totalEstimatedSlots * capacityPerSlot} lượt khám
            </span>
          </div>
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
          <AdminButton variant="secondary" disabled={loading} onClick={onClose}>
            Đóng
          </AdminButton>
          <AdminButton
            variant="primary"
            type="submit"
            disabled={loading || totalEstimatedShifts === 0}
            loading={loading}
            icon={Layers}
          >
            Lưu {totalEstimatedShifts} ca làm việc
          </AdminButton>
        </div>
      </form>
    </AdminModal>
  )
}
