'use client'

import React from 'react'
import { Config, formatPackageReception, at, money } from '../types/catalog.types'

interface CatalogTableProps {
  resource: string
  cfg: Config
  filtered: any[]
  loading: boolean
  q: string
  setQ: (q: string) => void
  filterBranchId: string
  setFilterBranchId: (id: string) => void
  filterSessionType: string
  setFilterSessionType: (s: string) => void
  options: Record<string, any[]>
  sortKey: string
  setSortKey: (k: string) => void
  sortDir: 'asc' | 'desc'
  setSortDir: React.Dispatch<React.SetStateAction<'asc' | 'desc'>>
  syncingVectors: boolean
  onSyncVectors: () => void
  onRefresh: () => void
  onDetail: (row: any) => void
  onEdit: (row: any) => void
  onRemove: (row: any) => void
  onAssignManager?: (row: any) => void
  onAssignSpecialties?: (row: any) => void
  canEdit?: boolean
  canSyncVectors?: boolean
  canRemove?: boolean
  display: (key: string, value: any) => React.ReactNode
}

export default function CatalogTable({
  resource,
  cfg,
  filtered,
  loading,
  q,
  setQ,
  filterBranchId,
  setFilterBranchId,
  filterSessionType,
  setFilterSessionType,
  options,
  sortKey,
  setSortKey,
  sortDir,
  setSortDir,
  syncingVectors,
  onSyncVectors,
  onRefresh,
  onDetail,
  onEdit,
  onRemove,
  onAssignManager,
  onAssignSpecialties,
  canEdit = true,
  canSyncVectors = true,
  canRemove = true,
  display,
}: CatalogTableProps) {
  return (
    <section className="mt-5 rounded border border-slate-200 bg-white">
      {resource === 'service-packages' ? (
        <div className="border-b p-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                className="w-full rounded border border-slate-200 px-3 py-2 text-sm focus:border-slate-400 focus:outline-none"
                placeholder="Tìm kiếm tên hoặc mã gói khám..."
              />
            </div>

            <select
              value={filterBranchId}
              onChange={(e) => setFilterBranchId(e.target.value)}
              className="rounded border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-slate-400 focus:outline-none"
            >
              <option value="">Tất cả cơ sở</option>
              {(options.branches || []).map((b: any) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>

            <select
              value={filterSessionType}
              onChange={(e) => setFilterSessionType(e.target.value)}
              className="rounded border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-slate-400 focus:outline-none"
            >
              <option value="">Tất cả buổi tiếp nhận</option>
              <option value="MORNING">Buổi sáng (07:30 - 11:30)</option>
              <option value="AFTERNOON">Buổi chiều (13:30 - 17:00)</option>
              <option value="EVENING">Ngoài giờ (17:00 - 20:30)</option>
            </select>

            {(filterBranchId || filterSessionType || q) && (
              <button
                type="button"
                onClick={() => {
                  setQ('')
                  setFilterBranchId('')
                  setFilterSessionType('')
                }}
                className="rounded border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                Xóa lọc
              </button>
            )}

            <button
              type="button"
              onClick={onRefresh}
              className="rounded border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Làm mới
            </button>

            {canSyncVectors && (<button
              type="button"
              disabled={syncingVectors}
              onClick={onSyncVectors}
              className="rounded border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100 disabled:opacity-50 transition-colors cursor-pointer"
              title="Đồng bộ Vector Embedding cho toàn bộ gói khám vào Redis qua RabbitMQ"
            >
              {syncingVectors ? 'Đang gửi task…' : '⚡ Đồng bộ Vector AI'}
            </button>)}
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2 border-b p-4">
          {resource === 'rooms' && (
            <select
              value={filterBranchId}
              onChange={(e) => setFilterBranchId(e.target.value)}
              className="w-full max-w-xs rounded border border-slate-200 bg-white px-3 py-2 text-sm"
            >
              <option value="">Tất cả chi nhánh</option>
              {(options.branches || []).map((branch: any) => (
                <option key={branch.id} value={branch.id}>
                  {branch.name}
                </option>
              ))}
            </select>
          )}
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="w-full max-w-md rounded border px-3 py-2 text-sm"
            placeholder={`Tìm ${cfg.singular}...`}
          />
          <button
            onClick={onRefresh}
            className="rounded border px-3 text-xs font-bold hover:bg-slate-50 cursor-pointer"
          >
            Làm mới
          </button>
        </div>
      )}

      <div className="overflow-x-auto no-scrollbar [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden [-webkit-overflow-scrolling:touch]">
        {resource === 'service-packages' ? (
          <table className="w-full min-w-[1060px] table-fixed text-left text-xs">
            <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500 border-b border-slate-200">
              <tr>
                <th className="whitespace-nowrap px-4 py-3 w-[132px]">Mã</th>
                <th className="whitespace-nowrap px-4 py-3">Tên gói dịch vụ</th>
                <th className="whitespace-nowrap px-4 py-3">Chuyên khoa &amp; Hình thức</th>
                <th className="whitespace-nowrap px-4 py-3 w-[125px]">Cơ sở áp dụng</th>
                <th className="whitespace-nowrap px-4 py-3">Thời gian tiếp nhận</th>
                <th className="whitespace-nowrap px-4 py-3 w-[105px]">Giá gói</th>
                <th className="whitespace-nowrap px-4 py-3 w-[215px] text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-slate-400">
                    Đang tải dữ liệu…
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-slate-400">
                    Chưa có gói dịch vụ nào.
                  </td>
                </tr>
              ) : (
                filtered.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/70 transition">
                    <td className="px-4 py-3.5 align-top whitespace-nowrap">
                      <span className="font-mono text-[11px] text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200/70">
                        {row.code}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <div className="font-semibold text-slate-900 text-xs break-words">{row.name}</div>
                      {row.isFeatured && (
                        <span className="mt-1 inline-flex rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700">
                          Nổi bật
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <div className="flex flex-col items-start gap-1">
                        {row.specialty?.name && (
                          <span className="inline-flex items-center rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                            {row.specialty.name}
                          </span>
                        )}
                        {row.bookingMethod?.name && (
                          <span className="text-[11px] text-slate-500">{row.bookingMethod.name}</span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      {(() => {
                        const branchNames: string[] = [
                          ...new Set([
                            ...(row.branches?.map((link: any) => link.branch?.name) || []),
                          ].filter(Boolean)),
                        ] as string[]
                        const totalBranches = (options.branches || []).length
                        const isAllBranches = totalBranches > 0 && branchNames.length >= totalBranches
                        return (
                          <div className="flex flex-wrap gap-1">
                            {isAllBranches ? (
                              <span className="inline-flex items-center rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">
                                Tất cả cơ sở
                              </span>
                            ) : branchNames.length > 0 ? (
                              branchNames.map((name) => (
                                <span
                                  key={name}
                                  className="inline-flex items-center rounded bg-slate-100 px-1.5 py-0.5 text-xs font-medium text-slate-800"
                                >
                                  {name}
                                </span>
                              ))
                            ) : (
                              <span className="text-xs text-slate-400">—</span>
                            )}
                          </div>
                        )
                      })()}
                    </td>
                    <td className="px-5 py-3.5 align-top">
                      <div className="max-w-sm text-xs leading-relaxed text-slate-700">{formatPackageReception(row)}</div>
                    </td>
                    <td className="px-5 py-3.5 align-top whitespace-nowrap">
                      <span className="font-bold text-slate-900 text-sm">{money(row.price)}</span>
                    </td>
                    <td className="px-5 py-3.5 align-top whitespace-nowrap text-right">
                      <button
                        type="button"
                        onClick={() => onDetail(row)}
                        className="mr-2 rounded border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:border-slate-300 cursor-pointer"
                      >
                        Chi tiết
                      </button>
                      {canEdit && (<button
                        type="button"
                        onClick={() => onEdit(row)}
                        className="mr-2 rounded border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:border-slate-300 cursor-pointer"
                      >
                        Sửa
                      </button>)}
                      {canRemove && (<button
                        type="button"
                        onClick={() => onRemove(row)}
                        className="rounded border border-rose-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 hover:border-rose-300 cursor-pointer"
                      >
                        Ngừng dùng
                      </button>)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        ) : (
          <table className="w-full min-w-[780px] text-left text-xs">
            <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500 border-b border-slate-200">
              <tr>
                {cfg.columns.map(([key, label]) => {
                  const isSorted = sortKey === key
                  return (
                    <th
                      key={key}
                      onClick={() => {
                        if (sortKey === key) {
                          setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
                        } else {
                          setSortKey(key)
                          setSortDir('asc')
                        }
                      }}
                      className="whitespace-nowrap px-4 py-3 cursor-pointer select-none hover:bg-slate-100 transition-colors"
                      title={`Bấm để sắp xếp theo ${label}`}
                    >
                      <div className="inline-flex items-center gap-1.5 whitespace-nowrap">
                        <span>{label}</span>
                        <span
                          className={`text-[10px] ${
                            isSorted ? 'text-emerald-700 font-bold' : 'text-slate-300'
                          }`}
                        >
                          {isSorted ? (sortDir === 'asc' ? '▲' : '▼') : '⇅'}
                        </span>
                      </div>
                    </th>
                  )
                })}
                <th className="whitespace-nowrap px-4 py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={cfg.columns.length + 1} className="px-4 py-16 text-center text-slate-400">
                    Đang tải dữ liệu…
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={cfg.columns.length + 1} className="px-4 py-16 text-center text-slate-400">
                    Chưa có dữ liệu.
                  </td>
                </tr>
              ) : (
                filtered.map((row) => (
                  <tr key={row.id} className="border-t border-slate-100 hover:bg-slate-50/70 transition">
                    {cfg.columns.map(([key]) => {
                      const isCode = key === 'code' || key === 'id'
                      const isName = key === 'name' || key.endsWith('.name')
                      const isSingleLine =
                        isCode ||
                        isName ||
                        key === 'phoneNumber' ||
                        key === 'operatingHours' ||
                        key === 'price' ||
                        key === 'isActive' ||
                        key === 'province' ||
                        key === 'district' ||
                        key === 'priority'

                      return (
                        <td
                          key={key}
                          className={`px-4 py-3 text-xs ${
                            resource === 'branches' && key === 'name'
                              ? 'min-w-[180px] max-w-[280px] text-slate-900'
                              : isCode
                              ? 'font-mono text-slate-700 whitespace-nowrap font-medium'
                              : isName
                              ? 'font-semibold text-slate-900 whitespace-nowrap'
                              : isSingleLine
                              ? 'text-slate-600 whitespace-nowrap'
                              : 'text-slate-600 min-w-[200px]'
                          }`}
                        >
                          {resource === 'branches' && key === 'name' ? <>
                            <p className="font-semibold [overflow-wrap:anywhere]">{row.name}</p>
                            <p className="mt-1 text-xs font-normal text-slate-500">{row.province || 'Chưa cập nhật khu vực'}</p>
                          </> : <>
                            {display(key, at(row, key))}
                            {resource === 'branches' && key === 'managerNames' && onAssignManager && <button
                              type="button"
                              onClick={() => onAssignManager(row)}
                              disabled={!row.isActive}
                              className="mt-1 block rounded py-1 text-xs font-medium text-emerald-800 underline-offset-2 hover:underline focus-visible:ring-2 focus-visible:ring-emerald-600 disabled:cursor-not-allowed disabled:opacity-40"
                            >{row.managers?.length ? 'Đổi quản lý' : 'Bổ nhiệm quản lý'}</button>}
                          </>}
                        </td>
                      )
                    })}
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      {canEdit && resource === 'rooms' && onAssignSpecialties && (
                        <button
                          type="button"
                          onClick={() => onAssignSpecialties(row)}
                          className="mr-1.5 rounded border border-emerald-200 bg-white px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 hover:border-emerald-300 cursor-pointer"
                        >
                          Gán chuyên khoa
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onDetail(row)}
                        className="mr-1.5 rounded border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:border-slate-300 cursor-pointer"
                      >
                        Chi tiết
                      </button>
                      {canEdit && (<button
                        type="button"
                        onClick={() => onEdit(row)}
                        className="mr-1.5 rounded border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:border-slate-300 cursor-pointer"
                      >
                        Sửa
                      </button>)}
                      {canRemove && (
                        <button
                          type="button"
                          onClick={() => onRemove(row)}
                          className="rounded border border-rose-200 bg-white px-2.5 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-50 hover:border-rose-300 cursor-pointer"
                        >
                          Ngừng dùng
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
      </div>
      <footer className="border-t border-slate-100 px-4 py-3 text-xs text-slate-400">Tổng cộng {filtered.length} bản ghi</footer>
    </section>
  )
}
