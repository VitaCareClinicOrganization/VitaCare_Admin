'use client'

import React, { useState } from 'react'
import { CheckCircle2, X, Printer, Pencil, Loader2, AlertCircle, Copy, Check, QrCode, Smartphone } from 'lucide-react'
import { Can } from '@/common/components/auth/Can'
import { AppPermission } from '@/common/constants/permissions.constant'
import {
  appointmentSourceLabel,
  appointmentSourceTitle,
} from '@/modules/admin/utils/appointmentSource'
import {
  ageFromDobField,
  doctorDisplayName,
  doctorSpecialtyDisplay,
  formatDateTimeVi,
  formatDateVi,
  formatDob,
  formatExamTimeLine,
  formatPaidByLine,
  formatVnd,
  patientListDisplayName,
  paymentMethodLabel,
  receptionStatusMeta,
  sourceCreatorLabel,
} from './receptionHelpers'
import { updatePatientProfileByStaff } from '../services/receptionService'

interface ReceptionDetailModalProps {
  isOpen: boolean
  onClose: () => void
  activeDetail: any
  detailStatus: string
  canEditStatus: boolean
  pastSlotDetail: boolean
  canFinishConfirm: boolean
  isPaid: boolean
  consultationFee: number
  paymentMethod: string
  setPaymentMethod: (val: string) => void
  paymentSaving: boolean
  handleRecordPayment: () => void
  paymentErr: string
  visitQueueDraft: string
  setVisitQueueDraft: (val: string) => void
  saving: boolean
  handleFinishConfirm: () => void
  handleCancelAppointment: () => void
  openRegistrationFromActive: () => void
  printInvoiceDisabled: boolean
  printSlipDisabled: boolean
  printBothDisabled: boolean
  printInvoiceOnly: () => void
  printSlipOnly: () => void
  printBothFromDetail: () => void
  saveMsg: string
  saveErr: string
  visitErr: string
  detailErr: string
  handleManualCheckIn?: () => void
  onMarkCompleted?: () => void
  onPatientProfileUpdated?: (updatedPatient: any) => void
}

function InfoRow({ label, value, isMono, isHighlight, isLast }: { label: string; value: React.ReactNode; isMono?: boolean; isHighlight?: boolean; isLast?: boolean }) {
  return (
    <div className={`flex justify-between py-1.5 ${isLast ? '' : 'border-b border-slate-100'}`}>
      <dt className="text-slate-500 font-medium text-xs">{label}</dt>
      <dd className={`text-xs font-semibold max-w-[220px] text-right truncate ${isMono ? 'font-mono' : ''} ${isHighlight ? 'text-emerald-700 font-bold' : 'text-slate-900'}`}>
        {value || '—'}
      </dd>
    </div>
  )
}

export default function ReceptionDetailModal({
  isOpen,
  onClose,
  activeDetail,
  canEditStatus,
  pastSlotDetail,
  canFinishConfirm,
  isPaid,
  consultationFee,
  paymentMethod,
  setPaymentMethod,
  paymentSaving,
  handleRecordPayment,
  paymentErr,
  visitQueueDraft,
  setVisitQueueDraft,
  saving,
  handleFinishConfirm,
  handleCancelAppointment,
  openRegistrationFromActive,
  printInvoiceDisabled,
  printSlipDisabled,
  printBothDisabled,
  printInvoiceOnly,
  printSlipOnly,
  printBothFromDetail,
  saveMsg,
  saveErr,
  visitErr,
  detailErr,
  handleManualCheckIn,
  onMarkCompleted,
  onPatientProfileUpdated,
}: ReceptionDetailModalProps) {
  const [isEditingPatient, setIsEditingPatient] = useState(false)
  const [patientForm, setPatientForm] = useState({
    fullName: '',
    phone: '',
    dateOfBirth: '',
    gender: 'male',
    nationalId: '',
    healthInsuranceNumber: '',
    address: '',
  })
  const [patientSaving, setPatientSaving] = useState(false)
  const [patientSaveErr, setPatientSaveErr] = useState('')
  const [copiedNote, setCopiedNote] = useState(false)

  if (!isOpen || !activeDetail) return null
  const isTelehealth = activeDetail.isTelehealth || activeDetail.bookingMethod?.code === 'ONLINE_CONSULTATION'
  const todayInVietnam = new Date(Date.now() + 7 * 60 * 60 * 1000).toISOString().slice(0, 10)
  const isCheckInDay = String(activeDetail.appointmentDate || '').slice(0, 10) === todayInVietnam

  const { patient, doctor } = activeDetail
  const statusMeta = receptionStatusMeta(activeDetail)
  const isOnlinePaid = isPaid && (
    String(activeDetail.payment?.method || '').toLowerCase() === 'online' ||
    String(activeDetail.payment?.method || '').toLowerCase() === 'momo' ||
    activeDetail.source === 'online' ||
    activeDetail.bookingSource === 'online'
  )

  const ticketCode = activeDetail?.ticket || activeDetail?.bookingCode || activeDetail?.id?.slice(0, 8) || 'VITACARE'
  const transferNote = `TT LK ${ticketCode}`
  const feeAmount = Math.round(consultationFee || 0)
  const qrUrl = `https://img.vietqr.io/image/MB-0987654321-compact2.png?amount=${feeAmount}&addInfo=${encodeURIComponent(transferNote)}&accountName=PHONG%20KHAM%20DA%20KHOA%20VITACARE`

  const handleCopyNote = (text: string) => {
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(text)
      setCopiedNote(true)
      setTimeout(() => setCopiedNote(false), 2000)
    }
  }

  const handleOpenEditPatient = () => {
    if (!patient) return
    const rawDob = patient.dateOfBirth ? String(patient.dateOfBirth).slice(0, 10) : ''
    const rawGender = String(patient.gender || 'male').toLowerCase()
    setPatientForm({
      fullName: patient.fullName || patient.name || '',
      phone: patient.phone || patient.phoneNumber || '',
      dateOfBirth: rawDob,
      gender: rawGender.includes('fe') || rawGender.includes('nữ') ? 'female' : rawGender.includes('other') || rawGender.includes('khác') ? 'other' : 'male',
      nationalId: patient.nationalId || '',
      healthInsuranceNumber: patient.healthInsuranceNumber || '',
      address: patient.address || '',
    })
    setPatientSaveErr('')
    setIsEditingPatient(true)
  }

  const handleSavePatient = async () => {
    const patientId = patient?.id
    if (!patientId) {
      setPatientSaveErr('Không tìm thấy thông tin hồ sơ bệnh nhân.')
      return
    }
    if (!patientForm.fullName.trim()) {
      setPatientSaveErr('Vui lòng nhập họ và tên bệnh nhân.')
      return
    }

    try {
      setPatientSaving(true)
      setPatientSaveErr('')
      const genderUpper = patientForm.gender.toUpperCase()
      const payload: Record<string, any> = {
        fullName: patientForm.fullName.trim(),
        gender: ['MALE', 'FEMALE', 'OTHER'].includes(genderUpper) ? genderUpper : undefined,
        phoneNumber: patientForm.phone.trim() || undefined,
        nationalId: patientForm.nationalId.trim() || undefined,
        healthInsuranceNumber: patientForm.healthInsuranceNumber.trim() || undefined,
        address: patientForm.address.trim() || undefined,
        ...(patientForm.dateOfBirth ? { dateOfBirth: patientForm.dateOfBirth } : {}),
      }

      const updated = await updatePatientProfileByStaff(patientId, payload)
      if (activeDetail.patient) {
        Object.assign(activeDetail.patient, {
          ...payload,
          name: patientForm.fullName.trim(),
          phone: patientForm.phone.trim(),
          dateOfBirth: patientForm.dateOfBirth,
          gender: patientForm.gender,
          ...(updated && typeof updated === 'object' ? updated : {}),
        })
      }
      onPatientProfileUpdated?.(updated || activeDetail.patient)
      setIsEditingPatient(false)
    } catch (err: any) {
      setPatientSaveErr(err?.message || 'Không thể lưu thông tin bệnh nhân.')
    } finally {
      setPatientSaving(false)
    }
  }

  const statusToneClasses = {
    booked: 'bg-blue-50 text-blue-700 border-blue-200',
    completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    cancelled: 'bg-slate-100 text-slate-600 border-slate-200',
  }[statusMeta.tone as string] || 'bg-amber-50 text-amber-700 border-amber-200'

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-white rounded shadow-2xl max-w-4xl w-full p-6 border border-slate-200 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-200">
          <div className="flex items-center gap-3">
            <span className="text-xs font-mono font-bold text-emerald-800 bg-emerald-50 px-3 py-1 rounded border border-emerald-200">
              {activeDetail.ticket || '—'}
            </span>
            <div>
              <h2 className="text-lg font-bold text-slate-900 leading-tight">
                {patientListDisplayName(patient)}
              </h2>
              <span className="text-xs text-slate-500 font-medium">Chi tiết hồ sơ tiếp nhận & điều phối</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {pastSlotDetail && (
              <span className="px-2.5 py-1 rounded text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200">
                Quá giờ slot
              </span>
            )}
            <span
              className="px-2.5 py-1 rounded text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200"
              title={appointmentSourceTitle(activeDetail)}
            >
              {appointmentSourceLabel(activeDetail)}
            </span>
            <span className={`px-2.5 py-1 rounded text-xs font-bold border ${statusToneClasses}`}>
              {statusMeta.label}
            </span>
            <button
              type="button"
              className="w-8 h-8 rounded flex items-center justify-center text-slate-500 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 transition ml-2 cursor-pointer border border-slate-200"
              onClick={onClose}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Alerts */}
        {saveMsg && <div className="mb-4 px-4 py-2.5 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded font-medium">{saveMsg}</div>}
        {(saveErr || visitErr || detailErr) && (
          <div className="mb-4 px-4 py-2.5 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded font-medium flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{saveErr || visitErr || detailErr}</span>
          </div>
        )}
        {pastSlotDetail && (
          <div className="mb-4 px-4 py-2.5 bg-amber-50 border border-amber-200 text-amber-900 text-xs rounded font-medium">
            Khung giờ hẹn đã kết thúc. Bạn có thể bấm <strong>Từ chối / Hủy</strong> nếu bệnh nhân không đến.
          </div>
        )}

        {/* 2 Cột: Thông tin bệnh nhân & Thông tin khám */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <section className="bg-slate-50 border border-slate-200/80 rounded p-4">
            <div className="flex items-center justify-between mb-2 pb-2 border-b border-slate-200">
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Thông tin bệnh nhân</h3>
              {patient?.id && (
                <button
                  type="button"
                  onClick={handleOpenEditPatient}
                  className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 flex items-center gap-1 cursor-pointer"
                >
                  <Pencil className="w-3 h-3" /> Sửa thông tin
                </button>
              )}
            </div>
            <dl>
              <InfoRow label="Mã bệnh nhân" value={patient?.patientCode || patient?.id} isMono />
              <InfoRow label="Họ và tên" value={patient?.fullName || patient?.name} />
              <InfoRow label="Số điện thoại" value={patient?.phone} />
              <InfoRow
                label="Ngày sinh / Tuổi"
                value={`${formatDob(patient?.dateOfBirth)}${ageFromDobField(patient?.dateOfBirth) ? ` (${ageFromDobField(patient?.dateOfBirth)} tuổi)` : ''}`}
              />
              <InfoRow
                label="Giới tính"
                value={patient?.gender?.toLowerCase().includes('fe') || patient?.gender?.toLowerCase().includes('nữ') ? 'Nữ' : patient?.gender ? 'Nam' : '—'}
              />
              <InfoRow label="Số CCCD" value={patient?.nationalId} isMono />
              <InfoRow label="Mã BHYT" value={patient?.healthInsuranceNumber} isMono />
              <InfoRow label="Địa chỉ" value={patient?.address} isLast />
            </dl>
          </section>

          <section className="bg-slate-50 border border-slate-200/80 rounded p-4">
            <div className="mb-2 pb-2 border-b border-slate-200">
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Thông tin khám bệnh</h3>
            </div>
            <dl>
              <InfoRow
                label="Hình thức khám"
                value={activeDetail.bookingMethod?.name || (isTelehealth ? 'Tư vấn trực tuyến' : activeDetail.bookingMethod?.code === 'HEALTH_PACKAGE' ? 'Gói khám sức khỏe' : ['CONSULTATION', 'DOCTOR'].includes(activeDetail.bookingMethod?.code) ? 'Khám với bác sĩ' : activeDetail.servicePackage ? 'Khám chuyên khoa' : doctor ? 'Khám với bác sĩ' : '—')}
                isHighlight
              />
              <InfoRow label="Ngày khám" value={formatDateVi(activeDetail.appointmentDate)} />
              <InfoRow label="Khung giờ" value={formatExamTimeLine(activeDetail.startTime, activeDetail.endTime)} isHighlight />
              <InfoRow label="Bác sĩ phụ trách" value={doctorDisplayName(doctor)} />
              <InfoRow label="Chuyên khoa" value={activeDetail.specialty?.name || activeDetail.servicePackage?.name || doctorSpecialtyDisplay(doctor)} />
              <InfoRow
                label="Dịch vụ / Gói khám"
                value={activeDetail.servicePackage?.name || (doctor ? 'Khám với bác sĩ' : activeDetail.bookingMethod?.name)}
                isHighlight
              />
              <InfoRow label="Người tạo" value={sourceCreatorLabel(activeDetail)} />
              <InfoRow label="Ghi chú" value={activeDetail.note} isLast />
            </dl>
          </section>
        </div>

        {isTelehealth ? (
          <section className="rounded border border-blue-200 bg-blue-50 p-4">
            <h3 className="text-xs font-bold text-blue-900">Tư vấn trực tuyến</h3>
            <p className="mt-2 text-xs text-blue-800">Bệnh nhân và bác sĩ tham gia tư vấn qua video theo giờ đã đặt, không cần phòng khám hoặc check-in tại quầy.</p>
            <p className="mt-2 text-xs font-semibold text-blue-900">{isPaid ? 'Đã thanh toán trực tuyến.' : 'Hệ thống chưa xác nhận thanh toán. Cần đối soát giao dịch trước khi xử lý; không thu thêm tại quầy.'}</p>
          </section>
        ) : (
          <>
            {/* 2 Khối: Thu phí & Điều phối */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
              <section className="bg-slate-50 border border-slate-200/80 rounded p-4 flex flex-col justify-between">
                <div>
                  <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-3">Thu phí khám ban đầu</h3>
                  <div className="flex items-baseline justify-between p-3 bg-white border border-slate-200 rounded mb-3">
                    <span className="text-xs font-medium text-slate-600">Số tiền phí khám:</span>
                    <strong className="text-xl font-extrabold text-emerald-700">{formatVnd(consultationFee)}</strong>
                  </div>

                  {isPaid ? (
                    <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded space-y-1.5 text-xs text-emerald-950">
                      <div className="font-bold flex items-center justify-between">
                        <div className="flex items-center gap-1.5 text-emerald-800">
                          <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                          <span>{isOnlinePaid ? 'Đã thanh toán (Online)' : 'Đã thu phí tại quầy'}</span>
                        </div>
                        {isOnlinePaid && (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-100 text-indigo-800 border border-indigo-200">
                            Cổng trực tuyến
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-emerald-700">
                        Phương thức: <strong>{isOnlinePaid ? 'MoMo / Trực tuyến' : paymentMethodLabel(activeDetail.payment?.method)}</strong>
                        {activeDetail.payment?.paidAt && ` · ${formatDateTimeVi(activeDetail.payment?.paidAt)}`}
                      </p>
                      {activeDetail.payment?.transactionId && (
                        <p className="text-[11px] text-slate-700 font-mono">
                          Mã giao dịch: <strong>{activeDetail.payment.transactionId}</strong>
                        </p>
                      )}
                      {activeDetail.payment?.paidBy && (
                        <p className="text-[11px] text-emerald-700">
                          Thu ngân: <strong>{formatPaidByLine(activeDetail.payment.paidBy)}</strong>
                        </p>
                      )}
                      {isOnlinePaid && (
                        <div className="mt-1 pt-1.5 border-t border-emerald-200/70 text-[11px] text-emerald-800">
                          ✓ Đã nhận diện thanh toán trước. Bỏ qua bước thu tiền tại quầy. Nhân viên tiếp nhận chọn phòng và bấm <strong>Xác nhận tiếp đón</strong>.
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1.5">Phương thức thu tiền:</label>
                        <select
                          className="w-full px-3 py-2 bg-white border border-slate-300 rounded text-xs font-medium text-slate-800 focus:outline-none focus:border-emerald-600"
                          value={paymentMethod}
                          disabled={!canEditStatus || paymentSaving}
                          onChange={(e) => setPaymentMethod(e.target.value)}
                        >
                          <option value="cash">Tiền mặt</option>
                          <option value="vietqr">Chuyển khoản VietQR</option>
                        </select>
                      </div>

                      {/* VietQR Display */}
                      {paymentMethod === 'vietqr' && (
                        <div className="p-3 bg-emerald-50/80 border border-emerald-200 rounded space-y-2.5">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-1.5">
                              <QrCode className="w-4 h-4 text-emerald-700" />
                              <span className="text-xs font-bold text-emerald-800">Chuyển khoản VietQR</span>
                            </div>
                            <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-100/90 px-2 py-0.5 rounded border border-emerald-200">
                              Quét mã ngân hàng
                            </span>
                          </div>

                          <div className="flex flex-col sm:flex-row items-center gap-3 bg-white p-2.5 rounded border border-emerald-100 shadow-2xs">
                            <div className="relative shrink-0 p-1.5 bg-white border border-emerald-200 rounded shadow-xs">
                              <img
                                src={qrUrl}
                                alt="Mã QR VietQR"
                                className="w-28 h-28 object-contain rounded"
                                loading="eager"
                              />
                            </div>

                            <div className="flex-1 min-w-0 space-y-1 text-xs">
                              <div>
                                <span className="text-[10px] text-slate-500 block">Số tiền phí khám:</span>
                                <strong className="text-sm font-extrabold text-emerald-800">{formatVnd(consultationFee)}</strong>
                              </div>
                              <div>
                                <span className="text-[10px] text-slate-500 block">Ngân hàng & Chủ TK:</span>
                                <span className="font-semibold text-slate-800 text-[11px] truncate block">MB Bank - PHÒNG KHÁM VITACARE</span>
                              </div>
                              <div>
                                <span className="text-[10px] text-slate-500 block">Số tài khoản:</span>
                                <span className="font-mono font-bold text-slate-800 text-[11px]">0987654321</span>
                              </div>
                              <div>
                                <span className="text-[10px] text-slate-500 block">Nội dung chuyển:</span>
                                <div className="flex items-center gap-1.5 mt-0.5">
                                  <code className="px-1.5 py-0.5 bg-slate-100 border border-slate-200 rounded font-mono text-[11px] font-bold text-slate-800 truncate">
                                    {transferNote}
                                  </code>
                                  <button
                                    type="button"
                                    onClick={() => handleCopyNote(transferNote)}
                                    className="p-1 rounded hover:bg-emerald-100 text-emerald-700 transition cursor-pointer"
                                    title="Sao chép nội dung"
                                  >
                                    {copiedNote ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>

                          <div className="text-[10px] text-emerald-800 bg-emerald-100/60 p-2 rounded border border-emerald-200/50 flex items-start gap-1.5 leading-tight">
                            <Smartphone className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                            <span>Bệnh nhân mở ứng dụng <strong>Ngân hàng bất kỳ</strong> &gt; chọn <strong>Quét mã QR</strong> để hoàn tất chuyển khoản.</span>
                          </div>
                        </div>
                      )}

                      {paymentErr && (
                        <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded font-semibold">
                          {paymentErr}
                        </div>
                      )}

                      <button
                        type="button"
                        className="w-full py-2 px-4 bg-emerald-700 hover:bg-emerald-800 text-white font-semibold rounded text-xs transition cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1.5"
                        disabled={!canEditStatus || paymentSaving}
                        onClick={handleRecordPayment}
                      >
                        {paymentSaving ? (
                          <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Đang xử lý…</>
                        ) : (
                          paymentMethod === 'vietqr'
                            ? 'Xác nhận đã nhận tiền chuyển khoản & Tiếp đón'
                            : 'Thu tiền mặt & Tự động xác nhận'
                        )}
                      </button>

                    </div>
                  )}
                </div>
              </section>

              <section className="bg-slate-50 border border-slate-200/80 rounded p-4 space-y-3">
                <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2">Thông tin tiếp nhận</h3>

                <div>
                  <span className="block text-[11px] font-bold text-slate-700 mb-1">Phòng khám theo ca bác sĩ</span>
                  <p className="text-xs font-medium text-slate-800">
                    {activeDetail?.isTelehealth || activeDetail?.bookingMethod?.code === 'ONLINE_CONSULTATION'
                      ? 'Tư vấn trực tuyến'
                      : activeDetail?.clinicRoomName || 'Chưa phân phòng'}
                  </p>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Số thứ tự khám (STT)</label>
                  <input
                    type="number"
                    min="1"
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded text-xs font-medium text-slate-800 focus:outline-none focus:border-emerald-600"
                    placeholder="STT đã cấp khi đặt lịch"
                    value={visitQueueDraft}
                    disabled={saving || (!canEditStatus && activeDetail?.workflowStatus !== 'CONFIRMED')}
                    onChange={(e) => setVisitQueueDraft(e.target.value)}
                  />
                </div>

                {/* Actions */}
                <div className="pt-2 flex flex-wrap items-center gap-2">
                  {activeDetail?.workflowStatus === 'CHECKED_IN' ? (
                    <>
                      <div className="flex-1 py-2 px-3 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded text-xs font-bold flex items-center justify-center">
                        ✓ Đã Check-in {visitQueueDraft ? `(STT: ${visitQueueDraft})` : ''}
                      </div>
                      {onMarkCompleted && (
                        <button
                          type="button"
                          className="py-2 px-3.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded transition cursor-pointer disabled:opacity-40"
                          disabled={saving}
                          onClick={onMarkCompleted}
                        >
                          Khám xong
                        </button>
                      )}
                      <button
                        type="button"
                        className="py-2 px-3 bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 text-xs font-semibold rounded transition cursor-pointer"
                        onClick={openRegistrationFromActive}
                      >
                        Phiếu đăng ký
                      </button>
                    </>
                  ) : activeDetail?.workflowStatus === 'CONFIRMED' ? (
                    <>
                      {handleManualCheckIn && (
                        <button
                          type="button"
                          className="flex-1 py-2 px-3 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded transition cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1.5"
                          disabled={saving || !isCheckInDay}
                          title={isCheckInDay ? undefined : 'Chỉ được check-in đúng ngày khám.'}
                          onClick={handleManualCheckIn}
                        >
                          {saving ? 'Đang xử lý…' : 'Xác nhận tiếp đón'}
                        </button>
                      )}
                      {!isCheckInDay && (
                        <p className="w-full text-xs text-amber-700" role="status">
                          Chỉ được check-in trong đúng ngày khám theo giờ Việt Nam.
                        </p>
                      )}
                      <button
                        type="button"
                        className="py-2 px-3 bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 text-xs font-semibold rounded transition cursor-pointer"
                        onClick={openRegistrationFromActive}
                      >
                        Phiếu đăng ký
                      </button>
                      <Can permission={AppPermission.APPOINTMENT_CANCEL}>
                        <button
                          type="button"
                          className="py-2 px-3 bg-white hover:bg-rose-50 border border-rose-200 text-rose-600 text-xs font-semibold rounded transition cursor-pointer disabled:opacity-40"
                          disabled={saving}
                          onClick={handleCancelAppointment}
                        >
                          Hủy lịch
                        </button>
                      </Can>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        className="flex-1 py-2 px-3.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded transition cursor-pointer disabled:opacity-40"
                        disabled={!canFinishConfirm || saving}
                        onClick={handleFinishConfirm}
                      >
                        {saving ? 'Đang lưu…' : 'Hoàn tất xác nhận'}
                      </button>
                      <Can permission={AppPermission.APPOINTMENT_CANCEL}>
                        <button
                          type="button"
                          className="py-2 px-3 bg-white hover:bg-rose-50 border border-rose-200 text-rose-600 text-xs font-semibold rounded transition cursor-pointer disabled:opacity-40"
                          disabled={!canEditStatus || saving}
                          onClick={handleCancelAppointment}
                        >
                          Từ chối / Hủy
                        </button>
                      </Can>
                      <button
                        type="button"
                        className="py-2 px-3 bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 text-xs font-semibold rounded transition cursor-pointer"
                        onClick={openRegistrationFromActive}
                      >
                        Phiếu đăng ký
                      </button>
                    </>
                  )}
                </div>

                {/* In ấn */}
                <div className="pt-3 border-t border-slate-200">
                  <span className="block text-[11px] font-bold text-slate-600 mb-1.5">In ấn hồ sơ:</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      className="flex-1 py-1.5 px-2 bg-white hover:bg-slate-100 border border-slate-300 rounded text-xs font-medium text-slate-700 transition cursor-pointer disabled:opacity-40 flex items-center justify-center gap-1.5"
                      disabled={printBothDisabled}
                      onClick={printBothFromDetail}
                    >
                      <Printer className="w-3.5 h-3.5 text-slate-500" />
                      <span>In cả hai</span>
                    </button>
                    <button
                      type="button"
                      className="py-1.5 px-2 bg-white hover:bg-slate-100 border border-slate-300 rounded text-xs font-medium text-slate-700 transition cursor-pointer disabled:opacity-40"
                      disabled={printSlipDisabled}
                      onClick={printSlipOnly}
                    >
                      In phiếu khám
                    </button>
                    <button
                      type="button"
                      className="py-1.5 px-2 bg-white hover:bg-slate-100 border border-slate-300 rounded text-xs font-medium text-slate-700 transition cursor-pointer disabled:opacity-40"
                      disabled={printInvoiceDisabled}
                      onClick={printInvoiceOnly}
                    >
                      In hóa đơn
                    </button>
                  </div>
                </div>
              </section>
            </div>

          </>
        )}

        {/* Modal Chỉnh sửa hồ sơ bệnh nhân */}
        {isEditingPatient && (
          <div className="fixed inset-0 z-60 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded p-5 max-w-lg w-full shadow-2xl border border-slate-100 space-y-4" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <h4 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  <Pencil className="w-4 h-4 text-emerald-700" />
                  Chỉnh sửa thông tin bệnh nhân
                </h4>
                <button
                  type="button"
                  onClick={() => setIsEditingPatient(false)}
                  className="w-7 h-7 rounded flex items-center justify-center text-slate-400 hover:text-slate-600 bg-slate-100 hover:bg-slate-200 transition cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {patientSaveErr && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded font-medium">
                  {patientSaveErr}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">Họ và tên *</label>
                  <input
                    type="text"
                    value={patientForm.fullName}
                    onChange={(e) => setPatientForm((p) => ({ ...p, fullName: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-300 rounded text-xs font-bold text-slate-900 focus:outline-none focus:border-emerald-600"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Số điện thoại</label>
                  <input
                    type="tel"
                    value={patientForm.phone}
                    onChange={(e) => setPatientForm((p) => ({ ...p, phone: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-300 rounded text-xs font-medium text-slate-900 focus:outline-none focus:border-emerald-600"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Giới tính</label>
                  <select
                    value={patientForm.gender}
                    onChange={(e) => setPatientForm((p) => ({ ...p, gender: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-300 rounded text-xs font-medium text-slate-900 focus:outline-none focus:border-emerald-600"
                  >
                    <option value="male">Nam</option>
                    <option value="female">Nữ</option>
                    <option value="other">Khác</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Ngày sinh (YYYY-MM-DD)</label>
                  <input
                    type="date"
                    value={patientForm.dateOfBirth}
                    onChange={(e) => setPatientForm((p) => ({ ...p, dateOfBirth: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-300 rounded text-xs font-medium text-slate-900 focus:outline-none focus:border-emerald-600"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Số CCCD / Hộ chiếu</label>
                  <input
                    type="text"
                    value={patientForm.nationalId}
                    onChange={(e) => setPatientForm((p) => ({ ...p, nationalId: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-300 rounded text-xs font-medium text-slate-900 focus:outline-none focus:border-emerald-600"
                  />
                </div>

                <div className="col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">Mã thẻ BHYT</label>
                  <input
                    type="text"
                    value={patientForm.healthInsuranceNumber}
                    onChange={(e) => setPatientForm((p) => ({ ...p, healthInsuranceNumber: e.target.value.toUpperCase() }))}
                    className="w-full px-3 py-2 border border-slate-300 rounded text-xs uppercase font-medium text-slate-900 focus:outline-none focus:border-emerald-600"
                  />
                </div>

                <div className="col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">Địa chỉ cư trú</label>
                  <input
                    type="text"
                    value={patientForm.address}
                    onChange={(e) => setPatientForm((p) => ({ ...p, address: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-300 rounded text-xs font-medium text-slate-900 focus:outline-none focus:border-emerald-600"
                  />
                </div>
              </div>

              <div className="flex gap-2.5 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsEditingPatient(false)}
                  className="flex-1 py-2 px-3 border border-slate-300 rounded text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
                >
                  Hủy bỏ
                </button>
                <button
                  type="button"
                  onClick={handleSavePatient}
                  disabled={patientSaving || !patientForm.fullName.trim()}
                  className="flex-1 py-2 px-3 bg-emerald-700 text-white rounded text-xs font-bold hover:bg-emerald-800 disabled:opacity-50 transition cursor-pointer flex items-center justify-center gap-1.5"
                >
                  {patientSaving ? <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Đang lưu…</> : 'Lưu thông tin'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
