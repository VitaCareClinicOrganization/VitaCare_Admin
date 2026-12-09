'use client'

import PackageSchedulesField from './PackageSchedulesField'
import { ReceptionDay } from '../types/catalog.types'

interface Props {
  branches: { id: string; name: string }[]
  value: ReceptionDay[]
  onChange: (schedules: ReceptionDay[]) => void
  disabled?: boolean
  methodCode?: string
}

export default function PackageBranchSchedulesField({ branches, value, onChange, disabled, methodCode }: Props) {
  if (!branches.length) return null

  const primaryBranchId = branches[0]?.id
  const sourceBranchId = branches.find((b) => value.some((day) => String(day.branchId) === String(b.id)))?.id || primaryBranchId
  const days = value.filter((day) => String(day.branchId) === String(sourceBranchId))
  const weekendOnly = methodCode === 'AFTER_HOURS'

  const handleScheduleChange = (next: ReceptionDay[]) => {
    onChange(
      branches.flatMap((branch) =>
        next.map((day) => ({ ...day, branchId: branch.id })),
      ),
    )
  }

  return (
    <div className="sm:col-span-2">
      <PackageSchedulesField
        value={days}
        weekendOnly={weekendOnly}
        disabled={disabled}
        onChange={handleScheduleChange}
      />
    </div>
  )
}
