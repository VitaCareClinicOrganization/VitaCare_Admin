'use client'

import { useEffect, useRef } from 'react'
import { getRealtimeSocket } from '../services/socket'

export interface AppointmentBookedEvent {
  appointmentId: string
  bookingCode?: string
  queueNumber?: number | string
  patientName?: string
  patientPhone?: string
  doctorId?: string
  doctorName?: string
  specialtyName?: string
  servicePackageName?: string
  packageName?: string
  bookingType?: 'DOCTOR' | 'SERVICE_PACKAGE' | 'HEALTH_PACKAGE'
  branchId?: string
  branchName?: string
  appointmentDate?: string
  startTime?: string
  endTime?: string
  status: string
}

export interface AppointmentStatusChangedEvent {
  appointmentId: string
  status: string
  previousStatus?: string
  bookingCode?: string
  branchId?: string
}

export interface UseAppointmentsSocketOptions {
  onAppointmentBooked?: (event: AppointmentBookedEvent) => void
  onStatusChanged?: (event: AppointmentStatusChangedEvent) => void
  onConnected?: () => void
  enabled?: boolean
}

export function useAppointmentsSocket({
  onAppointmentBooked,
  onStatusChanged,
  onConnected,
  enabled = true,
}: UseAppointmentsSocketOptions = {}) {
  const onBookedRef = useRef(onAppointmentBooked)
  onBookedRef.current = onAppointmentBooked

  const onStatusRef = useRef(onStatusChanged)
  onStatusRef.current = onStatusChanged

  const onConnectedRef = useRef(onConnected)
  onConnectedRef.current = onConnected

  useEffect(() => {
    if (!enabled) return

    const socket = getRealtimeSocket()

    const handleBooked = (data: AppointmentBookedEvent) => {
      console.log('[Realtime] Received appointment:booked', data)
      if (onBookedRef.current) {
        onBookedRef.current(data)
      }
    }

    const handleStatusChanged = (data: AppointmentStatusChangedEvent) => {
      console.log('[Realtime] Received appointment:status_changed', data)
      if (onStatusRef.current) {
        onStatusRef.current(data)
      }
    }

    const handleConnected = () => onConnectedRef.current?.()

    socket.on('appointment:booked', handleBooked)
    socket.on('appointment:status_changed', handleStatusChanged)
    socket.on('connect', handleConnected)

    return () => {
      socket.off('appointment:booked', handleBooked)
      socket.off('appointment:status_changed', handleStatusChanged)
      socket.off('connect', handleConnected)
    }
  }, [enabled])
}
