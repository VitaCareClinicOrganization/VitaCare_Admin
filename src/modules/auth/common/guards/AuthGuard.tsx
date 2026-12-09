'use client'

import { useEffect } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { useAuth } from '../../../../common/hooks/useAuth'

const STAFF_ROLES = ['admin', 'chain_manager', 'branch_manager', 'doctor', 'receptionist']

function homePathForRole(role: string): string {
  if (role === 'doctor') return '/doctor'
  if (role === 'receptionist') return '/reception'
  if (['admin', 'chain_manager', 'branch_manager'].includes(role)) return '/dashboard'
  return '/login'
}

export default function AuthGuard({ children, allowedRoles }: { children: React.ReactNode; allowedRoles?: string[] }) {
  const pathname = usePathname()
  const router = useRouter()
  const { isAuthenticated, isInitializing, role } = useAuth()

  const normalizedRole = String(role || '').trim().toLowerCase()
  const isStaff = STAFF_ROLES.includes(normalizedRole)
  const wrongRole = Boolean(allowedRoles?.length && !allowedRoles.includes(normalizedRole))

  useEffect(() => {
    if (isInitializing) return
    if (!isAuthenticated || !isStaff) {
      sessionStorage.setItem(
        'medilink:navigation:/login',
        JSON.stringify({
          from: pathname,
          message: !isAuthenticated
            ? 'Vui lòng đăng nhập để tiếp tục.'
            : 'Chỉ nhân viên phòng khám mới có quyền truy cập trang này.',
        }),
      )
      router.replace('/login')
    } else if (wrongRole) {
      router.replace(homePathForRole(normalizedRole))
    }
  }, [isAuthenticated, isInitializing, isStaff, normalizedRole, pathname, router, wrongRole])

  if (isInitializing) {
    return (
      <div className="grid min-h-screen place-items-center bg-slate-50 text-sm text-slate-500">
        Đang xác thực phiên đăng nhập…
      </div>
    )
  }

  if (!isAuthenticated || !isStaff || wrongRole) return null
  return children
}
