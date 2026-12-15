'use client'

import React, { useState } from 'react'
import { useNavigate } from '@/common/hooks/useNextNavigation'
import { useAuth } from '@/common/hooks/useAuth'

import {
  LayoutDashboard,
  CalendarCheck,
  Calendar,
  Stethoscope,
  FileText,
  FlaskConical,
  FileSpreadsheet,
  DoorOpen,
  UserPlus,
  Users,
  UserCheck,
  LogOut,
  X,
  Menu,
  ChevronRight,
  CreditCard,
  RotateCcw,
  Loader2,
  type LucideIcon,
} from 'lucide-react'

const ICON_MAP: Record<string, LucideIcon> = {
  dashboard: LayoutDashboard,
  calendar: CalendarCheck,
  waiting: UserCheck,
  schedule: Calendar,
  exam: Stethoscope,
  history: FileText,
  laboratory: FlaskConical,
  prescription: FileSpreadsheet,
  reception: DoorOpen,
  registration: UserPlus,
  patients: Users,
  billing: CreditCard,
  refunds: RotateCcw,
}

export interface StaffMobileHeaderProps {
  onOpenMenu: () => void
  roleTitle?: string
  title?: string
}

export function StaffMobileHeader({
  onOpenMenu,
  roleTitle,
  title = 'VitaCare Clinic',
}: StaffMobileHeaderProps) {
  return (
    <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-slate-200 bg-white px-4 lg:hidden shrink-0 shadow-2xs">
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={onOpenMenu}
          className="rounded border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 cursor-pointer"
          aria-label="Mở menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="flex items-center gap-2">
          <img src="/imgs/logo/logo2.png" alt="VitaCare Clinic" className="h-7 w-7 object-contain" />
          <span className="text-sm font-extrabold text-emerald-800 tracking-tight">{title}</span>
        </div>
      </div>
      {roleTitle && (
        <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded">
          {roleTitle}
        </span>
      )}
    </header>
  )
}

export interface RoleSidebarProps {
  role?: string
  active?: string
  user?: any
  onLogout?: () => void
  hideTopBar?: boolean
  isOpen?: boolean
  onClose?: () => void
}

export default function RoleSidebar({
  role = 'doctor',
  active = 'dashboard',
  user,
  onLogout,
  isOpen,
  onClose,
}: RoleSidebarProps) {
  const navigate = useNavigate()
  const { isLoggingOut } = useAuth()
  const [internalOpen, setInternalOpen] = useState(false)
  const open = isOpen !== undefined ? isOpen : internalOpen
  const handleClose = onClose || (() => setInternalOpen(false))

  const doctor = role === 'doctor'
  const links = doctor
    ? [
        ['calendar', 'Lịch khám', '/doctor'],
        ['waiting', 'Chờ khám bệnh', '/doctor?view=waiting'],
        ['schedule', 'Lịch làm việc', '/doctor?view=schedule'],
        ['history', 'Lịch sử khám', '/doctor?view=history'],
      ]
    : [
        ['dashboard', 'Tổng quan', '/dashboard'],
        ['reception', 'Tiếp nhận', '/reception'],
        ['patients', 'Bệnh nhân', '/reception/patients'],
        ['registration', 'Đăng ký bệnh nhân', '/registration'],
        ['billing', 'Thu phí & Hoàn tiền', '/billing'],
      ]

  const name = String(user?.fullName || user?.displayName || user?.email || (doctor ? 'Bác sĩ' : 'Nhân viên'))
  const avatar = name.split(/\s+/).slice(-2).map((x) => x[0]).join('').toUpperCase() || 'NV'

  const handleNav = (href: string, state?: any) => {
    handleClose()
    navigate(href, state)
  }

  return (
    <>
      {/* Mobile Backdrop */}
      {open && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-xs lg:hidden transition-opacity"
          onClick={handleClose}
          aria-hidden="true"
        />
      )}

      {/* Sidebar container */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[244px] flex-col border-r border-slate-200 bg-white transition-transform duration-300 ease-in-out lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Logo thương hiệu & nút đóng trên mobile */}
        <div className="flex h-[76px] items-center justify-between border-b border-slate-100 px-4">
          <div
            className="flex items-center gap-3 cursor-pointer hover:bg-slate-50/60 transition-colors flex-1 min-w-0"
            onClick={() => handleNav(doctor ? '/doctor' : '/dashboard')}
          >
            <img
              src="/imgs/logo/logo2.png"
              alt="VitaCare Clinic"
              className="h-11 w-11 object-contain shrink-0"
            />
            <div className="min-w-0 flex-1">
              <b className="text-sm font-extrabold text-emerald-800 tracking-tight block truncate">
                VitaCare Clinic
              </b>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 truncate">
                {doctor ? 'Bác sĩ' : 'Nhân viên tiếp nhận'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className={`p-1.5 ${doctor ? 'rounded-xl' : 'rounded'} text-slate-400 hover:text-slate-600 hover:bg-slate-100 lg:hidden cursor-pointer shrink-0 ml-1`}
            aria-label="Đóng menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Phân hệ làm việc */}
        <div className="px-5 pt-3 pb-1">
          <p className="text-[9px] font-bold uppercase tracking-[.16em] text-slate-400">
            {doctor ? 'PHÒNG KHÁM' : 'KHÔNG GIAN LÀM VIỆC'}
          </p>
          <p className="text-xs font-extrabold text-emerald-800">
            {doctor ? 'BÁC SĨ' : 'LỄ TÂN & TIẾP NHẬN'}
          </p>
        </div>

        {/* Danh sách menu */}
        <nav className="flex-1 space-y-1 overflow-y-auto p-3 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
          {links.map(([id, label, href]) => {
            const IconComp = ICON_MAP[id] || LayoutDashboard
            const selected = active === id || (active === 'refunds' && id === 'billing') || (active === 'exam' && id === 'calendar')
            return (
              <button
                key={id}
                type="button"
                aria-current={selected ? 'page' : undefined}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-[13px] transition-colors cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 ${
                  selected
                    ? 'bg-slate-100/70 font-medium text-slate-900'
                    : 'font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
                onClick={() => handleNav(href, id === 'registration' ? { state: { createNew: true } } : undefined)}
              >
                <IconComp className={`w-[18px] h-[18px] shrink-0 ${selected ? 'text-emerald-700' : 'text-slate-500'}`} strokeWidth={1.8} aria-hidden="true" />
                <span>{label}</span>
              </button>
            )
          })}
        </nav>

        {/* Góc menu dưới: Thông tin phòng khám/nhân viên & nút Đăng xuất */}
        <div className="border-t border-slate-100 p-3 bg-white space-y-2">
          <button
            type="button"
            onClick={() => handleNav('/profile')}
            aria-label={`Xem thông tin cá nhân của ${name}`}
            title="Xem thông tin cá nhân"
            aria-current={active === 'profile' ? 'page' : undefined}
            className={`flex w-full items-center gap-2.5 ${doctor ? 'rounded' : 'rounded-xl'} border ${active === 'profile' ? 'border-emerald-200 bg-emerald-50' : 'border-slate-200/70 bg-white'} px-3 py-3 text-left cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--clinic-primary)]`}
          >
            <span className="grid h-9 w-9 place-items-center rounded-full bg-[var(--clinic-primary-soft)] text-xs font-bold text-[var(--clinic-primary)] shrink-0">
              {avatar}
            </span>
            <div className="min-w-0 flex-1">
              <b className="block line-clamp-2 break-words text-xs font-semibold leading-5 text-slate-800" title={name}>
                {name}
              </b>
              <p className="mt-0.5 text-[11px] leading-4 text-slate-500">
                {doctor ? 'Bác sĩ' : 'Nhân viên tiếp nhận'}
              </p>
            </div>
            <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onLogout}
            disabled={isLoggingOut}
            className="flex w-full items-center justify-center gap-2 rounded bg-rose-50 hover:bg-rose-100 border border-rose-200 px-3 py-2 text-xs font-bold text-rose-700 transition-colors cursor-pointer shadow-2xs disabled:opacity-60 disabled:cursor-not-allowed"
            title="Đăng xuất khỏi hệ thống"
          >
            {isLoggingOut ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> : <LogOut className="w-4 h-4" strokeWidth={2} aria-hidden="true" />}
            <span>{isLoggingOut ? 'Đang đăng xuất…' : 'Đăng xuất'}</span>
          </button>
        </div>
      </aside>
    </>
  )
}
