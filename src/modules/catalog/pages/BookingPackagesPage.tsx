'use client'

import { useAuth } from '@/common/hooks/useAuth'
import BranchPackagesPage from './BranchPackagesPage'
import SystemCatalogCrudPage from './SystemCatalogCrudPage'

export default function BookingPackagesPage() {
  const { role } = useAuth()
  if (role === 'branch_manager') return <BranchPackagesPage />
  return <SystemCatalogCrudPage resource="service-packages" />
}
