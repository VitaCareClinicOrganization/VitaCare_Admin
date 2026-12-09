'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '../../../../common/hooks/useAuth'

const STAFF_ROLES = ['admin', 'chain_manager', 'branch_manager', 'doctor', 'receptionist']

function homePathForRole(role: string): string {
  if (role === 'doctor') return '/doctor'
  if (role === 'receptionist') return '/reception'
  return '/dashboard'
}

export default function GuestGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const { isAuthenticated, isInitializing, role } = useAuth()

  const normalizedRole = String(role || '').trim().toLowerCase()
  const isStaff = STAFF_ROLES.includes(normalizedRole)

  useEffect(() => {
    if (!isInitializing && isAuthenticated && isStaff) {
      router.replace(homePathForRole(normalizedRole))
    }
  }, [isAuthenticated, isInitializing, isStaff, normalizedRole, router])

  if (isInitializing) return null
  return isAuthenticated && isStaff ? null : children
}
