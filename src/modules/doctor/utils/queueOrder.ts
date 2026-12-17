export interface WaitingQueueSortable {
  id?: string
  appointmentDate?: string | null
  startTime?: string | null
  endTime?: string | null
  checkedInAt?: string | null
  queueNumber?: number | string | null
  visitQueueNumber?: number | string | null
}

/**
 * Xác định bệnh nhân check-in trễ (sau giờ kết thúc khung giờ hẹn theo giờ VN UTC+7).
 * Không thay đổi STT gốc (queueNumber), chỉ dùng để xếp xuống sau nhóm đúng giờ.
 */
export function isLateCheckIn(item: WaitingQueueSortable): boolean {
  if (!item.checkedInAt || !item.appointmentDate) return false
  const datePart = String(item.appointmentDate).slice(0, 10)
  const boundaryTime = String(item.endTime || item.startTime || '').trim()
  if (!/^\d{4}-\d{2}-\d{2}$/.test(datePart) || !/^\d{2}:\d{2}/.test(boundaryTime)) return false

  const checkedInMs = Date.parse(item.checkedInAt)
  const deadlineMs = Date.parse(`${datePart}T${boundaryTime.slice(0, 5)}:00+07:00`)
  if (!Number.isFinite(checkedInMs) || !Number.isFinite(deadlineMs)) return false
  return checkedInMs > deadlineMs
}

function getQueueRank(item: WaitingQueueSortable): number {
  const raw = item.visitQueueNumber ?? item.queueNumber
  if (raw == null || raw === '') return Number.MAX_SAFE_INTEGER
  const num = Number(raw)
  return Number.isFinite(num) ? num : Number.MAX_SAFE_INTEGER
}

function compareCheckedInAt(a: WaitingQueueSortable, b: WaitingQueueSortable): number {
  const tA = a.checkedInAt ? Date.parse(a.checkedInAt) : NaN
  const tB = b.checkedInAt ? Date.parse(b.checkedInAt) : NaN
  if (Number.isFinite(tA) && Number.isFinite(tB) && tA !== tB) return tA - tB
  if (Number.isFinite(tA) && !Number.isFinite(tB)) return -1
  if (!Number.isFinite(tA) && Number.isFinite(tB)) return 1
  return 0
}

/**
 * Thứ tự hàng đợi khám trực tiếp:
 * 1. Nhóm check-in đúng giờ / sớm đứng trước; nhóm đến trễ (checkedInAt > endTime) đứng sau.
 * 2. Trong nhóm đúng giờ: ưu tiên STT (queueNumber) tăng dần -> checkedInAt -> startTime.
 * 3. Trong nhóm đến trễ: ưu tiên checkedInAt tăng dần (ai tới trước khám bù trước) -> STT -> startTime.
 */
export function compareOnsiteWaitingAppointments(a: WaitingQueueSortable, b: WaitingQueueSortable): number {
  const lateA = isLateCheckIn(a)
  const lateB = isLateCheckIn(b)
  if (lateA !== lateB) return lateA ? 1 : -1

  if (lateA) {
    const byCheckIn = compareCheckedInAt(a, b)
    if (byCheckIn) return byCheckIn
    const byQueue = getQueueRank(a) - getQueueRank(b)
    if (byQueue) return byQueue
  } else {
    const byQueue = getQueueRank(a) - getQueueRank(b)
    if (byQueue) return byQueue
    const byCheckIn = compareCheckedInAt(a, b)
    if (byCheckIn) return byCheckIn
  }

  const byStart = String(a.startTime || '99:99').localeCompare(String(b.startTime || '99:99'))
  if (byStart) return byStart
  return String(a.id || '').localeCompare(String(b.id || ''))
}
