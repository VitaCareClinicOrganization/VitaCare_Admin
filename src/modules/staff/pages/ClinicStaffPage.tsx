'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Edit2, Trash2, Lock, Unlock, Search, RefreshCw, AlertCircle, Plus, Calendar, Building2 } from 'lucide-react'
import { useNavigate } from '@/common/hooks/useNextNavigation'
import {
  AdminButton,
  AdminIconButton,
  AdminPageHeader,
  FilterTabs,
  AdminTableCard,
  AdminTable,
  AdminTableHead,
  AdminTableLoading,
  AdminTableEmpty,
  AdminTableFooter,
  AdminModal,
  StatusBadge,
  AdminInput,
  AdminSelect,
  AdminTextarea,
} from '@/common/components/ui'
import { createUser, deleteUser, listUsers, updateUser } from '@/modules/admin/services/users'
import { listCatalog } from '@/modules/catalog/services/catalogService'
import { resolveMediaUrl } from '@/lib/api-client'
import { useAuth } from '@/common/hooks/useAuth'
import { usePermission } from '@/common/hooks/usePermission'
import { AppPermission } from '@/common/constants/permissions.constant'
import ImageUploader from '@/modules/catalog/components/ImageUploader'
import { uploadMediaFile } from '@/modules/admin/services/media'

const ROLES = [
  ['all', 'Tất cả'],
  ['admin', 'Quản trị hệ thống'],
  ['chain_manager', 'Quản lý toàn chuỗi'],
  ['doctor', 'Bác sĩ'],
  ['receptionist', 'Nhân viên tiếp nhận'],
  ['branch_manager', 'Quản lý chi nhánh'],
] as const
const ROLE_LABEL: Record<string, string> = Object.fromEntries(ROLES)
const ROLE_COLOR_MAP: Record<string, { tabActive: string; tabCount: string; badge: string }> = {
  all: {
    tabActive: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    tabCount: 'bg-emerald-100 text-emerald-700',
    badge: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  admin: {
    tabActive: 'bg-violet-50 text-violet-800 border-violet-200',
    tabCount: 'bg-violet-100 text-violet-700',
    badge: 'bg-violet-50 text-violet-800 border-violet-200',
  },
  chain_manager: {
    tabActive: 'bg-teal-50 text-teal-800 border-teal-200',
    tabCount: 'bg-teal-100 text-teal-700',
    badge: 'bg-teal-50 text-teal-800 border-teal-200',
  },
  branch_manager: {
    tabActive: 'bg-blue-50 text-blue-800 border-blue-200',
    tabCount: 'bg-blue-100 text-blue-700',
    badge: 'bg-blue-50 text-blue-800 border-blue-200',
  },
  doctor: {
    tabActive: 'bg-sky-50 text-sky-800 border-sky-200',
    tabCount: 'bg-sky-100 text-sky-700',
    badge: 'bg-sky-50 text-sky-800 border-sky-200',
  },
  receptionist: {
    tabActive: 'bg-amber-50 text-amber-800 border-amber-200',
    tabCount: 'bg-amber-100 text-amber-700',
    badge: 'bg-amber-50 text-amber-800 border-amber-200',
  },
}
const ACADEMIC_RANKS = [
  'BS. CKI',
  'BS. CKII',
  'Thạc sĩ, BS',
  'Tiến sĩ, BS',
  'PGS. TS. BS',
  'GS. TS. BS',
  'Bác sĩ Đa khoa',
]

const EMPTY = {
  fullName: '',
  email: '',
  phoneNumber: '',
  password: '',
  role: 'doctor',
  isBlocked: false,
  avatarUrl: '',
  academicRank: '',
  licenseNumber: '',
  experienceYears: '',
  biography: '',
  branchId: '',
  branchIds: [] as string[],
  primaryBranchId: '',
  specialtyIds: [] as string[],
  primarySpecialtyId: '',
  consultationFee: '',
  onlineConsultationFee: '',
  isOnlineConsultationEnabled: false,
  doctorIsActive: true,
  isFeatured: false,
}

const TABLE_COLUMNS = [
  'Nhân viên',
  'Chi nhánh',
  { label: 'Vai trò', width: 'whitespace-nowrap' },
  { label: 'Trạng thái', width: 'whitespace-nowrap' },
  { label: 'Thao tác', align: 'right' as const, width: 'whitespace-nowrap' },
]

function formatAccountDate(value?: string | null, includeTime = false) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit',
    ...(includeTime ? { hour: '2-digit', minute: '2-digit' } as const : {}),
  }).format(date)
}

export default function ClinicStaffPage() {
  const navigate = useNavigate()
  const { role: currentRole } = useAuth()
  const isAccountManagement = currentRole === 'admin'
  const tableColumns = isAccountManagement
    ? [...TABLE_COLUMNS.slice(0, 2), 'Đăng nhập gần nhất', ...TABLE_COLUMNS.slice(2)]
    : TABLE_COLUMNS
  const { hasPermission } = usePermission()
  const canCreateUsers = hasPermission(AppPermission.USER_CREATE)
  const canUpdateUsers = hasPermission(AppPermission.USER_UPDATE)
  const canDeleteUsers = hasPermission(AppPermission.USER_DELETE)
  const canManageRoles = hasPermission(AppPermission.ROLE_MANAGE)
  const [rows, setRows] = useState<any[]>([])
  const [branches, setBranches] = useState<any[]>([])
  const [specialties, setSpecialties] = useState<any[]>([])
  const [filter, setFilter] = useState('all')
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [successMsg, setSuccessMsg] = useState('')
  const [modal, setModal] = useState<'create' | 'edit' | null>(null)
  const [selected, setSelected] = useState<any>(null)
  const [form, setForm] = useState<any>(EMPTY)
  const [pendingAvatarFile, setPendingAvatarFile] = useState<File | null>(null)
  const [saving, setSaving] = useState(false)
  const [modalError, setModalError] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  const clearFieldError = (field: string) => {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev
      const next = { ...prev }
      delete next[field]
      return next
    })
  }
  const errClass = (field: string) =>
    fieldErrors[field] ? 'border-rose-500 ring-1 ring-rose-200 hover:border-rose-600 focus:border-rose-600' : ''

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [uRes, bRes, sRes] = await Promise.all([
        listUsers(),
        listCatalog('branches').catch(() => []),
        listCatalog('specialties').catch(() => []),
      ])
      setRows(
        uRes.data.filter((u: any) =>
          ROLES.some(([id]) => id === String(u.role || u.userType).toLowerCase())
        )
      )
      setBranches(bRes)
      setSpecialties(sRes)
    } catch (e: any) {
      setError(e?.response?.data?.message || e?.message || 'Không tải được nhân sự.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return rows.filter((r) => {
      const roleMatch = filter === 'all' || String(r.role || r.userType).toLowerCase() === filter
      if (!roleMatch) return false
      if (!q) return true
      const b = r.branch?.name || r.branchName || ''
      const spec = (r.doctor?.specialties || []).map((s: any) => s.specialty?.name).join(' ')
      return [r.fullName, r.email, r.phoneNumber, b, spec].join(' ').toLowerCase().includes(q)
    })
  }, [rows, filter, query])

  const openCreate = () => {
    setSelected(null)
    setPendingAvatarFile(null)
    const initialBranchId = branches[0]?.id || ''
    setForm({
      ...EMPTY,
      branchId: initialBranchId,
      branchIds: initialBranchId ? [initialBranchId] : [],
      primaryBranchId: initialBranchId,
    })
    setError('')
    setModalError('')
    setFieldErrors({})
    setModal('create')
  }

  const openEdit = (row: any) => {
    setSelected(row)
    setPendingAvatarFile(null)
    const doc = row.doctor || {}
    const primaryId = row.branchId || row.branch?.id || branches[0]?.id || ''

    setForm({
      fullName: row.fullName || '',
      email: row.email || '',
      phoneNumber: row.phoneNumber || '',
      password: '',
      role: String(row.role || row.userType).toLowerCase(),
      isBlocked: !!row.isBlocked,
      avatarUrl: row.avatarUrl || doc.avatarUrl || '',
      academicRank: doc.academicRank || '',
      licenseNumber: doc.licenseNumber || '',
      experienceYears: doc.experienceYears != null ? String(doc.experienceYears) : '',
      biography: doc.biography || '',
      branchId: primaryId,
      branchIds: primaryId ? [primaryId] : [],
      primaryBranchId: primaryId,
      specialtyIds: (doc.specialties || []).map((s: any) => String(s.specialtyId ?? s.specialty?.id)),
      primarySpecialtyId: String((doc.specialties || []).find((s: any) => s.isPrimary)?.specialtyId ?? (doc.specialties || []).find((s: any) => s.isPrimary)?.specialty?.id ?? doc.specialties?.[0]?.specialtyId ?? doc.specialties?.[0]?.specialty?.id ?? ''),
      consultationFee: doc.consultationFee != null ? String(doc.consultationFee) : '',
      onlineConsultationFee: doc.onlineConsultationFee != null ? String(doc.onlineConsultationFee) : '',
      isOnlineConsultationEnabled: doc.isOnlineConsultationEnabled ?? false,
      doctorIsActive: doc.isActive ?? true,
      isFeatured: doc.isFeatured ?? false,
    })
    setError('')
    setModalError('')
    setFieldErrors({})
    setModal('edit')
  }

  const toggleBranch = (bId: string) => {
    clearFieldError('branchId')
    setForm((prev: any) => ({ ...prev, branchIds: [bId], primaryBranchId: bId, branchId: bId }))
  }

  const toggleSpecialty = (id: string) => {
    clearFieldError('specialtyIds')
    setForm((prev: any) => {
      const ids = prev.specialtyIds.includes(id)
        ? prev.specialtyIds.filter((value: string) => value !== id)
        : [...prev.specialtyIds, id]
      return { ...prev, specialtyIds: ids, primarySpecialtyId: ids.includes(prev.primarySpecialtyId) ? prev.primarySpecialtyId : ids[0] || '' }
    })
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (saving) return
    const nextErrors: Record<string, string> = {}
    if (!form.fullName.trim()) nextErrors.fullName = 'Vui lòng nhập họ và tên.'
    if (!form.email.trim()) nextErrors.email = 'Vui lòng nhập email.'
    if (modal === 'create' && form.password.length < 6) {
      nextErrors.password = 'Mật khẩu phải có ít nhất 6 ký tự.'
    }
    if (!['admin', 'chain_manager'].includes(form.role) && !form.branchId) {
      nextErrors.branchId = 'Vui lòng chọn chi nhánh làm việc.'
    }
    if (form.role === 'doctor') {
      if (!form.avatarUrl && !pendingAvatarFile) nextErrors.avatarUrl = 'Vui lòng tải lên ảnh đại diện bác sĩ.'
      if (!form.academicRank) nextErrors.academicRank = 'Vui lòng chọn học hàm / học vị.'
      if (!form.licenseNumber.trim()) nextErrors.licenseNumber = 'Vui lòng nhập số CCHN.'
      if (form.experienceYears === '' || !Number.isInteger(Number(form.experienceYears)) || Number(form.experienceYears) < 0) {
        nextErrors.experienceYears = 'Nhập số năm nguyên ≥ 0.'
      }
      if (!form.specialtyIds.length) nextErrors.specialtyIds = 'Vui lòng chọn ít nhất một chuyên khoa.'
      if (form.consultationFee === '' || !Number.isFinite(Number(form.consultationFee)) || Number(form.consultationFee) < 0) {
        nextErrors.consultationFee = 'Vui lòng nhập phí khám hợp lệ.'
      }
      if (form.isOnlineConsultationEnabled && (form.onlineConsultationFee === '' || !Number.isFinite(Number(form.onlineConsultationFee)) || Number(form.onlineConsultationFee) < 0)) {
        nextErrors.onlineConsultationFee = 'Vui lòng nhập phí tư vấn trực tuyến.'
      }
      if (!form.biography.trim()) nextErrors.biography = 'Vui lòng nhập giới thiệu bác sĩ.'
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors)
      setModalError('Vui lòng kiểm tra và điền đầy đủ các trường bắt buộc được đánh dấu đỏ.')
      return
    }

    setFieldErrors({})
    setModalError('')
    setSaving(true)
    setError('')
    try {
      let avatarUrl = form.avatarUrl || null
      if (pendingAvatarFile) {
        const uploaded = await uploadMediaFile(pendingAvatarFile)
        if (!uploaded?.url) throw new Error('Không nhận được URL ảnh đại diện từ máy chủ.')
        avatarUrl = uploaded.url
        setForm((prev: any) => ({ ...prev, avatarUrl: uploaded.url }))
        setPendingAvatarFile(null)
      }
      const primaryId = form.branchId
      const payload: any = {
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        role: form.role,
        isBlocked: form.isBlocked,
        avatarUrl,
        ...(form.phoneNumber ? { phoneNumber: form.phoneNumber.trim() } : {}),
        ...(form.password ? { password: form.password } : {}),
        branchId: ['admin', 'chain_manager'].includes(form.role) ? undefined : primaryId,
      }
      if (form.role === 'doctor') {
        payload.academicRank = form.academicRank.trim()
        payload.licenseNumber = form.licenseNumber.trim()
        payload.experienceYears = Number(form.experienceYears) || 0
        payload.biography = form.biography.trim()
        payload.specialtyIds = form.specialtyIds.map(Number)
        payload.primarySpecialtyId = Number(form.specialtyIds.includes(form.primarySpecialtyId) ? form.primarySpecialtyId : form.specialtyIds[0])
        payload.consultationFee = Number(form.consultationFee)
        payload.onlineConsultationFee = form.onlineConsultationFee === '' ? null : Number(form.onlineConsultationFee)
        payload.isOnlineConsultationEnabled = form.isOnlineConsultationEnabled
        payload.doctorIsActive = form.doctorIsActive
        payload.isFeatured = form.isFeatured
      }
      if (modal === 'create') {
        await createUser({ ...payload, status: 'active' })
        setSuccessMsg('Đã tạo tài khoản nhân sự mới.')
      } else {
        await updateUser(selected.id, payload)
        setSuccessMsg('Đã cập nhật thông tin nhân sự.')
      }
      setTimeout(() => setSuccessMsg(''), 3500)
      setModal(null)
      await load()
    } catch (err: any) {
      setModalError(err?.response?.data?.message || err?.message || 'Không lưu được nhân sự.')
    } finally {
      setSaving(false)
    }
  }

  const remove = async (row: any) => {
    if (!confirm(`Xóa tài khoản ${row.fullName || row.email}?`)) return
    try {
      await deleteUser(row.id)
      setSuccessMsg(`Đã xóa tài khoản.`)
      setTimeout(() => setSuccessMsg(''), 3000)
      await load()
    } catch (e: any) {
      setError(e?.response?.data?.message || 'Không xóa được tài khoản.')
    }
  }

  const toggle = async (row: any) => {
    const next = !row.isBlocked
    try {
      await updateUser(row.id, { isBlocked: next })
      setSuccessMsg(next ? 'Đã khóa tài khoản.' : 'Đã mở khóa tài khoản.')
      setTimeout(() => setSuccessMsg(''), 3000)
      await load()
    } catch (e: any) {
      setError(e?.response?.data?.message || 'Không cập nhật được trạng thái.')
    }
  }

  const filterTabs = ROLES.map(([id, label]) => ({
    id,
    label,
    count:
      id === 'all'
        ? rows.length
        : rows.filter((r) => String(r.role || r.userType).toLowerCase() === id).length,
    activeClassName: ROLE_COLOR_MAP[id]?.tabActive,
    activeCountClassName: ROLE_COLOR_MAP[id]?.tabCount,
  }))

  return (
    <>
      <AdminPageHeader
        eyebrow="Quản lý người dùng"
        title={isAccountManagement ? 'Tài khoản nhân viên' : 'Nhân sự phòng khám'}
        description={isAccountManagement ? 'Quản lý tài khoản đăng nhập, vai trò, chi nhánh và trạng thái truy cập của nhân viên.' : 'Quản lý tài khoản, ảnh đại diện, chi nhánh và chuyên khoa của nhân sự.'}
      >
        {currentRole !== 'admin' && <AdminButton
          variant="secondary"
          icon={Calendar}
          onClick={() => navigate('/work-schedules')}
          className="border-emerald-200 text-emerald-800 bg-emerald-50/60 hover:bg-emerald-100/60"
        >
          Lịch làm việc bác sĩ
        </AdminButton>}
        <AdminButton
          variant="secondary"
          icon={RefreshCw}
          loading={loading}
          onClick={() => void load()}
        >
          Làm mới
        </AdminButton>
        {canCreateUsers && <AdminButton
          variant="primary"
          icon={Plus}
          onClick={openCreate}
        >
          {isAccountManagement ? 'Thêm tài khoản' : 'Thêm nhân sự'}
        </AdminButton>}
      </AdminPageHeader>

      {error && (
        <div className="mt-4 flex items-center gap-2 rounded border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 font-medium">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {successMsg && (
        <div className="mt-4 rounded border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700 font-medium">
          {successMsg}
        </div>
      )}

      <AdminTableCard className="mt-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4">
          <FilterTabs
            tabs={filterTabs}
            active={filter}
            onChange={(id) => setFilter(id)}
          />
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs rounded border border-slate-200 focus:outline-none focus:border-emerald-600 bg-white"
              placeholder="Tìm theo tên, email, SĐT..."
            />
          </div>
        </div>

        <AdminTable minWidth="min-w-[750px]">
          <AdminTableHead columns={tableColumns} />
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <AdminTableLoading colSpan={tableColumns.length} message="Đang tải dữ liệu nhân sự…" />
            ) : filtered.length === 0 ? (
              <AdminTableEmpty colSpan={tableColumns.length} message="Không có nhân sự phù hợp." />
            ) : (
              filtered.map((row) => {
                const bName =
                  (['chain_manager', 'admin'].includes(String(row.role).toLowerCase()) ? 'Toàn hệ thống' : row.branchAssignments?.[0]?.branch?.name || row.branchName || 'Chưa phân công')
                const avatar = row.avatarUrl || row.doctor?.avatarUrl
                const roleKey = String(row.role || row.userType).toLowerCase()
                return (
                  <tr key={row.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        {avatar ? (
                          <img
                            src={resolveMediaUrl(avatar)}
                            alt=""
                            className="w-9 h-9 rounded-full object-cover border border-slate-200 shadow-xs"
                          />
                        ) : (
                          <div className="w-9 h-9 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold text-xs border border-emerald-100 shadow-xs">
                            {(row.fullName || row.email || '?').charAt(0).toUpperCase()}
                          </div>
                        )}
                        <div>
                          <strong className="text-xs text-slate-900 font-semibold block">
                            {row.fullName || 'Chưa cập nhật'}
                          </strong>
                          <p className="text-xs text-slate-400">
                            {row.email} {row.phoneNumber ? `• ${row.phoneNumber}` : ''}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-700 whitespace-nowrap">
                      {(() => {
                        const bList = row.branch?.name ? [row.branch.name] : []
                        if (bList.length === 0) {
                          return <span className="text-slate-400">{row.branchName || '—'}</span>
                        }
                        if (bList.length === 1) {
                          return <span className="font-semibold text-slate-800">{bList[0]}</span>
                        }
                        return <span className="font-semibold text-slate-800">{bList[0]}</span>
                      })()}
                    </td>
                    {isAccountManagement && <td className="px-5 py-3.5 text-xs whitespace-nowrap">
                        <p className={row.lastLoginAt ? 'font-medium text-slate-800' : 'text-slate-400'}>{row.lastLoginAt ? formatAccountDate(row.lastLoginAt, true) : 'Chưa ghi nhận'}</p>
                        <p className="mt-1 text-[11px] text-slate-400">Ngày tạo: {formatAccountDate(row.createdAt)}</p>
                    </td>}
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border whitespace-nowrap ${ROLE_COLOR_MAP[roleKey]?.badge || 'bg-slate-50 text-slate-700 border-slate-200'}`}>
                        {ROLE_LABEL[roleKey] || row.role}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <StatusBadge status={row.isBlocked ? 'blocked' : String(row.status).toLowerCase() === 'inactive' ? 'inactive' : 'active'}>
                        {row.isBlocked ? 'Đã khóa' : String(row.status).toLowerCase() === 'inactive' ? 'Ngừng hoạt động' : 'Hoạt động'}
                      </StatusBadge>
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1">
                        {roleKey === 'doctor' && currentRole !== 'admin' && (
                          <AdminIconButton
                            icon={Calendar}
                            title="Lịch làm việc bác sĩ"
                            tone="emerald"
                            onClick={() => navigate('/work-schedules', { state: { doctorId: row.id, doctorName: row.fullName } })}
                          />
                        )}
                        {canUpdateUsers && <><AdminIconButton
                          icon={Edit2}
                          title="Sửa"
                          tone="emerald"
                          onClick={() => openEdit(row)}
                        />
                        <AdminIconButton
                          icon={row.isBlocked ? Unlock : Lock}
                          title={row.isBlocked ? 'Mở khóa' : 'Khóa'}
                          tone={row.isBlocked ? 'emerald' : 'amber'}
                          onClick={() => void toggle(row)}
                        />
                        </>}
                        {canDeleteUsers && <AdminIconButton
                          icon={Trash2}
                          title="Xóa"
                          tone="rose"
                          onClick={() => void remove(row)}
                        />}
                      </div>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </AdminTable>
        <AdminTableFooter total={filtered.length} label="nhân sự" />
      </AdminTableCard>

      {/* CREATE / EDIT MODAL */}
      <AdminModal
        isOpen={Boolean(modal)}
        onClose={() => setModal(null)}
        eyebrow={modal === 'create' ? 'Tạo mới' : 'Chỉnh sửa'}
        title={modal === 'create' ? 'Thêm nhân sự mới' : 'Cập nhật nhân sự'}
        maxWidth="4xl"
        loading={saving}
      >
        <form onSubmit={submit} noValidate className="space-y-3.5" autoComplete="off">
          {modalError && (
            <div className="flex items-center gap-2 rounded border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700 font-medium">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{modalError}</span>
            </div>
          )}

          {/* Avatar hàng đầu gọn gàng */}
          <div className="flex items-center gap-4 pb-3 border-b border-slate-100">
            <ImageUploader
              label="Ảnh đại diện"
              required={form.role === 'doctor'}
              errorText={fieldErrors.avatarUrl}
              value={form.avatarUrl}
              onChange={(url) => {
                clearFieldError('avatarUrl')
                setForm({ ...form, avatarUrl: url })
              }}
              onFileSelect={(file) => {
                if (file) clearFieldError('avatarUrl')
                setPendingAvatarFile(file)
              }}
              deferUpload
              aspectRatio="avatar"
            />
            <div className="text-xs text-slate-500">
              <p className="font-semibold text-slate-700">Ảnh chân dung nhân sự</p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Định dạng JPG, PNG hoặc WebP. Tối đa 5MB.
              </p>
            </div>
          </div>

          {/* Nhóm thông tin tài khoản & nhân sự (lưới 3 cột chuẩn) */}
          <div className="grid gap-3 sm:grid-cols-3">
            <AdminInput
              label="Họ và tên"
              name="fullName"
              required
              error={fieldErrors.fullName}
              className={errClass('fullName')}
              value={form.fullName}
              onChange={(e) => {
                clearFieldError('fullName')
                setForm({ ...form, fullName: e.target.value })
              }}
              placeholder="BS. Nguyễn Văn An"
            />
            <AdminInput
              label="Email"
              name="email"
              type="email"
              required
              error={fieldErrors.email}
              className={errClass('email')}
              value={form.email}
              onChange={(e) => {
                clearFieldError('email')
                setForm({ ...form, email: e.target.value })
              }}
              placeholder="doctor@vitacare.local"
              autoComplete="off"
            />
            <AdminInput
              label="Số điện thoại"
              name="phone"
              value={form.phoneNumber}
              onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })}
              placeholder="0912345678"
              autoComplete="tel"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <AdminSelect
              label="Vai trò hệ thống"
              disabled={modal === 'edit' && !canManageRoles}
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
              options={canManageRoles || modal === 'edit' ? ROLES.slice(1) : ROLES.slice(1).filter(([id]) => ['doctor', 'receptionist'].includes(id))}
            />
            <AdminInput
              label={modal === 'edit' ? 'Mật khẩu (để trống nếu giữ nguyên)' : 'Mật khẩu'}
              name="staff_password"
              type="password"
              required={modal !== 'edit'}
              error={fieldErrors.password}
              className={errClass('password')}
              value={form.password}
              onChange={(e) => {
                clearFieldError('password')
                setForm({ ...form, password: e.target.value })
              }}
              placeholder="••••••••"
              autoComplete="new-password"
            />
          </div>

          {/* Mỗi nhân sự vận hành chỉ làm việc tại một chi nhánh; tài khoản hệ thống không cần gán chi nhánh. */}
          {['admin', 'chain_manager'].includes(form.role) ? <p className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">Vai trò này có phạm vi toàn hệ thống, không cần gán từng chi nhánh.</p> : form.role === 'doctor' ? (
            <fieldset className={`space-y-2 rounded p-2.5 border transition-colors ${fieldErrors.branchId ? 'border-rose-500 bg-rose-50/30 hover:border-rose-600' : 'border-transparent p-0'}`}>
              <legend className="text-xs font-bold text-slate-800">
                Chi nhánh công tác & khám bệnh <span className="text-rose-500">*</span>
              </legend>
              <div className="flex flex-wrap gap-x-6 gap-y-2">
                {branches.map((b) => (
                  <label key={b.id} className="flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-700">
                    <input
                      type="radio"
                      name="doctor-branch"
                      value={b.id}
                      required
                      checked={form.branchIds?.includes(b.id) ?? false}
                      onChange={() => toggleBranch(b.id)}
                      className="w-4 h-4 accent-emerald-700 cursor-pointer"
                    />
                    {b.name}
                  </label>
                ))}
              </div>
              {fieldErrors.branchId && <p className="text-[11px] text-rose-600 font-medium">{fieldErrors.branchId}</p>}
            </fieldset>
          ) : (
          <div className={`p-3 rounded border bg-slate-50/60 space-y-2 transition-colors ${fieldErrors.branchId ? 'border-rose-500 bg-rose-50/30 hover:border-rose-600' : 'border-slate-200'}`}>
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5 text-emerald-700" />
                <span>
                  {form.role === 'branch_manager'
                    ? 'Chi nhánh quản lý'
                    : form.role === 'doctor'
                    ? 'Chi nhánh công tác & khám bệnh'
                    : 'Chi nhánh làm việc'}
                </span>
                <span className="text-rose-500">*</span>
              </label>
              <span className="text-[11px] text-slate-500">
                Chọn một chi nhánh
              </span>
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              {branches.map((b) => {
                const isChecked = form.branchIds?.includes(b.id)

                return (
                  <div
                    key={b.id}
                    onClick={() => toggleBranch(b.id)}
                    className="flex items-center justify-between p-2.5 rounded border border-slate-200 bg-white cursor-pointer select-none"
                  >
                    <label
                      className="flex items-center gap-2 cursor-pointer flex-1 min-w-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <input
                        type="radio"
                        name="staff-branch"
                        checked={isChecked}
                        onChange={() => toggleBranch(b.id)}
                        className="w-4 h-4 cursor-pointer"
                      />
                      <span className="text-xs truncate text-slate-700 font-medium">
                        {b.name}
                      </span>
                    </label>

                  </div>
                )
              })}
            </div>
            <p className="text-xs text-slate-500">Mỗi tài khoản chỉ làm việc tại một chi nhánh tại một thời điểm.</p>
          </div>

          )}
          {/* Nhóm chuyên môn Bác sĩ (chỉ hiển thị khi vai trò là Bác sĩ) */}
          {form.role === 'doctor' && (
            <div className="pt-2 border-t border-slate-100 space-y-3">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded bg-emerald-600"></span>
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                  Thông tin chuyên môn Bác sĩ
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <AdminSelect
                  label="Học hàm / Học vị"
                  required
                  error={fieldErrors.academicRank}
                  className={errClass('academicRank')}
                  placeholder="-- Chọn học hàm / học vị --"
                  value={form.academicRank}
                  onChange={(e) => {
                    clearFieldError('academicRank')
                    setForm({ ...form, academicRank: e.target.value })
                  }}
                  options={ACADEMIC_RANKS.map((r) => ({ value: r, label: r }))}
                />
                <AdminInput
                  label="Số CCHN"
                  required
                  error={fieldErrors.licenseNumber}
                  name="licenseNumber"
                  value={form.licenseNumber}
                  onChange={(e) => {
                    clearFieldError('licenseNumber')
                    setForm({ ...form, licenseNumber: e.target.value })
                  }}
                  placeholder="CCHN-12345"
                  className={`font-mono ${errClass('licenseNumber')}`}
                  autoComplete="off"
                />
                <AdminInput
                  label="Kinh nghiệm (năm)"
                  required
                  error={fieldErrors.experienceYears}
                  className={errClass('experienceYears')}
                  type="number"
                  min="0"
                  step="1"
                  value={form.experienceYears}
                  onChange={(e) => {
                    clearFieldError('experienceYears')
                    setForm({ ...form, experienceYears: e.target.value })
                  }}
                />
              </div>

              <fieldset className={`space-y-2 rounded transition-colors ${fieldErrors.specialtyIds ? 'p-2.5 border border-rose-500 bg-rose-50/30 hover:border-rose-600' : ''}`}>
                <legend className="text-xs font-bold text-slate-800">Chuyên khoa <span className="text-rose-500">*</span></legend>
                <div className="flex flex-wrap gap-x-6 gap-y-2">
                  {specialties.filter((s) => s.isActive !== false || form.specialtyIds.includes(String(s.id))).map((s) => (
                    <label key={s.id} className="flex items-center gap-2 cursor-pointer text-xs text-slate-700">
                      <input type="checkbox" checked={form.specialtyIds.includes(String(s.id))} onChange={() => toggleSpecialty(String(s.id))} className="w-4 h-4 accent-emerald-700" />
                      {s.name}{s.isActive === false ? ' (Ngừng hoạt động)' : ''}
                    </label>
                  ))}
                </div>
                {fieldErrors.specialtyIds && <p className="text-[11px] text-rose-600 font-medium">{fieldErrors.specialtyIds}</p>}
              </fieldset>
              <div className="grid gap-3 sm:grid-cols-2">
                <AdminInput label="Phí khám (VNĐ)" type="number" required min="0" max="9999999999.99" step="0.01"
                  error={fieldErrors.consultationFee} className={errClass('consultationFee')}
                  value={form.consultationFee} onChange={(e) => {
                    clearFieldError('consultationFee')
                    setForm({ ...form, consultationFee: e.target.value })
                  }} placeholder="250000" />
                <AdminInput label="Phí tư vấn trực tuyến (VNĐ)" type="number" required={form.isOnlineConsultationEnabled} min="0" max="9999999999.99" step="0.01"
                  error={fieldErrors.onlineConsultationFee} className={errClass('onlineConsultationFee')}
                  disabled={!form.isOnlineConsultationEnabled} value={form.onlineConsultationFee}
                  onChange={(e) => {
                    clearFieldError('onlineConsultationFee')
                    setForm({ ...form, onlineConsultationFee: e.target.value })
                  }} placeholder="200000" />
              </div>
              <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs text-slate-700">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={form.isOnlineConsultationEnabled} onChange={(e) => setForm({ ...form, isOnlineConsultationEnabled: e.target.checked })} className="w-4 h-4 accent-emerald-700" />
                  Nhận tư vấn trực tuyến
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={form.doctorIsActive} onChange={(e) => setForm({ ...form, doctorIsActive: e.target.checked })} className="w-4 h-4 accent-emerald-700" />
                  Bác sĩ đang hoạt động
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={form.isFeatured} onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })} className="w-4 h-4 accent-emerald-700" />
                  Bác sĩ nổi bật
                </label>
              </div>
              <p className="text-xs text-slate-500">Phòng khám được phân công khi xếp lịch làm việc cho bác sĩ.</p>

              <div>
                <AdminTextarea
                  label="Giới thiệu bác sĩ & Thế mạnh điều trị"
                  required
                  error={fieldErrors.biography}
                  className={errClass('biography')}
                  value={form.biography}
                  onChange={(e) => {
                    clearFieldError('biography')
                    setForm({ ...form, biography: e.target.value })
                  }}
                  placeholder="Kinh nghiệm chuyên môn, quá trình công tác, thế mạnh điều trị..."
                  rows={2}
                />
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <AdminButton
              variant="secondary"
              disabled={saving}
              onClick={() => setModal(null)}
            >
              Hủy
            </AdminButton>
            <AdminButton
              variant="primary"
              type="submit"
              loading={saving}
            >
              {modal === 'create' ? 'Tạo nhân sự' : 'Lưu thay đổi'}
            </AdminButton>
          </div>
        </form>
      </AdminModal>
    </>
  )
}
