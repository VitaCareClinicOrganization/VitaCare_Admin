'use client'

import { useEffect, useState } from 'react'
import { LoaderCircle, Search, X } from 'lucide-react'
import { listCatalog, updateCatalog } from '../services/catalogService'
import { usePermission } from '@/common/hooks/usePermission'
import { AppPermission } from '@/common/constants/permissions.constant'
import { money, ReceptionDay, formatReceptionSchedule } from '../types/catalog.types'
import PackageBranchSchedulesField from '../components/PackageBranchSchedulesField'
import PackageReceptionSlotsPanel from '../components/PackageReceptionSlotsPanel'

export default function BranchPackagesPage() {
  const { hasPermission } = usePermission()
  const canUpdate = hasPermission(AppPermission.SERVICE_UPDATE)
  const [packages, setPackages] = useState<any[]>([])
  const [branches, setBranches] = useState<any[]>([])
  const [methods, setMethods] = useState<any[]>([])
  const [branchId, setBranchId] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [q, setQ] = useState('')
  const [editing, setEditing] = useState<any>(null)
  const [scheduleDays, setScheduleDays] = useState<ReceptionDay[]>([])
  const [scheduleError, setScheduleError] = useState('')
  const [isDeployed, setIsDeployed] = useState(false)

  useEffect(() => {
    let active = true
    Promise.all([listCatalog('service-packages'), listCatalog('branches'), listCatalog('booking-methods')])
      .then(([p, b, m]) => {
        if (!active) return
        setPackages(p); setBranches(b); setMethods(m); setBranchId(String(b[0]?.id || ''))
      })
      .catch(() => { if (active) setError('Không tải được danh sách gói khám tại chi nhánh.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  const branchMethods = methods.filter((m) => String(m.branchId) === String(branchId) && ['SPECIALTY_EXAM', 'AFTER_HOURS', 'HEALTH_PACKAGE'].includes(m.code))
  const deployedIds = (pkg: any): string[] => (pkg.branches || []).some((link: any) => String(link.branchId) === String(branchId))
    ? branchMethods.filter(method => String(method.bookingMethodId) === String(pkg.bookingMethodId)).map(method => method.id) : []

  const saveSchedule = async () => {
    if (!editing || !canUpdate || saving) return
    setSaving(editing.id); setScheduleError('')
    try {
      await updateCatalog('branch-packages', editing.id, {
        branchId,
        isDeployed,
        schedules: isDeployed ? scheduleDays.map(({ dayOfWeek, sessions }) => ({ dayOfWeek, sessions })) : [],
      })
      setPackages(await listCatalog('service-packages'))
      setEditing(null)
    } catch (e: any) {
      setScheduleError(e?.response?.data?.message || 'Không lưu được lịch tiếp nhận.')
    } finally { setSaving(null) }
  }

  const filtered = packages.filter((p) => `${p.name} ${p.code}`.toLowerCase().includes(q.trim().toLowerCase()))

  return (
    <div className="space-y-5">
      <div>
        <p className="text-[11px] font-bold uppercase tracking-[.13em] text-emerald-700">Vận hành khám chữa bệnh</p>
        <h1 className="mt-1 text-2xl font-bold text-slate-950">Gói khám tại chi nhánh</h1>
        <p className="mt-1 text-sm text-slate-500">Quản lý ngày và buổi tiếp nhận từng gói tại chi nhánh. Nội dung và giá gói do quản lý chuỗi thiết lập dùng chung.</p>
      </div>

      {error && <div role="alert" className="rounded border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}

      <div className="rounded border border-slate-200/90 bg-white shadow-xs overflow-hidden">
        <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 p-4">
          <select
            aria-label="Chi nhánh"
            disabled={loading || saving !== null}
            value={branchId}
            onChange={(e) => setBranchId(e.target.value)}
            className="rounded border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-emerald-600 focus:outline-none cursor-pointer"
          >
            {!branches.length && <option value="">Chưa được phân công chi nhánh</option>}
            {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              aria-label="Tìm gói khám"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Tìm tên hoặc mã gói khám..."
              className="w-full rounded border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-700 focus:border-emerald-600 focus:outline-none"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Mã</th>
                <th className="px-4 py-3">Tên gói dịch vụ</th>
                <th className="px-4 py-3">Chuyên khoa & Hình thức</th>
                <th className="px-4 py-3">Áp dụng</th>
                <th className="px-4 py-3">Lịch tiếp nhận</th>
                <th className="px-4 py-3">Giá gói</th>
                <th className="px-4 py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan={7} className="p-8 text-center text-slate-500">Đang tải dữ liệu…</td></tr>
              ) : filtered.map((pkg) => {
                const activeMethods = branchMethods.filter((method) => deployedIds(pkg).includes(method.id))
                const isApplied = activeMethods.length > 0
                const scheduleText = formatReceptionSchedule((pkg.receptionSchedules || []).filter((day: ReceptionDay) => String(day.branchId) === String(branchId)))
                return (
                  <tr key={pkg.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-xs font-medium text-slate-700">
                        {pkg.code || '—'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{pkg.name}</p>
                      <div className="mt-1 flex flex-wrap gap-1.5">
                        {pkg.isFeatured && (
                          <span className="rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[11px] font-medium text-amber-700">
                            Nổi bật
                          </span>
                        )}
                        {!pkg.isActive && (
                          <span className="rounded border border-rose-200 bg-rose-50 px-1.5 py-0.5 text-[11px] font-medium text-rose-700">
                            Ngừng dùng
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="space-y-1">
                        {pkg.specialty?.name && (
                          <span className="inline-block rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-700">
                            {pkg.specialty.name}
                          </span>
                        )}
                        <p className="text-xs text-slate-600">
                          {activeMethods.length
                            ? activeMethods.map((m) => `${m.displayName}${(!m.isEnabled || !m.bookingMethodIsActive) ? ' (ngừng)' : ''}`).join(', ')
                            : pkg.bookingMethod?.name || '—'}
                        </p>
                      </div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className={`inline-block rounded border px-2 py-0.5 text-xs font-semibold ${
                        isApplied
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                          : 'border-slate-200 bg-slate-50 text-slate-500'
                      }`}>
                        {isApplied ? 'Đang áp dụng' : 'Chưa áp dụng'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 max-w-[220px]">
                      {scheduleText || 'Chưa thiết lập lịch'}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap font-semibold text-slate-900">{money(pkg.price)}</td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        {saving === pkg.id && <LoaderCircle aria-label="Đang lưu" className="h-4 w-4 animate-spin text-emerald-700" />}
                        <button
                          type="button"
                          disabled={!canUpdate || saving !== null || !branchId || (!pkg.isActive && !deployedIds(pkg).length)}
                          onClick={() => {
                            setEditing(pkg)
                            setIsDeployed((pkg.branches || []).some((link: any) => String(link.branchId) === String(branchId)))
                            setScheduleDays((pkg.receptionSchedules || []).filter((day: ReceptionDay) => String(day.branchId) === String(branchId)).map((day: ReceptionDay) => ({ branchId, dayOfWeek: day.dayOfWeek, sessions: [...day.sessions] })))
                            setScheduleError('')
                          }}
                          className="rounded border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 hover:border-emerald-300 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          Thiết lập lịch
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
              {!loading && !filtered.length && <tr><td colSpan={7} className="p-8 text-center text-slate-500">Không có gói khám phù hợp.</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="border-t border-slate-100 px-4 py-2.5 text-xs text-slate-500">
          Tổng cộng {filtered.length} gói khám
        </div>
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs" onClick={() => { if (!saving) setEditing(null) }}>
          <section role="dialog" aria-modal="true" aria-labelledby="reception-title" className="max-h-[90vh] w-full max-w-3xl overflow-hidden rounded border border-slate-200 bg-white shadow-2xl flex flex-col" onClick={(event) => event.stopPropagation()}>
            <div className="flex items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/60 px-5 py-4">
              <h2 id="reception-title" className="text-sm font-bold text-slate-900">{editing.name} · {branches.find((branch) => String(branch.id) === String(branchId))?.name}</h2>
              <button type="button" aria-label="Đóng" disabled={!!saving} onClick={() => setEditing(null)} className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"><X className="h-4 w-4" /></button>
            </div>
            <div className="overflow-y-auto p-5">
              {scheduleError && <p role="alert" className="mb-3 rounded border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">{scheduleError}</p>}
              <p className="mb-3 text-sm text-slate-700">Hình thức đặt khám: <strong>{editing.bookingMethod?.name}</strong></p>
              <label className="mb-4 flex flex-wrap items-center gap-2 text-sm font-medium text-slate-800 cursor-pointer">
                <input type="checkbox" checked={isDeployed} disabled={!!saving} onChange={event => setIsDeployed(event.target.checked)} className="h-4 w-4 accent-emerald-700 cursor-pointer" />
                <span>Cho phép đặt gói khám tại chi nhánh</span>
                <span className="text-xs font-normal text-slate-500">(bỏ chọn để ngừng áp dụng)</span>
              </label>
              <PackageBranchSchedulesField
                branches={branches.filter((branch) => String(branch.id) === String(branchId))}
                methodCode={editing.bookingMethod?.code}
                value={scheduleDays}
                onChange={setScheduleDays}
                disabled={!!saving || !isDeployed}
              />
              {editing.bookingMethod?.code === 'HEALTH_PACKAGE' && (
                <div className="mt-5">
                  <PackageReceptionSlotsPanel
                    packages={[editing]}
                    selectedPackageId={editing.id}
                    branchId={branchId}
                    embedded
                  />
                </div>
              )}
            </div>
            <div className="flex justify-end gap-2 border-t border-slate-200 bg-white px-5 py-3.5">
              <button type="button" disabled={!!saving} onClick={() => setEditing(null)} className="rounded border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer disabled:opacity-60">Hủy</button>
              <button type="button" disabled={!!saving} onClick={() => void saveSchedule()} className="flex items-center gap-2 rounded bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed">{saving && <LoaderCircle className="h-4 w-4 animate-spin" />}Lưu thiết lập</button>
            </div>
          </section>
        </div>
      )}
    </div>
  )
}
