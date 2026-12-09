'use client'

import { useEffect, useState } from 'react'
import { CalendarClock, Loader2 } from 'lucide-react'
import { apiRequest, unwrapApiData, apiErrorMessage } from '@/lib/api-client'

const formatYMD = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

export default function PackageReceptionSlotsPanel({
  packages,
  selectedPackageId,
  branchId,
  branches,
  embedded = false,
}: {
  packages: any[]
  selectedPackageId?: string | number
  branchId?: string | number
  branches?: { id: string | number; name: string }[]
  embedded?: boolean
}) {
  const todayStr = formatYMD(new Date())
  const defaultToStr = (() => {
    const d = new Date()
    d.setDate(d.getDate() + 14)
    return formatYMD(d)
  })()

  const [packageId, setPackageId] = useState(selectedPackageId ? String(selectedPackageId) : '')
  const [targetBranchId, setTargetBranchId] = useState(branchId ? String(branchId) : '')
  const [from, setFrom] = useState(todayStr)
  const [to, setTo] = useState(defaultToStr)
  const [capacity, setCapacity] = useState(5)

  const [slots, setSlots] = useState<any[]>([])
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [capacities, setCapacities] = useState<Record<string, string>>({})
  const [refresh, setRefresh] = useState(0)

  useEffect(() => {
    if (selectedPackageId !== undefined) {
      setPackageId(selectedPackageId ? String(selectedPackageId) : '')
      setNotice('')
      setError('')
    }
  }, [selectedPackageId])

  useEffect(() => {
    if (branchId !== undefined) {
      setTargetBranchId(branchId ? String(branchId) : '')
    }
  }, [branchId])

  useEffect(() => {
    if (!packageId) { setSlots([]); return }
    let active = true
    setError('')
    apiRequest({
      method: 'GET',
      url: '/package-reception-slots',
      params: {
        servicePackageId: packageId,
        ...(targetBranchId ? { branchId: targetBranchId } : {}),
      },
    })
      .then(response => { if (active) { setSlots(unwrapApiData<any[]>(response)); setCapacities({}) } })
      .catch(err => { if (active) setError(apiErrorMessage(err, 'Không tải được khung tiếp nhận')) })
    return () => { active = false }
  }, [packageId, targetBranchId, refresh])

  const create = async () => {
    if (!packageId || busy) return
    setBusy(true); setError(''); setNotice('')
    try {
      const result = unwrapApiData<{ count: number }>(await apiRequest({
        method: 'POST',
        url: '/package-reception-slots',
        data: {
          servicePackageId: packageId,
          ...(targetBranchId ? { branchId: Number(targetBranchId) } : {}),
          from,
          to,
          slotDurationMin: 30,
          capacity: Number(capacity),
        },
      }))
      setNotice(`Đã tạo ${result.count} khung tiếp nhận. Các khung đã tồn tại được giữ nguyên.`)
      setRefresh(value => value + 1)
    } catch (err) { setError(apiErrorMessage(err, 'Không tạo được khung tiếp nhận')) }
    finally { setBusy(false) }
  }

  const update = async (slot: any, data: Record<string, any>) => {
    setBusy(true); setError(''); setNotice('')
    try {
      await apiRequest({ method: 'PATCH', url: `/package-reception-slots/${slot.id}`, data })
      setRefresh(value => value + 1)
      setNotice('Đã cập nhật khung tiếp nhận.')
    } catch (err) { setError(apiErrorMessage(err, 'Không cập nhật được khung tiếp nhận')) }
    finally { setBusy(false) }
  }

  const input = 'h-9 w-full rounded border border-slate-200 bg-white px-2.5 text-xs font-normal text-slate-800 focus:border-emerald-600 focus:outline-none'
  const label = 'grid gap-1 text-xs font-medium text-slate-600'
  const showBranchCol = !targetBranchId && slots.some((s) => s.branchName)

  const content = (
    <>
      <p className="text-xs leading-5 text-slate-500">
        Tự động chia khung 30 phút theo đúng các Thứ &amp; Buổi đã chọn ở trên (Sáng 07:30–11:30, Chiều 13:30–17:00, Tối 17:00–20:30).
      </p>

      {!selectedPackageId && (
        <label className={label}>
          Gói khám
          <select className={input} disabled={busy} value={packageId} onChange={event => { setPackageId(event.target.value); setNotice('') }}>
            <option value="">Chọn gói tổng quát</option>
            {packages.map(pkg => <option key={pkg.id} value={pkg.id}>{pkg.name}</option>)}
          </select>
        </label>
      )}

      {packageId && (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            {branches && branches.length > 0 && !branchId && (
              <label className={`${label} sm:col-span-3`}>
                Cơ sở áp dụng
                <select className={input} disabled={busy} value={targetBranchId} onChange={e => setTargetBranchId(e.target.value)}>
                  <option value="">Tất cả cơ sở đang áp dụng gói</option>
                  {branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                </select>
              </label>
            )}
            <label className={label}>Từ ngày<input className={input} type="date" value={from} onChange={e => setFrom(e.target.value)} disabled={busy} /></label>
            <label className={label}>Đến ngày<input className={input} type="date" value={to} onChange={e => setTo(e.target.value)} disabled={busy} /></label>
            <label className={label}>Số người / khung 30p<input className={input} type="number" min={1} max={200} value={capacity} onChange={e => setCapacity(Number(e.target.value) || 1)} disabled={busy} /></label>
          </div>

          <div className="flex items-center justify-between gap-3 pt-1">
            <span className="text-[11px] text-slate-400">Các khung đã tồn tại sẽ được giữ nguyên.</span>
            <button
              type="button"
              disabled={busy}
              onClick={() => void create()}
              className="inline-flex items-center gap-1.5 rounded border border-emerald-700 bg-emerald-700 hover:bg-emerald-800 px-3.5 py-1.5 text-xs font-semibold text-white cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>{busy ? 'Đang tạo…' : 'Tạo khung tiếp nhận'}</span>
            </button>
          </div>

          <div className="max-h-56 overflow-auto rounded border border-slate-200">
            <table className="w-full min-w-[580px] text-left text-xs">
              <thead className="sticky top-0 border-b border-slate-200 bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  {showBranchCol && <th className="px-3 py-2">Cơ sở</th>}
                  <th className="px-3 py-2">Ngày</th>
                  <th className="px-3 py-2">Giờ tiếp nhận</th>
                  <th className="px-3 py-2">Đã đặt</th>
                  <th className="px-3 py-2">Sức chứa</th>
                  <th className="px-3 py-2">Trạng thái</th>
                  <th className="px-3 py-2 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {slots.map(slot => (
                  <tr key={slot.id} className="hover:bg-slate-50/60">
                    {showBranchCol && <td className="px-3 py-2 text-slate-700 font-medium">{slot.branchName}</td>}
                    <td className="px-3 py-2 whitespace-nowrap">{new Date(slot.date).toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}</td>
                    <td className="px-3 py-2 whitespace-nowrap font-mono">{slot.startTime.slice(11, 16)}–{slot.endTime.slice(11, 16)}</td>
                    <td className="px-3 py-2 tabular-nums">{slot.occupiedCount}</td>
                    <td className="px-3 py-2">
                      <input
                        aria-label="Sức chứa khung tiếp nhận"
                        className="w-16 rounded border border-slate-200 px-2 py-1 text-xs"
                        type="number"
                        min={Math.max(1, slot.occupiedCount)}
                        max={200}
                        value={capacities[slot.id] ?? String(slot.capacity)}
                        disabled={busy}
                        onChange={event => setCapacities(values => ({ ...values, [slot.id]: event.target.value }))}
                      />
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap">
                      <span className={`inline-block rounded border px-1.5 py-0.5 text-[11px] font-medium ${slot.isActive ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-slate-200 bg-slate-50 text-slate-500'}`}>
                        {slot.isActive ? 'Đang mở' : 'Tạm dừng'}
                      </span>
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap text-right">
                      <button
                        type="button"
                        className="rounded border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer disabled:opacity-50"
                        disabled={busy || !capacities[slot.id]}
                        onClick={() => void update(slot, { capacity: Number(capacities[slot.id]) })}
                      >
                        Lưu
                      </button>
                      <button
                        type="button"
                        className="ml-1.5 rounded border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                        disabled={busy}
                        onClick={() => void update(slot, { isActive: !slot.isActive })}
                      >
                        {slot.isActive ? 'Tạm dừng' : 'Mở lại'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!slots.length && (
              <p className="p-4 text-center text-xs text-slate-500">
                Chưa có khung tiếp nhận. Tạo khung ở trên để bệnh nhân có thể đặt gói.
              </p>
            )}
          </div>
        </>
      )}

      {error && <p role="alert" className="rounded border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">{error}</p>}
      {notice && <p role="status" className="rounded border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">{notice}</p>}
    </>
  )

  if (embedded) {
    return (
      <fieldset className="rounded border border-slate-200 bg-white p-4 space-y-3">
        <legend className="px-1 text-sm font-semibold text-slate-900 flex items-center gap-1.5">
          <CalendarClock className="h-4 w-4 text-emerald-700" />
          <span>Khung giờ tiếp nhận gói tổng quát</span>
        </legend>
        {content}
      </fieldset>
    )
  }

  return (
    <details className="rounded border border-slate-200/90 bg-white p-4 shadow-xs sm:p-5 space-y-3">
      <summary className="cursor-pointer text-sm font-semibold text-slate-900">Khung giờ tiếp nhận gói tổng quát</summary>
      {content}
    </details>
  )
}
