import { useMemo, useState } from 'react'
import AppointmentDetail from '../../components/AppointmentDetail'
import { SpatialDial } from '../../components/SpatialDial'
import { Button, Card, DeptDot, Empty, Field, Icon, Input, PageHeader, Segmented, Select, StatusBadge, UrgentBadge } from '../../components/ui'
import { LOCATION_LABEL, STATUS_LABEL, addDays, thaiDate, toKey, toMin, type LocationType, type Status } from '../../data'
import { useStore } from '../../store'

type ViewMode = 'ALL' | 'ANALYTICS' | 'TABLE'

const STATUS_COLORS: Record<Status, string> = {
  APPROVED: '#10b981',
  PENDING: '#f59e0b',
  RESCHEDULE: '#0ea5e9',
  REJECTED: '#f43f5e',
  CANCELLED: '#94a3b8',
}

export default function Reports() {
  const { appointments, departments, executives, categories, userById, deptById, catById } = useStore()
  const [from, setFrom] = useState(toKey(addDays(new Date(), -30)))
  const [to, setTo] = useState(toKey(addDays(new Date(), 30)))
  const [execId, setExecId] = useState('')
  const [deptId, setDeptId] = useState('')
  const [statusFilter, setStatusFilter] = useState<'' | Status>('')
  const [q, setQ] = useState('')
  const [view, setView] = useState<ViewMode>('ALL')
  const [openId, setOpenId] = useState<string | null>(null)

  const applyPreset = (daysBack: number, daysAhead: number) => {
    const now = new Date()
    setFrom(toKey(addDays(now, daysBack)))
    setTo(toKey(addDays(now, daysAhead)))
  }

  const applyThisMonth = () => {
    const now = new Date()
    setFrom(toKey(new Date(now.getFullYear(), now.getMonth(), 1)))
    setTo(toKey(new Date(now.getFullYear(), now.getMonth() + 1, 0)))
  }

  const rows = useMemo(
    () =>
      appointments
        .filter(
          (a) =>
            a.kind === 'REQUEST' &&
            a.date >= from &&
            a.date <= to &&
            (!execId || a.execId === execId) &&
            (!deptId || a.deptId === deptId),
        )
        .sort((a, b) => (a.date < b.date ? 1 : -1)),
    [appointments, from, to, execId, deptId],
  )

  const filteredTable = useMemo(
    () =>
      rows
        .filter((a) => !statusFilter || a.status === statusFilter)
        .filter((a) => {
          if (!q.trim()) return true
          const hay = `${a.title} ${userById(a.requesterId)?.name || ''} ${deptById(a.deptId)?.name || ''} ${catById(a.categoryId)?.name || ''}`.toLowerCase()
          return hay.includes(q.trim().toLowerCase())
        }),
    [rows, statusFilter, q, userById, deptById, catById],
  )

  const approvedRows = rows.filter((a) => a.status === 'APPROVED')
  const pendingRows = rows.filter((a) => a.status === 'PENDING' || a.status === 'RESCHEDULE')
  const urgentCount = rows.filter((a) => a.urgency === 'URGENT').length
  const approvalRate = rows.length ? Math.round((approvedRows.length / rows.length) * 100) : 0
  const totalMinutes = approvedRows.reduce((sum, a) => sum + Math.max(0, toMin(a.end) - toMin(a.start)), 0)
  const totalHours = (totalMinutes / 60).toFixed(1).replace(/\.0$/, '')

  const byStatus = (['APPROVED', 'PENDING', 'RESCHEDULE', 'REJECTED', 'CANCELLED'] as Status[]).map((s) => {
    const n = rows.filter((a) => a.status === s).length
    return { s, n, pct: rows.length ? Math.round((n / rows.length) * 100) : 0 }
  })

  const byDept = departments
    .map((d) => ({ d, n: rows.filter((a) => a.deptId === d.id).length }))
    .filter((x) => x.n > 0)
    .sort((a, b) => b.n - a.n)
  const maxDept = Math.max(1, ...byDept.map((x) => x.n))

  const byLoc = (Object.keys(LOCATION_LABEL) as LocationType[]).map((k) => ({
    k,
    label: LOCATION_LABEL[k],
    n: rows.filter((a) => a.locationType === k).length,
  }))
  const maxLoc = Math.max(1, ...byLoc.map((x) => x.n))

  const byCat = categories
    .map((c) => ({ c, n: rows.filter((a) => a.categoryId === c.id).length }))
    .filter((x) => x.n > 0)
    .sort((a, b) => b.n - a.n)

  const byExec = executives.map((e) => {
    const list = rows.filter((a) => a.execId === e.id)
    const app = list.filter((a) => a.status === 'APPROVED').length
    return { e, n: list.length, app }
  })

  const slots = [
    { l: 'ช่วงเช้า (ก่อน 12:00)', f: (h: number) => h < 12 },
    { l: 'ช่วงบ่าย (12:00–15:00)', f: (h: number) => h >= 12 && h < 15 },
    { l: 'ช่วงเย็น (หลัง 15:00)', f: (h: number) => h >= 15 },
  ].map((s) => ({ l: s.l, n: rows.filter((a) => s.f(Number(a.start.slice(0, 2)))).length }))

  const exportCsv = () => {
    const head = ['วันที่', 'เวลา', 'หัวข้อ', 'หมวดหมู่', 'ผู้จอง', 'ฝ่ายงาน', 'ผู้บริหาร', 'สถานที่', 'จำนวนผู้เข้าร่วม', 'ความเร่งด่วน', 'สถานะ']
    const lines = filteredTable.map((a) => [
      a.date,
      `${a.start}-${a.end}`,
      a.title,
      `${catById(a.categoryId)?.name || ''}${a.categoryDetail ? ` (${a.categoryDetail})` : ''}`,
      userById(a.requesterId)?.name,
      deptById(a.deptId)?.name,
      userById(a.execId)?.name,
      `${LOCATION_LABEL[a.locationType]}${a.locationDetail ? ` (${a.locationDetail})` : ''}`,
      a.attendeeCount ?? a.external?.count ?? 1,
      a.urgency === 'URGENT' ? 'ด่วน' : 'ปกติ',
      STATUS_LABEL[a.status],
    ])
    const csv = '\uFEFF' + [head, ...lines].map((r) => r.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `sp-execq-report_${from}_${to}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="ศูนย์รายงานเลขานุการ"
        title="รายงานสรุปการนัดหมาย"
        desc={`ช่วงวันที่ ${thaiDate(from)} – ${thaiDate(to)}`}
        actions={
          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <Segmented
              value={view}
              onChange={setView}
              options={[
                { value: 'ALL', label: 'ทั้งหมด' },
                { value: 'ANALYTICS', label: 'เฉพาะสถิติ' },
                { value: 'TABLE', label: 'เฉพาะตาราง' },
              ]}
            />
            <Button variant="secondary" icon="file" onClick={() => window.print()}>
              พิมพ์ / PDF
            </Button>
            <Button icon="download" onClick={exportCsv}>
              ส่งออก CSV
            </Button>
          </div>
        }
      />

      {/* Filter Bar with Quick Date Presets */}
      <Card className="space-y-3 p-4 print:hidden">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-[#2a2a2a]/70">ช่วงเวลาด่วน:</span>
          {[
            { label: '7 วันล่าสุด', fn: () => applyPreset(-7, 0) },
            { label: '30 วันล่าสุด', fn: () => applyPreset(-30, 0) },
            { label: 'เดือนนี้', fn: applyThisMonth },
            { label: '±30 วัน (ค่าเริ่มต้น)', fn: () => applyPreset(-30, 30) },
          ].map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={p.fn}
              className="rounded-full border border-[#0d0d0d]/20 bg-[#eff0f3] px-3 py-1 text-xs font-semibold text-[#0d0d0d] transition hover:border-[#0d0d0d] hover:bg-[#fff2e8]"
            >
              {p.label}
            </button>
          ))}
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="ตั้งแต่วันที่">
            <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          </Field>
          <Field label="ถึงวันที่">
            <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          </Field>
          <Field label="ผู้บริหาร">
            <Select value={execId} onChange={(e) => setExecId(e.target.value)}>
              <option value="">ทุกท่าน</option>
              {executives.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="ฝ่ายงาน">
            <Select value={deptId} onChange={(e) => setDeptId(e.target.value)}>
              <option value="">ทุกฝ่ายงาน</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </Select>
          </Field>
        </div>
      </Card>

      {/* Top 4 Executive KPI Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card className="border-2 border-[#0d0d0d] bg-[#ff8e3c] p-4 text-[#0d0d0d] shadow-[3px_3px_0_#0d0d0d]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#0d0d0d]/80">คำขอทั้งหมด</span>
            {urgentCount > 0 && <span className="rounded-full bg-[#0d0d0d] px-2 py-0.5 text-[10px] font-bold text-white">ด่วน {urgentCount}</span>}
          </div>
          <div className="mt-1 text-3xl font-bold tabular-nums">{rows.length}</div>
          <div className="mt-1 text-xs text-[#0d0d0d]/75">รายการในช่วงที่เลือก</div>
        </Card>

        <Card className="p-4">
          <div className="text-xs font-semibold text-[#2a2a2a]/70">อนุมัติแล้ว</div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-emerald-600 tabular-nums">{approvedRows.length}</span>
            <span className="text-xs font-bold text-emerald-700">({approvalRate}%)</span>
          </div>
          <div className="mt-1 text-xs text-[#2a2a2a]/65">จากทั้งหมด {rows.length} คำขอ</div>
        </Card>

        <Card className="p-4">
          <div className="text-xs font-semibold text-[#2a2a2a]/70">ชั่วโมงนัดหมายที่อนุมัติ</div>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="text-3xl font-bold text-[#d9376e] tabular-nums">{totalHours}</span>
            <span className="text-xs font-semibold text-[#2a2a2a]/70">ชม.</span>
          </div>
          <div className="mt-1 text-xs text-[#2a2a2a]/65">เฉลี่ย {approvedRows.length ? Math.round(totalMinutes / approvedRows.length) : 0} นาที/นัด</div>
        </Card>

        <Card className="p-4">
          <div className="text-xs font-semibold text-[#2a2a2a]/70">ค้างพิจารณา / รอผู้จองยืนยัน</div>
          <div className="mt-1 text-3xl font-bold text-amber-600 tabular-nums">{pendingRows.length}</div>
          <div className="mt-1 text-xs text-[#2a2a2a]/65">
            รออนุมัติ {rows.filter((a) => a.status === 'PENDING').length} · เสนอใหม่ {rows.filter((a) => a.status === 'RESCHEDULE').length}
          </div>
        </Card>
      </div>

      {view !== 'TABLE' && (
        <>
          {/* Status Distribution Bar */}
          <Card className="p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#0d0d0d]">สัดส่วนสถานะคำขอทั้งหมด</h3>
              <span className="text-xs text-[#2a2a2a]/60">คลิกที่ป้ายสถานะเพื่อกรองตารางด้านล่าง</span>
            </div>
            <div className="flex h-4 w-full overflow-hidden rounded-full bg-[#eff0f3]">
              {byStatus.map(({ s, n, pct }) =>
                n > 0 ? (
                  <div
                    key={s}
                    style={{ width: `${pct}%`, background: STATUS_COLORS[s] }}
                    title={`${STATUS_LABEL[s]}: ${n} (${pct}%)`}
                    className="h-full transition-all"
                  />
                ) : null,
              )}
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {byStatus.map(({ s, n, pct }) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setStatusFilter((prev) => (prev === s ? '' : s))}
                  className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs transition ${
                    statusFilter === s ? 'border-[#0d0d0d] bg-[#fff2e8] font-bold shadow-[2px_2px_0_#0d0d0d]' : 'border-[#0d0d0d]/15 bg-[#fffffe] hover:bg-[#eff0f3]'
                  }`}
                >
                  <span className="size-2.5 rounded-full" style={{ background: STATUS_COLORS[s] }} />
                  <span>{STATUS_LABEL[s]}</span>
                  <b className="tabular-nums">{n}</b>
                  <span className="text-[#2a2a2a]/60">({pct}%)</span>
                </button>
              ))}
            </div>
          </Card>

          {/* 3-Column Bento Analytics */}
          <div className="grid gap-4 lg:grid-cols-3">
            {/* Department Breakdown */}
            <Card className="p-5">
              <h3 className="mb-4 text-sm font-bold text-[#0d0d0d]">สถิติแยกตามฝ่ายงาน</h3>
              {byDept.length === 0 ? (
                <Empty text="ไม่มีข้อมูลในช่วงที่เลือก" />
              ) : (
                <ul className="space-y-3">
                  {byDept.map(({ d, n }) => (
                    <li key={d.id} className="space-y-1 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex min-w-0 items-center gap-2 truncate font-medium text-[#0d0d0d]">
                          <DeptDot color={d.color} className="size-2 shrink-0" />
                          <span className="truncate">{d.name}</span>
                        </span>
                        <span className="shrink-0 font-bold text-[#0d0d0d] tabular-nums">{n}</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-[#eff0f3]">
                        <div className="h-full rounded-full" style={{ width: `${(n / maxDept) * 100}%`, background: d.color }} />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            {/* Location & Category Breakdown */}
            <Card className="space-y-5 p-5">
              <div>
                <h3 className="mb-3 text-sm font-bold text-[#0d0d0d]">สถิติตามสถานที่ / ช่องทาง</h3>
                <ul className="space-y-2.5">
                  {byLoc.map((l) => (
                    <li key={l.k} className="space-y-1 text-xs">
                      <div className="flex justify-between">
                        <span className="text-[#2a2a2a]">{l.label}</span>
                        <b className="text-[#0d0d0d] tabular-nums">{l.n}</b>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-[#eff0f3]">
                        <div className="h-full rounded-full bg-[#ff8e3c]" style={{ width: `${(l.n / maxLoc) * 100}%` }} />
                      </div>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="border-t border-[#0d0d0d]/10 pt-4">
                <h3 className="mb-2.5 text-sm font-bold text-[#0d0d0d]">หมวดหมู่เรื่อง</h3>
                {byCat.length === 0 ? (
                  <p className="text-xs text-[#2a2a2a]/50">ไม่มีข้อมูล</p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {byCat.map(({ c, n }) => (
                      <span key={c.id} className="inline-flex items-center gap-1.5 rounded-full bg-[#eff0f3] px-2.5 py-1 text-xs text-[#0d0d0d]">
                        <span>{c.name}</span>
                        <b className="text-[#d9376e] tabular-nums">{n}</b>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </Card>

            {/* Approval Dial + Exec & Time Slots */}
            <div className="space-y-4">
              <Card className="p-5">
                <h3 className="mb-1 text-sm font-bold text-[#0d0d0d]">อัตราการอนุมัติคำขอ</h3>
                <SpatialDial value={approvalRate} label="อนุมัติแล้ว" sublabel={`${approvedRows.length} จากทั้งหมด ${rows.length} คำขอ`} size={155} />
              </Card>

              <Card className="p-5">
                <h3 className="mb-2.5 text-sm font-bold text-[#0d0d0d]">ปริมาณงานผู้บริหาร</h3>
                <div className="space-y-1.5">
                  {byExec.map(({ e, n, app }) => (
                    <div key={e.id} className="flex items-center justify-between text-xs">
                      <span className="text-[#2a2a2a]/85">{e.title}</span>
                      <span className="tabular-nums">
                        <b className="text-[#0d0d0d]">{n}</b> <span className="text-[#2a2a2a]/60">(อนุมัติ {app})</span>
                      </span>
                    </div>
                  ))}
                </div>
                <div className="mt-4 border-t border-[#0d0d0d]/10 pt-3">
                  <h4 className="mb-2 text-xs font-bold text-[#0d0d0d]">ช่วงเวลายอดนิยม</h4>
                  {slots.map((s) => (
                    <div key={s.l} className="flex justify-between py-0.5 text-xs">
                      <span className="text-[#2a2a2a]/80">{s.l}</span>
                      <b className="text-[#0d0d0d] tabular-nums">{s.n}</b>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          </div>
        </>
      )}

      {view !== 'ANALYTICS' && (
        <Card className="overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#0d0d0d]/15 bg-[#eff0f3]/60 px-5 py-3">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-[#0d0d0d]">รายการนัดหมาย ({filteredTable.length})</h3>
              {statusFilter && (
                <button
                  type="button"
                  onClick={() => setStatusFilter('')}
                  className="rounded-full bg-[#fff2e8] px-2.5 py-0.5 text-xs font-semibold text-[#d9376e] ring-1 ring-[#0d0d0d]/20"
                >
                  สถานะ: {STATUS_LABEL[statusFilter]} ✕
                </button>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2 print:hidden">
              <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as '' | Status)} className="w-36">
                <option value="">ทุกสถานะ</option>
                {(Object.keys(STATUS_LABEL) as Status[]).map((s) => (
                  <option key={s} value={s}>
                    {STATUS_LABEL[s]}
                  </option>
                ))}
              </Select>
              <div className="relative">
                <Icon name="search" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-[#2a2a2a]/50" />
                <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ค้นหาหัวข้อ / ผู้จอง" className="w-56 pl-9" />
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-sm">
              <thead className="bg-[#eff0f3] text-left text-xs text-[#2a2a2a]/70">
                <tr>
                  <th className="px-5 py-2.5 font-semibold">วันเวลา</th>
                  <th className="px-3 py-2.5 font-semibold">หัวข้อ / หมวดหมู่</th>
                  <th className="px-3 py-2.5 font-semibold">ฝ่ายงาน</th>
                  <th className="px-3 py-2.5 font-semibold">สถานที่</th>
                  <th className="px-3 py-2.5 font-semibold">ผู้เข้าร่วม</th>
                  <th className="px-3 py-2.5 font-semibold">ผู้บริหาร</th>
                  <th className="px-5 py-2.5 font-semibold">สถานะ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#0d0d0d]/10">
                {filteredTable.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-10 text-center text-sm text-[#2a2a2a]/50">
                      ไม่พบรายการนัดหมายตามเงื่อนไขที่เลือก
                    </td>
                  </tr>
                ) : (
                  filteredTable.map((a) => (
                    <tr key={a.id} onClick={() => setOpenId(a.id)} className="cursor-pointer transition hover:bg-[#fff2e8]/60">
                      <td className="px-5 py-3 whitespace-nowrap">
                        <div className="font-medium text-[#0d0d0d]">{thaiDate(a.date)}</div>
                        <div className="text-xs text-[#2a2a2a]/65 tabular-nums">
                          {a.start}–{a.end} น.
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-1.5 font-semibold text-[#0d0d0d]">
                          <span>{a.title}</span>
                          {a.urgency === 'URGENT' && <UrgentBadge />}
                        </div>
                        <div className="text-xs text-[#2a2a2a]/65">
                          {catById(a.categoryId)?.name}
                          {a.categoryDetail ? ` — ${a.categoryDetail}` : ''}
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <span className="flex items-center gap-1.5 text-xs">
                          <DeptDot color={deptById(a.deptId)?.color} className="size-2 shrink-0" />
                          <span>{deptById(a.deptId)?.name}</span>
                        </span>
                      </td>
                      <td className="px-3 py-3 text-xs text-[#2a2a2a]">
                        <div>{LOCATION_LABEL[a.locationType]}</div>
                        {a.locationDetail && <div className="max-w-[160px] truncate text-[#2a2a2a]/65">{a.locationDetail}</div>}
                      </td>
                      <td className="px-3 py-3 text-xs font-medium text-[#0d0d0d] tabular-nums">
                        {a.attendeeCount ?? a.external?.count ?? 1} คน
                      </td>
                      <td className="px-3 py-3 text-xs text-[#2a2a2a]">{userById(a.execId)?.title}</td>
                      <td className="px-5 py-3">
                        <StatusBadge status={a.status} />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <AppointmentDetail appt={appointments.find((a) => a.id === openId) || null} onClose={() => setOpenId(null)} />
    </div>
  )
}
