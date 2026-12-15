'use client'

import { AuthProvider } from '@/context/AuthContext'
import StaffRealtimeNotifications from '@/modules/reception/components/StaffRealtimeNotifications'

export default function Providers({ children }: { children: React.ReactNode }) {
  return <AuthProvider><StaffRealtimeNotifications />{children}</AuthProvider>
}
