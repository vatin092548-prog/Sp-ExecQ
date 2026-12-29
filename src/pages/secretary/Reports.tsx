import { useMemo, useState } from 'react'
import AppointmentDetail from '../../components/AppointmentDetail'
import { SpatialDial } from '../../components/SpatialDial'
import { Button, Card, DeptDot, Empty, Field, Icon, Input, PageHeader, Segmented, Select, StatusBadge, UrgentBadge } from '../../components/ui'
import { LOCATION_LABEL, STATUS_LABEL, addDays, thaiDate, toKey, toMin, type Appointment, type LocationType, type Status } from '../../data'
import { useStore } from '../../store'

type ViewMode = 'ALL' | 'ANALYTICS' | 'TABLE'
type PeriodMode = 'TODAY' | '7D' | 'MONTH' | 'YEAR' | 'CUSTOM'
type UrgencyFilter = '' | 'URGENT' | 'NORMAL'
type SortOrder = 'DATE_DESC' | 'DATE_ASC' | 'URGENT_FIRST'

const THAI_FULL_MONTHS = [
  'มกราคม',
  'กุมภาพันธ์',
  'มีนาคม',
  'เมษายน',
  'พฤษภาคม',
  'มิถุนายน',
  'กรกฎาคม',
  'สิงหาคม',
  'กันยายน',
  'ตุลาคม',
  'พฤศจิกายน',
  'ธันวาคม',
]

const STATUS_ORDER: Status[] = ['APPROVED', 'PENDING', 'RESCHEDULE', 'REJECTED', 'CANCELLED']
const STATUS_COLORS: Record<Status, string> = {
  APPROVED: '#10b981',
  PENDING: '#f59e0b',
  RESCHEDULE: '#0ea5e9',
  REJECTED: '#f43f5e',
  CANCELLED: '#94a3b8',
}

const THAI_MONTHS = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.']

function formatDuration(mins: number) {
  if (mins <= 0) return '0 นาที'
  const h = Math.floor(mins / 60)
  const m = mins % 60
  if (h === 0) return `${m} นาที`
  return m === 0 ? `${h} ชม.` : `${h} ชม. ${m} น.`
}

function diffDays(from: string, to: string) {
  const a = new Date(from).getTime()
  const b = new Date(to).getTime()
  return Math.max(0, Math.round((b - a) / 86_400_000))
}

export default function Reports() {
  const { appointments, departments, executives, categories, userById, deptById, catById } = useStore()
  const now = new Date()
  const defaultFrom = toKey(addDays(now, -30))
  const defaultTo = toKey(addDays(now, 30))

  const [periodMode, setPeriodMode] = useState<PeriodMode>('CUSTOM')
  const [selMonth, setSelMonth] = useState<number>(now.getMonth())
  const [selYear, setSelYear] = useState<number>(now.getFullYear())
  const [from, setFrom] = useState(defaultFrom)
  const [to, setTo] = useState(defaultTo)
  const [execId, setExecId] = useState('')
  const [deptId, setDeptId] = useState('')
  const [urgencyFilter, setUrgencyFilter] = useState<UrgencyFilter>('')
  const [statusFilter, setStatusFilter] = useState<'' | Status>('')
  const [sortOrder, setSortOrder] = useState<SortOrder>('DATE_DESC')
  const [q, setQ] = useState('')
  const [view, setView] = useState<ViewMode>('ALL')
  const [openId, setOpenId] = useState<string | null>(null)

  const yearOptions = useMemo(() => {
    const curY = new Date().getFullYear()
    const set = new Set<number>([curY - 1, curY, curY + 1])
    for (const a of appointments) {
      const y = Number(a.date.slice(0, 4))
      if (y > 2000) set.add(y)
    }
    return Array.from(set).sort((a, b) => b - a)
  }, [appointments])

  const selectPeriod = (mode: PeriodMode, month = selMonth, year = selYear) => {
    setPeriodMode(mode)
    const today = new Date()
    if (mode === 'TODAY') {
      const k = toKey(today)
      setFrom(k)
      setTo(k)
    } else if (mode === '7D') {
      setFrom(toKey(addDays(today, -6)))
      setTo(toKey(today))
    } else if (mode === 'MONTH') {
      setFrom(toKey(new Date(year, month, 1)))
      setTo(toKey(new Date(year, month + 1, 0)))
    } else if (mode === 'YEAR') {
      setFrom(toKey(new Date(year, 0, 1)))
      setTo(toKey(new Date(year, 11, 31)))
    } else {
      setFrom(defaultFrom)
      setTo(defaultTo)
    }
  }

  const handleMonthChange = (month: number) => {
    setSelMonth(month)
    selectPeriod('MONTH', month, selYear)
  }

  const handleYearChange = (year: number) => {
    setSelYear(year)
    selectPeriod(periodMode === 'YEAR' ? 'YEAR' : 'MONTH', selMonth, year)
  }

  const hasActiveFilters = Boolean(
    execId || deptId || urgencyFilter || statusFilter || q.trim() || periodMode !== 'CUSTOM' || from !== defaultFrom || to !== defaultTo,
  )

  const resetFilters = () => {
    setPeriodMode('CUSTOM')
    setFrom(defaultFrom)
    setTo(defaultTo)
    setExecId('')
    setDeptId('')
    setUrgencyFilter('')
    setStatusFilter('')
    setQ('')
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
            (!deptId || a.deptId === deptId) &&
            (!urgencyFilter || a.urgency === urgencyFilter),
        )
        .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.start.localeCompare(a.start))),
    [appointments, from, to, execId, deptId, urgencyFilter],
  )

  const filteredTable = useMemo(() => {
    const query = q.trim().toLowerCase()
    const list = rows
      .filter((a) => !statusFilter || a.status === statusFilter)
      .filter((a) => {
        if (!query) return true
        const hay = [
          a.title,
          userById(a.requesterId)?.name,
          deptById(a.deptId)?.name,
          catById(a.categoryId)?.name,
          a.locationDetail,
          a.external?.name,
          a.external?.org,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
        return hay.includes(query)
      })

    return [...list].sort((a, b) => {
      if (sortOrder === 'DATE_ASC') return a.date.localeCompare(b.date) || a.start.localeCompare(b.start)
      if (sortOrder === 'URGENT_FIRST') {
        if (a.urgency !== b.urgency) return a.urgency === 'URGENT' ? -1 : 1
      }
      return b.date.localeCompare(a.date) || b.start.localeCompare(a.start)
    })
  }, [rows, statusFilter, q, sortOrder, userById, deptById, catById])

  const approvedRows = useMemo(() => rows.filter((a) => a.status === 'APPROVED'), [rows])
  const pendingRows = useMemo(() => rows.filter((a) => a.status === 'PENDING' || a.status === 'RESCHEDULE'), [rows])
  const urgentCount = useMemo(() => rows.filter((a) => a.urgency === 'URGENT').length, [rows])
  const externalCount = useMemo(() => rows.filter((a) => Boolean(a.external)).length, [rows])
  const approvalRate = rows.length ? Math.round((approvedRows.length / rows.length) * 100) : 0

  const totalMinutes = useMemo(
    () => approvedRows.reduce((sum, a) => sum + Math.max(0, toMin(a.end) - toMin(a.start)), 0),
    [approvedRows],
  )
  const totalHours = (totalMinutes / 60).toFixed(1).replace(/\.0$/, '')
  const totalAttendees = useMemo(
    () => approvedRows.reduce((sum, a) => sum + (a.attendeeCount ?? a.external?.count ?? 1), 0),
    [approvedRows],
  )

  const byStatus = useMemo(
    () =>
      STATUS_ORDER.map((s) => {
        const n = rows.filter((a) => a.status === s).length
        return { s, n, pct: rows.length ? Math.round((n / rows.length) * 100) : 0 }
      }),
    [rows],
  )

  const byDept = useMemo(() => {
    return departments
      .map((d) => {
        const list = rows.filter((a) => a.deptId === d.id)
        const app = list.filter((a) => a.status === 'APPROVED').length
        return { d, n: list.length, app, pct: rows.length ? Math.round((list.length / rows.length) * 100) : 0 }
      })
      .filter((x) => x.n > 0)
      .sort((a, b) => b.n - a.n)
  }, [departments, rows])
  const maxDept = Math.max(1, ...byDept.map((x) => x.n))

  const byLoc = useMemo(
    () =>
      (Object.keys(LOCATION_LABEL) as LocationType[]).map((k) => ({
        k,
        label: LOCATION_LABEL[k],
        n: rows.filter((a) => a.locationType === k).length,
      })),
    [rows],
  )
  const maxLoc = Math.max(1, ...byLoc.map((x) => x.n))

  const byCat = useMemo(
    () =>
      categories
        .map((c) => ({ c, n: rows.filter((a) => a.categoryId === c.id).length }))
        .filter((x) => x.n > 0)
        .sort((a, b) => b.n - a.n),
    [categories, rows],
  )

  const byExec = useMemo(
    () =>
      executives.map((e) => {
        const list = rows.filter((a) => a.execId === e.id)
        const app = list.filter((a) => a.status === 'APPROVED')
        const mins = app.reduce((sum, a) => sum + Math.max(0, toMin(a.end) - toMin(a.start)), 0)
        const rate = list.length ? Math.round((app.length / list.length) * 100) : 0
        return { e, n: list.length, app: app.length, hours: (mins / 60).toFixed(1).replace(/\.0$/, ''), rate }
      }),
    [executives, rows],
  )

  const slots = useMemo(
    () =>
      [
        { l: 'ช่วงเช้า (ก่อน 12:00)', f: (h: number) => h < 12 },
        { l: 'ช่วงบ่าย (12:00–15:00)', f: (h: number) => h >= 12 && h < 15 },
        { l: 'ช่วงเย็น (หลัง 15:00)', f: (h: number) => h >= 15 },
      ].map((s) => ({ l: s.l, n: rows.filter((a) => s.f(Number(a.start.slice(0, 2)))).length })),
    [rows],
  )

  const trendBuckets = useMemo(() => {
    const byDay = diffDays(from, to) <= 21
    const map = new Map<string, { key: string; label: string; total: number; approved: number }>()

    for (const a of rows) {
      const key = byDay ? a.date : a.date.slice(0, 7)
      let label = key
      if (byDay) {
        const [, mm, dd] = key.split('-').map(Number)
        label = `${dd} ${THAI_MONTHS[(mm || 1) - 1]}`
      } else {
        const [yy, mm] = key.split('-').map(Number)
        label = `${THAI_MONTHS[(mm || 1) - 1]} ${String((yy || 2026) + 543).slice(-2)}`
      }
      const cur = map.get(key) || { key, label, total: 0, approved: 0 }
      cur.total += 1
      if (a.status === 'APPROVED') cur.approved += 1
      map.set(key, cur)
    }

    return Array.from(map.values())
      .sort((a, b) => a.key.localeCompare(b.key))
      .slice(-12)
  }, [rows, from, to])
  const maxTrend = Math.max(1, ...trendBuckets.map((b) => b.total))

  const tableApprovedMins = useMemo(
    () =>
      filteredTable
        .filter((a) => a.status === 'APPROVED')
        .reduce((sum, a) => sum + Math.max(0, toMin(a.end) - toMin(a.start)), 0),
    [filteredTable],
  )

  const exportCsv = () => {
    const head = [
      'วันที่',
      'เวลา',
      'ระยะเวลา (นาที)',
      'หัวข้อ',
      'หมวดหมู่',
      'ผู้จอง',
      'ฝ่ายงาน',
      'ผู้บริหาร',
      'สถานที่',
      'จำนวนผู้เข้าร่วม',
      'บุคคลภายนอก',
      'ความเร่งด่วน',
      'สถานะ',
      'เหตุผล/หมายเหตุ',
    ]
    const lines = filteredTable.map((a) => [
      a.date,
      `${a.start}-${a.end}`,
      Math.max(0, toMin(a.end) - toMin(a.start)),
      a.title,
      `${catById(a.categoryId)?.name || ''}${a.categoryDetail ? ` (${a.categoryDetail})` : ''}`,
      userById(a.requesterId)?.name || '',
      deptById(a.deptId)?.name || '',
      userById(a.execId)?.name || '',
      `${LOCATION_LABEL[a.locationType]}${a.locationDetail ? ` (${a.locationDetail})` : ''}`,
      a.attendeeCount ?? a.external?.count ?? 1,
      a.external ? `${a.external.name} (${a.external.org})` : '',
      a.urgency === 'URGENT' ? 'ด่วน' : 'ปกติ',
      STATUS_LABEL[a.status],
      a.reason || a.proposal?.note || '',
    ])
    const csv = '\uFEFF' + [head, ...lines].map((r) => r.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `sp-execq-report_${from}_${to}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  const apptDetail = (a: Appointment) => {
    const mins = Math.max(0, toMin(a.end) - toMin(a.start))
    return formatDuration(mins)
  }

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="ศูนย์รายงานเลขานุการ"
        title="รายงานสรุปการนัดหมายผู้บริหาร"
        desc={`ช่วงวันที่ ${thaiDate(from)} – ${thaiDate(to)} · พบ ${rows.length} คำขอ`}
        actions={
          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <Segmented
              value={view}
              onChange={setView}
              options={[
                { value: 'ALL', label: 'ภาพรวมทั้งหมด' },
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

      {/* Smart Filter Bar */}
      <Card className="space-y-4 p-4 sm:p-5 print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2a2a2a]/75">
              <Icon name="calendar" className="size-3.5" />
              ช่วงเวลา:
            </span>
            <Segmented
              value={periodMode}
              onChange={(m) => selectPeriod(m)}
              options={[
                { value: 'TODAY', label: 'วันนี้' },
                { value: '7D', label: '7 วัน' },
                { value: 'MONTH', label: 'รายเดือน' },
                { value: 'YEAR', label: 'รายปี' },
                { value: 'CUSTOM', label: 'กำหนดเอง' },
              ]}
            />
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold text-[#d9376e] transition hover:bg-[#fff2e8]"
            >
              <Icon name="x" className="size-3.5" />
              ล้างตัวกรอง
            </button>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {periodMode === 'MONTH' ? (
            <>
              <Field label="เลือกเดือน">
                <Select value={selMonth} onChange={(e) => handleMonthChange(Number(e.target.value))}>
                  {THAI_FULL_MONTHS.map((name, idx) => (
                    <option key={name} value={idx}>
                      {name}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="ปี พ.ศ.">
                <Select value={selYear} onChange={(e) => handleYearChange(Number(e.target.value))}>
                  {yearOptions.map((y) => (
                    <option key={y} value={y}>
                      {y + 543}
                    </option>
                  ))}
                </Select>
              </Field>
            </>
          ) : periodMode === 'YEAR' ? (
            <div className="sm:col-span-2">
              <Field label="เลือกปี พ.ศ.">
                <Select value={selYear} onChange={(e) => handleYearChange(Number(e.target.value))}>
                  {yearOptions.map((y) => (
                    <option key={y} value={y}>
                      ปี {y + 543} ({y})
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
          ) : periodMode === 'CUSTOM' ? (
            <>
              <Field label="ตั้งแต่วันที่">
                <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
              </Field>
              <Field label="ถึงวันที่">
                <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
              </Field>
            </>
          ) : (
            <div className="sm:col-span-2">
              <Field label="ช่วงวันที่แสดงผล">
                <div className="flex h-[38px] items-center gap-2 rounded-lg border border-[#0d0d0d]/15 bg-[#eff0f3]/70 px-3 text-xs font-semibold text-[#0d0d0d]">
                  <Icon name="calendar" className="size-3.5 text-[#2a2a2a]/60" />
                  <span>{from === to ? thaiDate(from) : `${thaiDate(from)} – ${thaiDate(to)}`}</span>
                </div>
              </Field>
            </div>
          )}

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
          <Field label="ความเร่งด่วน">
            <Select value={urgencyFilter} onChange={(e) => setUrgencyFilter(e.target.value as UrgencyFilter)}>
              <option value="">ทุกระดับ</option>
              <option value="URGENT">เฉพาะเรื่องด่วน</option>
              <option value="NORMAL">ปกติ</option>
            </Select>
          </Field>
        </div>
      </Card>

      {/* Top 4 Executive KPI Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card className="relative overflow-hidden border-2 border-[#0d0d0d] bg-[#ff8e3c] p-4 text-[#0d0d0d] shadow-[3px_3px_0_#0d0d0d]">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0d0d0d]/80">
              <Icon name="inbox" className="size-3.5" />
              คำขอทั้งหมด
            </span>
            {urgentCount > 0 && (
              <button
                type="button"
                onClick={() => setUrgencyFilter((u) => (u === 'URGENT' ? '' : 'URGENT'))}
                className="rounded-full bg-[#0d0d0d] px-2 py-0.5 text-[10px] font-bold text-white transition hover:opacity-85"
                title="คลิกเพื่อกรองเฉพาะเรื่องด่วน"
              >
                ด่วน {urgentCount}
              </button>
            )}
          </div>
          <div className="mt-1.5 text-3xl font-extrabold tabular-nums">{rows.length}</div>
          <div className="mt-1 text-xs text-[#0d0d0d]/75">
            {externalCount > 0 ? `มีบุคคลภายนอก ${externalCount} รายการ` : 'รายการในช่วงเวลาที่เลือก'}
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-[#2a2a2a]/70">
            <span className="inline-flex items-center gap-1.5">
              <Icon name="check" className="size-3.5 text-emerald-600" />
              อนุมัติแล้ว
            </span>
            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700">{approvalRate}%</span>
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-emerald-600 tabular-nums">{approvedRows.length}</span>
            <span className="text-xs text-[#2a2a2a]/60">จาก {rows.length} คำขอ</span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#eff0f3]">
            <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${approvalRate}%` }} />
          </div>
        </Card>

        <Card className="p-4">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2a2a2a]/70">
            <Icon name="clock" className="size-3.5 text-[#d9376e]" />
            เวลาประชุมรวม (อนุมัติ)
          </div>
          <div className="mt-1.5 flex items-baseline gap-1.5">
            <span className="text-3xl font-extrabold text-[#d9376e] tabular-nums">{totalHours}</span>
            <span className="text-xs font-semibold text-[#2a2a2a]/70">ชม.</span>
          </div>
          <div className="mt-1 text-xs text-[#2a2a2a]/65">
            เฉลี่ย {approvedRows.length ? Math.round(totalMinutes / approvedRows.length) : 0} นาที/นัด · {totalAttendees} คน
          </div>
        </Card>

        <button
          type="button"
          onClick={() => setStatusFilter((prev) => (prev === 'PENDING' ? '' : 'PENDING'))}
          className="text-left"
          title="คลิกเพื่อกรองคำขอที่รออนุมัติ"
        >
          <Card className="h-full p-4 transition hover:bg-[#fff2e8]/60">
            <div className="flex items-center justify-between text-xs font-semibold text-[#2a2a2a]/70">
              <span className="inline-flex items-center gap-1.5">
                <Icon name="alert" className="size-3.5 text-amber-600" />
                รอดำเนินการ
              </span>
              {pendingRows.length > 0 && <span className="text-[10px] font-bold text-amber-700">คลิกกรอง →</span>}
            </div>
            <div className="mt-1.5 text-3xl font-extrabold text-amber-600 tabular-nums">{pendingRows.length}</div>
            <div className="mt-1 text-xs text-[#2a2a2a]/65">
              รออนุมัติ {rows.filter((a) => a.status === 'PENDING').length} · เสนอใหม่ {rows.filter((a) => a.status === 'RESCHEDULE').length}
            </div>
          </Card>
        </button>
      </div>

      {view !== 'TABLE' && (
        <>
          {/* Row 1: Trend Chart + Status Breakdown */}
          <div className="grid gap-4 lg:grid-cols-12">
            <Card className="p-5 lg:col-span-7">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-[#0d0d0d]">แนวโน้มปริมาณคำขอเข้าพบ</h3>
                  <p className="text-xs text-[#2a2a2a]/60">แสดงจำนวนคำขอทั้งหมดเทียบกับรายการที่อนุมัติแล้ว</p>
                </div>
                <div className="flex items-center gap-3 text-[11px] font-semibold">
                  <span className="inline-flex items-center gap-1.5 text-[#2a2a2a]">
                    <span className="size-2.5 rounded-sm bg-emerald-500" /> อนุมัติแล้ว
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-[#2a2a2a]">
                    <span className="size-2.5 rounded-sm bg-[#ff8e3c]/60" /> สถานะอื่น
                  </span>
                </div>
              </div>

              {trendBuckets.length === 0 ? (
                <Empty text="ไม่มีข้อมูลแนวโน้มในช่วงวันที่เลือก" />
              ) : (
                <div className="flex h-44 items-end gap-2 border-b border-[#0d0d0d]/15 pt-4 pb-2">
                  {trendBuckets.map((b) => {
                    const totalPct = Math.max(8, Math.round((b.total / maxTrend) * 100))
                    const appPct = b.total > 0 ? Math.round((b.approved / b.total) * 100) : 0
                    return (
                      <div key={b.key} className="group flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5" title={`${b.label}: ทั้งหมด ${b.total} (อนุมัติ ${b.approved})`}>
                        <span className="text-[11px] font-bold text-[#0d0d0d] tabular-nums">{b.total}</span>
                        <div className="flex w-full max-w-[36px] flex-col justify-end overflow-hidden rounded-t-md bg-[#ff8e3c]/45 transition-all group-hover:opacity-90" style={{ height: `${totalPct}%` }}>
                          <div className="w-full bg-emerald-500 transition-all" style={{ height: `${appPct}%` }} />
                        </div>
                        <span className="w-full truncate text-center text-[10px] font-medium text-[#2a2a2a]/70">{b.label}</span>
                      </div>
                    )
                  })}
                </div>
              )}
            </Card>

            <Card className="p-5 lg:col-span-5">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#0d0d0d]">สัดส่วนสถานะ & อัตราอนุมัติ</h3>
                <span className="text-[11px] text-[#2a2a2a]/60">คลิกเพื่อกรองตาราง</span>
              </div>

              <div className="flex flex-col items-center gap-4 sm:flex-row">
                <div className="shrink-0">
                  <SpatialDial value={approvalRate} label="อนุมัติแล้ว" sublabel={`${approvedRows.length}/${rows.length} คำขอ`} size={140} />
                </div>
                <div className="w-full flex-1 space-y-2">
                  {byStatus.map(({ s, n, pct }) => {
                    const active = statusFilter === s
                    return (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setStatusFilter((prev) => (prev === s ? '' : s))}
                        className={`flex w-full items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-xs transition ${
                          active
                            ? 'border-[#0d0d0d] bg-[#fff2e8] font-bold shadow-[2px_2px_0_#0d0d0d]'
                            : 'border-[#0d0d0d]/10 bg-[#fffffe] hover:bg-[#eff0f3]'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <span className="size-2.5 rounded-full" style={{ background: STATUS_COLORS[s] }} />
                          <span className="text-[#0d0d0d]">{STATUS_LABEL[s]}</span>
                        </span>
                        <span className="tabular-nums">
                          <b className="text-[#0d0d0d]">{n}</b> <span className="text-[#2a2a2a]/60">({pct}%)</span>
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>
            </Card>
          </div>

          {/* Row 2: 3-Column Bento Insights */}
          <div className="grid gap-4 lg:grid-cols-3">
            {/* Department Breakdown (clickable) */}
            <Card className="p-5">
              <div className="mb-3.5 flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#0d0d0d]">สถิติแยกตามฝ่ายงาน</h3>
                <span className="text-[11px] text-[#2a2a2a]/60">คลิกกรองฝ่าย</span>
              </div>
              {byDept.length === 0 ? (
                <Empty text="ไม่มีข้อมูลในช่วงที่เลือก" />
              ) : (
                <ul className="space-y-2.5">
                  {byDept.map(({ d, n, app, pct }) => {
                    const active = deptId === d.id
                    return (
                      <li key={d.id}>
                        <button
                          type="button"
                          onClick={() => setDeptId((prev) => (prev === d.id ? '' : d.id))}
                          className={`w-full space-y-1.5 rounded-lg p-1.5 text-left text-xs transition ${
                            active ? 'bg-[#fff2e8] ring-1 ring-[#0d0d0d]/30' : 'hover:bg-[#eff0f3]/70'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="flex min-w-0 items-center gap-2 font-semibold text-[#0d0d0d]">
                              <DeptDot color={d.color} className="size-2.5 shrink-0" />
                              <span className="truncate">{d.name}</span>
                            </span>
                            <span className="shrink-0 tabular-nums">
                              <b className="text-[#0d0d0d]">{n}</b>{' '}
                              <span className="text-[#2a2a2a]/60">({pct}% · อนุมัติ {app})</span>
                            </span>
                          </div>
                          <div className="h-2 overflow-hidden rounded-full bg-[#eff0f3]">
                            <div className="h-full rounded-full transition-all" style={{ width: `${(n / maxDept) * 100}%`, background: d.color }} />
                          </div>
                        </button>
                      </li>
                    )
                  })}
                </ul>
              )}
            </Card>

            {/* Executive Workload */}
            <Card className="p-5">
              <div className="mb-3.5 flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#0d0d0d]">ปริมาณงานผู้บริหาร</h3>
                <span className="text-[11px] text-[#2a2a2a]/60">คลิกกรองผู้บริหาร</span>
              </div>
              {byExec.length === 0 ? (
                <Empty text="ไม่มีข้อมูลผู้บริหาร" />
              ) : (
                <div className="space-y-3">
                  {byExec.map(({ e, n, app, hours, rate }) => {
                    const active = execId === e.id
                    return (
                      <button
                        key={e.id}
                        type="button"
                        onClick={() => setExecId((prev) => (prev === e.id ? '' : e.id))}
                        className={`w-full rounded-xl border p-3 text-left transition ${
                          active
                            ? 'border-[#0d0d0d] bg-[#fff2e8]'
                            : 'border-[#0d0d0d]/10 bg-[#eff0f3]/40 hover:bg-[#eff0f3]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="truncate text-xs font-bold text-[#0d0d0d]">{e.name}</div>
                            <div className="truncate text-[11px] text-[#2a2a2a]/70">{e.title}</div>
                          </div>
                          <span className="shrink-0 rounded-full bg-[#fffffe] px-2 py-0.5 text-[11px] font-bold text-[#0d0d0d] ring-1 ring-[#0d0d0d]/15 tabular-nums">
                            {n} คำขอ
                          </span>
                        </div>
                        <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[#fffffe]">
                          <div className="h-full rounded-full bg-emerald-500" style={{ width: `${rate}%` }} />
                        </div>
                        <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#2a2a2a]/70 tabular-nums">
                          <span>อนุมัติแล้ว {app} ครั้ง ({rate}%)</span>
                          <span className="font-semibold text-[#0d0d0d]">{hours} ชม.</span>
                        </div>
                      </button>
                    )
                  })}
                </div>
              )}
            </Card>

            {/* Location, Peak Slots & Categories */}
            <Card className="space-y-4 p-5">
              <div>
                <h3 className="mb-2.5 text-sm font-bold text-[#0d0d0d]">สถานที่ / ช่องทางนัดหมาย</h3>
                <ul className="space-y-2">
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

              <div className="border-t border-[#0d0d0d]/10 pt-3.5">
                <h3 className="mb-2 text-sm font-bold text-[#0d0d0d]">ช่วงเวลายอดนิยม</h3>
                <div className="grid grid-cols-3 gap-2">
                  {slots.map((s) => (
                    <div key={s.l} className="rounded-lg bg-[#eff0f3]/70 p-2 text-center">
                      <div className="text-base font-extrabold text-[#0d0d0d] tabular-nums">{s.n}</div>
                      <div className="mt-0.5 text-[10px] leading-tight text-[#2a2a2a]/70">{s.l.split(' ')[0]}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="border-t border-[#0d0d0d]/10 pt-3.5">
                <h3 className="mb-2 text-sm font-bold text-[#0d0d0d]">หมวดหมู่เรื่อง</h3>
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
          </div>
        </>
      )}

      {view !== 'ANALYTICS' && (
        <Card className="overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#0d0d0d]/15 bg-[#eff0f3]/60 px-5 py-3">
            <div className="flex flex-wrap items-center gap-2">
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
              {deptId && (
                <button
                  type="button"
                  onClick={() => setDeptId('')}
                  className="rounded-full bg-[#fff2e8] px-2.5 py-0.5 text-xs font-semibold text-[#0d0d0d] ring-1 ring-[#0d0d0d]/20"
                >
                  ฝ่าย: {deptById(deptId)?.name} ✕
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 print:hidden">
              <Select value={sortOrder} onChange={(e) => setSortOrder(e.target.value as SortOrder)} className="w-36">
                <option value="DATE_DESC">วันนัดล่าสุด</option>
                <option value="DATE_ASC">วันนัดเก่าสุด</option>
                <option value="URGENT_FIRST">เรื่องด่วนก่อน</option>
              </Select>
              <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as '' | Status)} className="w-36">
                <option value="">ทุกสถานะ</option>
                {STATUS_ORDER.map((s) => (
                  <option key={s} value={s}>
                    {STATUS_LABEL[s]}
                  </option>
                ))}
              </Select>
              <div className="relative">
                <Icon name="search" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-[#2a2a2a]/50" />
                <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ค้นหาหัวข้อ / ผู้จอง / ฝ่าย" className="w-56 pl-9" />
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[880px] text-sm">
              <thead className="bg-[#eff0f3] text-left text-xs text-[#2a2a2a]/70">
                <tr>
                  <th className="px-5 py-2.5 font-semibold">วันเวลา</th>
                  <th className="px-3 py-2.5 font-semibold">หัวข้อ / หมวดหมู่</th>
                  <th className="px-3 py-2.5 font-semibold">ผู้จอง & ฝ่ายงาน</th>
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
                        <div className="font-semibold text-[#0d0d0d]">{thaiDate(a.date)}</div>
                        <div className="text-xs text-[#2a2a2a]/65 tabular-nums">
                          {a.start}–{a.end} น. · {apptDetail(a)}
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex flex-wrap items-center gap-1.5 font-semibold text-[#0d0d0d]">
                          <span>{a.title}</span>
                          {a.urgency === 'URGENT' && <UrgentBadge />}
                          {a.external && (
                            <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-semibold text-sky-700 ring-1 ring-sky-200">
                              ภายนอก: {a.external.org}
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-[#2a2a2a]/65">
                          {catById(a.categoryId)?.name}
                          {a.categoryDetail ? ` — ${a.categoryDetail}` : ''}
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <div className="text-xs font-semibold text-[#0d0d0d]">{userById(a.requesterId)?.name || '—'}</div>
                        <div className="mt-0.5 flex items-center gap-1.5 text-xs text-[#2a2a2a]/70">
                          <DeptDot color={deptById(a.deptId)?.color} className="size-2 shrink-0" />
                          <span className="truncate max-w-[180px]">{deptById(a.deptId)?.name}</span>
                        </div>
                      </td>
                      <td className="px-3 py-3 text-xs text-[#2a2a2a]">
                        <div>{LOCATION_LABEL[a.locationType]}</div>
                        {a.locationDetail && <div className="max-w-[160px] truncate text-[#2a2a2a]/65">{a.locationDetail}</div>}
                      </td>
                      <td className="px-3 py-3 text-xs font-medium text-[#0d0d0d] tabular-nums">
                        {a.attendeeCount ?? a.external?.count ?? 1} คน
                      </td>
                      <td className="px-3 py-3 text-xs text-[#2a2a2a]">{userById(a.execId)?.title || userById(a.execId)?.name}</td>
                      <td className="px-5 py-3">
                        <StatusBadge status={a.status} />
                        {a.reason && <div className="mt-1 max-w-[140px] truncate text-[11px] text-[#2a2a2a]/60" title={a.reason}>{a.reason}</div>}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {filteredTable.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#0d0d0d]/10 bg-[#eff0f3]/40 px-5 py-2.5 text-xs text-[#2a2a2a]/70">
              <span>แสดง {filteredTable.length} รายการ (คลิกที่แถวเพื่อดูรายละเอียดเต็ม)</span>
              <span>เวลารวมที่อนุมัติในตาราง: <b className="text-[#0d0d0d]">{formatDuration(tableApprovedMins)}</b></span>
            </div>
          )}
        </Card>
      )}

      <AppointmentDetail appt={appointments.find((a) => a.id === openId) || null} onClose={() => setOpenId(null)} />
    </div>
  )
}
