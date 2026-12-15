'use client'

import AuthGuard from '@/modules/auth/common/guards/AuthGuard'
import { useAuth } from '@/common/hooks/useAuth'
import { Dashboard } from '@/modules/analytics'
import { RolePortal } from '@/modules/portal'

export default function DashboardPage() {
  const { role } = useAuth()

  return (
    <AuthGuard allowedRoles={['admin', 'chain_manager', 'branch_manager', 'receptionist']}>
      {role === 'receptionist' ? <Dashboard /> : <RolePortal />}
    </AuthGuard>
  )
}
