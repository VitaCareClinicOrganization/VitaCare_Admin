'use client'

import { useCallback, useEffect, useRef } from 'react'
import { X } from 'lucide-react'
import toast, { Toaster } from 'react-hot-toast'
import { useAuth } from '@/common/hooks/useAuth'
import { listDoctorAppointments } from '@/modules/admin/services/appointments'
import { appointmentState } from '@/modules/doctor/utils/appointmentFilters'
import { useAppointmentsSocket, type AppointmentBookedEvent, type AppointmentStatusChangedEvent } from '@/modules/admin/hooks/useAppointmentsSocket'

export default function StaffRealtimeNotifications() {
  const { user, role, isAuthenticated, isInitializing, isLoggingOut } = useAuth()
  const enabled = !isInitializing && !isLoggingOut && isAuthenticated && ['receptionist', 'doctor'].includes(role)
  const branchId = user?.branchId ?? user?.branch?.id
  const activeUserRef = useRef<string | null>(null)
  activeUserRef.current = enabled ? user?.id : null

  useEffect(() => {
    toast.remove()
    return () => { toast.remove() }
  }, [user?.id])

  const showNotice = useCallback((id: string, title: string, detail: string) => {
    toast.success((item) => (
      <div className="flex min-w-0 items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-semibold text-green-900">{title}</p>
          {detail && <p className="mt-0.5 break-words text-xs leading-5 text-green-800">{detail}</p>}
        </div>
        <button type="button" onClick={() => toast.dismiss(item.id)} aria-label="Đóng thông báo"
          className="shrink-0 rounded p-1 text-green-700 hover:bg-green-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-green-600">
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    ), { id })
  }, [])

  useAppointmentsSocket({
    enabled,
    onAppointmentBooked: useCallback((event: AppointmentBookedEvent) => {
      if (role !== 'receptionist') return
      if (!branchId || String(event.branchId) !== String(branchId)) return
      const date = event.appointmentDate?.slice(0, 10).split('-').reverse().join('/')
      const detail = [
        event.bookingCode, event.patientName,
        event.servicePackageName || event.packageName || event.specialtyName,
        [date, event.startTime?.slice(0, 5)].filter(Boolean).join(' · '),
      ].filter(Boolean).join(' · ')
      showNotice(`appointment-booked:${event.appointmentId}`, 'Có lịch hẹn mới', detail)
    }, [role, branchId, showNotice]),
    onStatusChanged: useCallback(async (event: AppointmentStatusChangedEvent) => {
      const status = String(event.status).toUpperCase()
      if (status === String(event.previousStatus).toUpperCase()) return
      if (role === 'doctor') {
        if (status !== 'CHECKED_IN') return
        if (branchId && event.branchId != null && String(event.branchId) !== String(branchId)) return
        const sessionUserId = activeUserRef.current
        try {
          // The API limits results to the signed-in doctor's assigned appointments.
          const rows = await listDoctorAppointments()
          if (!sessionUserId || activeUserRef.current !== sessionUserId) return
          const appointment = rows.find((row: any) => String(row.id) === String(event.appointmentId))
          if (!appointment || appointmentState(appointment) !== 'CHECKED_IN') return
          const queue = appointment.visitQueueNumber ?? appointment.queueNumber
          const detail = [
            appointment.ticket || appointment.bookingCode || event.bookingCode,
            appointment.patient?.fullName || 'Bệnh nhân',
            queue != null ? `STT ${queue}` : '',
          ].filter(Boolean).join(' · ')
          showNotice(`doctor-checkin:${event.appointmentId}`, 'Bệnh nhân đã check-in, đang chờ khám', detail)
        } catch {
          // Do not show an unverified appointment or interrupt the current screen.
        }
        return
      }
      if (!branchId || String(event.branchId) !== String(branchId)) return
      const labels: Record<string, string> = {
        CHECKED_IN: 'Bệnh nhân đã check-in', COMPLETED: 'Lịch khám đã hoàn thành',
        CANCELLED: 'Lịch hẹn đã hủy', NO_SHOW: 'Bệnh nhân không đến khám',
      }
      if (!labels[status]) return
      showNotice(`appointment-status:${event.appointmentId}`, labels[status], event.bookingCode || '')
    }, [role, branchId, showNotice]),
  })

  return <Toaster position="top-right" containerStyle={{ top: 20, right: 20, zIndex: 10050 }}
    toastOptions={{
      duration: 8000,
      iconTheme: { primary: '#22a447', secondary: '#ffffff' },
      style: {
        maxWidth: 380, padding: '10px 12px', borderRadius: 8,
        background: '#f0fdf4', border: '1px solid #bbf7d0', color: '#166534',
        boxShadow: '0 3px 12px rgb(22 101 52 / 0.10)',
      },
    }} />
}
