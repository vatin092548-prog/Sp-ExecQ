import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import { addDays, fromKey, pad, resolveWorkHours, routineAppliesToDate, startOfWeek, toKey, toMin, todayKey, type Appointment, type Routine, type User, type WorkHoursRange } from '../data'
import { useStore } from '../store'
import { Icon, Segmented } from './ui'

export type View = 'agenda' | 'day' | 'week' | 'month'
type Tone = 'solid' | 'pending' | 'busy' | 'block' | 'routine'

export interface CalEvent {
  id: string
  date: string
  start: string
  end: string
  label: string
  sub?: string
  color: string
  tone: Tone
  apptId?: string
  confidential?: boolean
}

const H_START = 7
const H_END = 19
const HOUR_PX = 68

/** Resolves what a given viewer may see for one executive. Staff never see other departments' topics. */
export function useCalendarEvents(execId: string, viewer: User) {
  const { appointments, routines, deptById } = useStore()
  return useMemo(() => {
    const full = viewer.role === 'SECRETARY' || viewer.role === 'EXECUTIVE' || viewer.role === 'ADMIN'
    const list: CalEvent[] = []
    appointments
      .filter((a) => a.execId === execId && (a.status === 'APPROVED' || a.status === 'PENDING'))
      .forEach((a: Appointment) => {
        const dept = deptById(a.deptId)
        const pending = a.status === 'PENDING'
        const base = { id: a.id, date: a.date, start: a.start, end: a.end, apptId: a.id, confidential: a.confidential }
        if (a.kind === 'BLOCK') {
          list.push({ ...base, label: full ? a.title || 'ไม่ว่าง' : 'ไม่ว่าง', sub: full ? a.detail : 'ภารกิจผู้บริหาร', color: '#64748b', tone: 'block' })
        } else if (full) {
          list.push({ ...base, label: a.title, sub: a.kind === 'MISSION' ? 'ภารกิจ' : dept?.name, color: a.kind === 'MISSION' ? '#334155' : dept?.color || '#0f766e', tone: pending ? 'pending' : 'solid' })
        } else if (a.deptId === viewer.deptId && !a.confidential) {
          list.push({ ...base, label: a.title, sub: `ฝ่ายของคุณ${pending ? ' · รออนุมัติ' : ''}`, color: dept?.color || '#0f766e', tone: pending ? 'pending' : 'solid', apptId: a.requesterId === viewer.id ? a.id : undefined })
        } else {
          list.push({
            ...base,
            apptId: undefined,
            label: 'ไม่ว่าง',
            sub: a.confidential ? undefined : a.kind === 'MISSION' ? 'ภารกิจผู้บริหาร' : dept?.name,
            color: '#94a3b8',
            tone: 'busy',
          })
        }
      })
    return list
  }, [appointments, execId, viewer, deptById, routines])
}

function expandRoutines(execId: string, dates: string[], routines: Routine[]): CalEvent[] {
  const out: CalEvent[] = []
  dates.forEach((k) => {
    routines
      .filter((r) => r.execId === execId && routineAppliesToDate(r, k))
      .forEach((r) => out.push({ id: `${r.id}-${k}`, date: k, start: r.start, end: r.end, label: r.title, sub: 'ประชุมประจำ', color: '#0f766e', tone: 'routine' }))
  })
  return out
}

function layout(events: CalEvent[]) {
  const sorted = [...events].sort((a, b) => toMin(a.start) - toMin(b.start))
  const res: { e: CalEvent; lane: number; lanes: number }[] = []
  let cluster: { e: CalEvent; lane: number; lanes: number }[] = []
  let clusterEnd = -1
  const flush = () => {
    const n = Math.max(1, ...cluster.map((c) => c.lane + 1))
    cluster.forEach((c) => (c.lanes = n))
    res.push(...cluster)
    cluster = []
  }
  sorted.forEach((e) => {
    if (toMin(e.start) >= clusterEnd && cluster.length) flush()
    const used = cluster.filter((c) => toMin(c.e.end) > toMin(e.start)).map((c) => c.lane)
    let lane = 0
    while (used.includes(lane)) lane++
    cluster.push({ e, lane, lanes: 1 })
    clusterEnd = Math.max(clusterEnd, toMin(e.end))
  })
  if (cluster.length) flush()
  return res
}

function hexToRgba(hex: string, alpha: number) {
  const match = hex.match(/^#?([\da-f]{6})$/i)
  if (!match) return `rgba(15, 118, 110, ${alpha})`
  const r = Number.parseInt(match[1].slice(0, 2), 16)
  const g = Number.parseInt(match[1].slice(2, 4), 16)
  const b = Number.parseInt(match[1].slice(4, 6), 16)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

/** Soft-Tint Modern styling: pastel tint + 4px accent bar + high-contrast ink. */
function eventStyle(e: CalEvent): CSSProperties {
  if (e.tone === 'busy' || e.tone === 'block') {
    return {
      background: 'repeating-linear-gradient(-45deg, #f1f5f9, #f1f5f9 6px, #e8edf3 6px, #e8edf3 12px)',
      borderColor: 'rgba(15, 23, 42, 0.14)',
      borderLeftColor: e.tone === 'block' ? '#475569' : '#94a3b8',
      color: '#334155',
    }
  }
  if (e.tone === 'pending') {
    return {
      background: `repeating-linear-gradient(-45deg, ${hexToRgba(e.color, 0.11)}, ${hexToRgba(e.color, 0.11)} 6px, ${hexToRgba(e.color, 0.05)} 6px, ${hexToRgba(e.color, 0.05)} 12px)`,
      borderColor: hexToRgba(e.color, 0.55),
      borderLeftColor: e.color,
      borderStyle: 'dashed',
      borderLeftStyle: 'solid',
      color: '#0d0d0d',
    }
  }
  return {
    background: hexToRgba(e.color, e.tone === 'routine' ? 0.11 : 0.14),
    borderColor: hexToRgba(e.color, 0.25),
    borderLeftColor: e.color,
    color: '#0d0d0d',
  }
}

function getFreeSlots(dayEvents: CalEvent[], wh: WorkHoursRange) {
  const startH = Math.ceil(toMin(wh.start) / 60)
  const endH = Math.floor(toMin(wh.end) / 60)
  const lunchS = wh.lunchStart && wh.lunchEnd ? toMin(wh.lunchStart) : null
  const lunchE = wh.lunchStart && wh.lunchEnd ? toMin(wh.lunchEnd) : null
  const slots: string[] = []
  for (let h = startH; h < endH; h++) {
    const sMin = h * 60
    const eMin = (h + 1) * 60
    const inLunch = lunchS !== null && lunchE !== null && lunchS < eMin && lunchE > sMin
    const busy = inLunch || dayEvents.some((ev) => toMin(ev.start) < eMin && toMin(ev.end) > sMin)
    if (!busy) slots.push(`${pad(h)}:00`)
  }
  return slots
}

const TONE_BADGE: Record<Tone, { label: string; cls: string }> = {
  solid: { label: 'อนุมัติแล้ว', cls: 'bg-emerald-100 text-emerald-800' },
  pending: { label: 'รออนุมัติ', cls: 'bg-amber-100 text-amber-800' },
  routine: { label: 'ประชุมประจำ', cls: 'bg-teal-100 text-teal-800' },
  block: { label: 'บล็อกเวลา', cls: 'bg-slate-200 text-slate-700' },
  busy: { label: 'ไม่ว่าง', cls: 'bg-slate-200 text-slate-700' },
}

export default function Calendar({
  execId,
  viewer,
  onEvent,
  onSlot,
  initialView = 'week',
}: {
  execId: string
  viewer: User
  onEvent?: (apptId: string) => void
  onSlot?: (date: string, start: string) => void
  initialView?: View
}) {
  const { routines, workHours } = useStore()
  const [view, setView] = useState<View>(initialView)
  const [cursor, setCursor] = useState(new Date())
  const [showWeekend, setShowWeekend] = useState(false)
  const [showMiniPicker, setShowMiniPicker] = useState(false)
  const [hovered, setHovered] = useState<CalEvent | null>(null)
  const [nowMin, setNowMin] = useState(() => {
    const d = new Date()
    return d.getHours() * 60 + d.getMinutes()
  })

  useEffect(() => {
    const t = setInterval(() => {
      const d = new Date()
      setNowMin(d.getHours() * 60 + d.getMinutes())
    }, 60_000)
    return () => clearInterval(t)
  }, [])

  const events = useCalendarEvents(execId, viewer)
  const execWh = workHours[execId]
  const activeKey = toKey(cursor)
  const activeWh = resolveWorkHours(execWh, activeKey)

  const days = useMemo(() => {
    if (view === 'day') return [toKey(cursor)]
    if (view === 'agenda') return Array.from({ length: 7 }, (_, i) => toKey(addDays(cursor, i)))
    if (view === 'week') {
      const count = showWeekend ? 7 : 5
      return Array.from({ length: count }, (_, i) => toKey(addDays(startOfWeek(cursor), i)))
    }
    const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1)
    const s = startOfWeek(first)
    return Array.from({ length: 42 }, (_, i) => toKey(addDays(s, i)))
  }, [view, cursor, showWeekend])

  const all = useMemo(() => [...events, ...expandRoutines(execId, days, routines)], [events, execId, days, routines])

  const move = (dir: number) => {
    const c = new Date(cursor)
    if (view === 'day') c.setDate(c.getDate() + dir)
    else if (view === 'week' || view === 'agenda') c.setDate(c.getDate() + dir * 7)
    else c.setMonth(c.getMonth() + dir)
    setCursor(c)
  }

  const title =
    view === 'month'
      ? cursor.toLocaleDateString('th-TH', { month: 'long', year: 'numeric' })
      : view === 'day'
        ? cursor.toLocaleDateString('th-TH', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
        : `${fromKey(days[0]).toLocaleDateString('th-TH', { day: 'numeric', month: 'short' })} – ${fromKey(days[days.length - 1]).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric' })}`

  const click = (e: CalEvent) => {
    if (e.apptId && onEvent) onEvent(e.apptId)
  }

  // Free slots for the active cursor day (or next weekday if weekend) for Slot-First quick booking
  const activeIsWeekend = [0, 6].includes(cursor.getDay())
  const activeDayEvents = useMemo(() => all.filter((e) => e.date === activeKey), [all, activeKey])
  const quickFreeSlots = useMemo(
    () => (activeIsWeekend ? [] : getFreeSlots(activeDayEvents, activeWh)),
    [activeIsWeekend, activeDayEvents, activeWh],
  )

  const nowTop = ((nowMin - H_START * 60) / 60) * HOUR_PX
  const showNowLine = nowMin >= H_START * 60 && nowMin <= H_END * 60
  const nowLabel = `${pad(Math.floor(nowMin / 60))}:${pad(nowMin % 60)}`

  // Mini month grid for quick date jump popover
  const miniDays = useMemo(() => {
    const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1)
    const s = startOfWeek(first)
    return Array.from({ length: 42 }, (_, i) => toKey(addDays(s, i)))
  }, [cursor])

  return (
    <div className="relative overflow-hidden rounded-2xl border border-[#0d0d0d]/20 bg-[#fffffe] text-[#0d0d0d] shadow-sm">
      {/* Calendar Header Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#0d0d0d]/12 bg-[#fffffe] px-4 py-3">
        <div className="relative flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setCursor(new Date())}
            className="rounded-xl bg-[#fffffe] px-3 py-1.5 text-xs font-semibold text-[#0d0d0d] ring-1 ring-[#0d0d0d]/20 transition hover:bg-[#eff0f3]"
          >
            วันนี้
          </button>
          <div className="flex items-center rounded-xl bg-[#f7f7f9] p-0.5 ring-1 ring-[#0d0d0d]/10">
            <button type="button" onClick={() => move(-1)} className="rounded-lg p-1.5 text-[#2a2a2a] transition hover:bg-[#fffffe]" aria-label="ก่อนหน้า">
              <Icon name="left" className="size-4" />
            </button>
            <button type="button" onClick={() => move(1)} className="rounded-lg p-1.5 text-[#2a2a2a] transition hover:bg-[#fffffe]" aria-label="ถัดไป">
              <Icon name="right" className="size-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowMiniPicker((v) => !v)}
            className="ml-1 inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[15px] font-bold text-[#0d0d0d] transition hover:bg-[#eff0f3]"
            title="คลิกเพื่อเลือกวันที่อย่างรวดเร็ว"
          >
            <span>{title}</span>
            <Icon name="calendar" className="size-3.5 text-[#d9376e]" />
          </button>

          {/* Mini Calendar Jump Popover */}
          {showMiniPicker && (
            <div className="absolute top-full left-0 z-30 mt-2 w-72 rounded-2xl border border-[#0d0d0d]/20 bg-[#fffffe] p-3.5 shadow-xl">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-bold text-[#0d0d0d]">
                  {cursor.toLocaleDateString('th-TH', { month: 'long', year: 'numeric' })}
                </span>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      const c = new Date(cursor)
                      c.setMonth(c.getMonth() - 1)
                      setCursor(c)
                    }}
                    className="rounded-lg p-1 hover:bg-[#eff0f3]"
                  >
                    <Icon name="left" className="size-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const c = new Date(cursor)
                      c.setMonth(c.getMonth() + 1)
                      setCursor(c)
                    }}
                    className="rounded-lg p-1 hover:bg-[#eff0f3]"
                  >
                    <Icon name="right" className="size-3.5" />
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-7 gap-0.5 text-center text-[10px] font-semibold text-[#2a2a2a]/55">
                {['จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส', 'อา'].map((d) => (
                  <div key={d} className="py-1">{d}</div>
                ))}
                {miniDays.map((k) => {
                  const d = fromKey(k)
                  const inMonth = d.getMonth() === cursor.getMonth()
                  const isSel = k === activeKey
                  const isToday = k === todayKey()
                  return (
                    <button
                      key={k}
                      type="button"
                      onClick={() => {
                        setCursor(d)
                        setShowMiniPicker(false)
                      }}
                      className={`flex size-8 items-center justify-center rounded-lg text-xs transition ${
                        isSel
                          ? 'bg-[#0d0d0d] font-bold text-[#fffffe]'
                          : isToday
                            ? 'bg-[#ff8e3c]/25 font-bold text-[#0d0d0d] ring-1 ring-[#ff8e3c]'
                            : inMonth
                              ? 'text-[#0d0d0d] hover:bg-[#eff0f3]'
                              : 'text-[#2a2a2a]/35 hover:bg-[#eff0f3]/60'
                      }`}
                    >
                      {d.getDate()}
                    </button>
                  )
                })}
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {view === 'week' && (
            <button
              type="button"
              onClick={() => setShowWeekend((v) => !v)}
              className={`rounded-xl px-2.5 py-1.5 text-xs font-medium ring-1 transition ${
                showWeekend ? 'bg-[#ff8e3c] font-semibold text-[#0d0d0d] ring-[#0d0d0d]' : 'bg-[#fffffe] text-[#2a2a2a] ring-[#0d0d0d]/20 hover:bg-[#eff0f3]'
              }`}
            >
              {showWeekend ? '7 วัน (รวม ส.–อา.)' : '5 วัน (จ.–ศ.)'}
            </button>
          )}
          <Segmented
            value={view}
            onChange={setView}
            options={[
              { value: 'agenda', label: 'รายการ' },
              { value: 'day', label: 'วัน' },
              { value: 'week', label: 'สัปดาห์' },
              { value: 'month', label: 'เดือน' },
            ]}
          />
        </div>
      </div>

      {/* Slot-First Quick Bar (Shown on Day/Week when booking is enabled) */}
      {(view === 'day' || view === 'week') && onSlot && (
        <div className="flex flex-wrap items-center gap-2 border-b border-[#0d0d0d]/10 bg-[#f7f7f9]/85 px-4 py-2 text-xs">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#2a2a2a]">
            <span className="size-2 rounded-full bg-emerald-500" />
            เวลาว่าง {cursor.toLocaleDateString('th-TH', { weekday: 'short', day: 'numeric', month: 'short' })}:
          </span>
          {activeIsWeekend ? (
            <span className="text-[#2a2a2a]/55">วันหยุดสุดสัปดาห์ (ไม่เปิดรับนัดหมาย)</span>
          ) : quickFreeSlots.length === 0 ? (
            <span className="text-[#d9376e] font-medium">เต็มตลอดวัน — ลองเลือกวันอื่น</span>
          ) : (
            <div className="flex flex-wrap items-center gap-1.5">
              {quickFreeSlots.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => onSlot(activeKey, s)}
                  className="rounded-lg border border-emerald-600/25 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800 tabular-nums transition hover:border-emerald-700 hover:bg-emerald-600 hover:text-white"
                >
                  + {s}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* View 1: Agenda List + Free Slots */}
      {view === 'agenda' ? (
        <div className="divide-y divide-[#0d0d0d]/10">
          {days.map((k) => {
            const d = fromKey(k)
            const weekend = [0, 6].includes(d.getDay())
            const dayEvs = all.filter((e) => e.date === k).sort((a, b) => toMin(a.start) - toMin(b.start))
            const dayWh = resolveWorkHours(execWh, k)
            const freeSlots = weekend ? [] : getFreeSlots(dayEvs, dayWh)
            const isToday = k === todayKey()
            return (
              <div key={k} className={`grid gap-4 p-4 sm:grid-cols-[200px_1fr] ${weekend ? 'bg-[#f7f7f9]/80' : ''}`}>
                <div>
                  <div className="flex items-center gap-2">
                    <span className={`text-sm font-bold ${isToday ? 'text-[#d9376e]' : 'text-[#0d0d0d]'}`}>
                      {d.toLocaleDateString('th-TH', { weekday: 'long' })}
                    </span>
                    {isToday && <span className="rounded-full bg-[#ff8e3c] px-2 py-0.5 text-[10px] font-bold text-[#0d0d0d] ring-1 ring-[#0d0d0d]">วันนี้</span>}
                  </div>
                  <div className="text-xs text-[#2a2a2a]/60">{d.toLocaleDateString('th-TH', { day: 'numeric', month: 'long', year: 'numeric' })}</div>

                  {!weekend && onSlot && freeSlots.length > 0 && (
                    <div className="mt-2.5">
                      <div className="mb-1 text-[10px] font-semibold tracking-wider text-emerald-700 uppercase">เวลาว่าง (คลิกจอง)</div>
                      <div className="flex flex-wrap gap-1">
                        {freeSlots.map((s) => (
                          <button
                            key={s}
                            type="button"
                            onClick={() => onSlot(k, s)}
                            className="rounded-md border border-emerald-600/25 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800 tabular-nums transition hover:bg-emerald-600 hover:text-white"
                          >
                            + {s}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div>
                  {dayEvs.length === 0 ? (
                    <div className="flex h-full min-h-[52px] items-center rounded-xl border border-dashed border-[#0d0d0d]/15 px-4 text-xs text-[#2a2a2a]/50">
                      {weekend ? 'วันหยุดสุดสัปดาห์' : 'ไม่มีนัดหมาย — ว่างตลอดวัน'}
                    </div>
                  ) : (
                    <ul className="space-y-2">
                      {dayEvs.map((e) => (
                        <li key={e.id}>
                          <button
                            type="button"
                            onClick={() => click(e)}
                            className={`flex w-full items-center gap-3 rounded-xl border border-l-4 px-3.5 py-2.5 text-left text-sm transition ${
                              e.apptId && onEvent ? 'cursor-pointer hover:shadow-xs' : 'cursor-default'
                            }`}
                            style={eventStyle(e)}
                          >
                            <span className="w-24 shrink-0 text-xs font-bold tabular-nums">
                              {e.start}–{e.end}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="flex items-center gap-1.5 font-semibold">
                                {e.confidential && <Icon name="lock" className="size-3.5 shrink-0" />}
                                <span className="truncate">{e.label}</span>
                              </span>
                              {e.sub && <span className="block truncate text-xs opacity-75">{e.sub}</span>}
                            </span>
                            <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${TONE_BADGE[e.tone].cls}`}>
                              {TONE_BADGE[e.tone].label}
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      ) : view === 'month' ? (
        /* View 2: Clean Executive Month Grid */
        <div className="grid grid-cols-7">
          {['จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.', 'อา.'].map((d) => (
            <div key={d} className="border-b border-[#0d0d0d]/12 bg-[#f7f7f9] py-2 text-center text-xs font-semibold text-[#2a2a2a]/70">
              {d}
            </div>
          ))}
          {days.map((k) => {
            const inMonth = fromKey(k).getMonth() === cursor.getMonth()
            const evs = all.filter((e) => e.date === k).sort((a, b) => toMin(a.start) - toMin(b.start))
            const isToday = k === todayKey()
            return (
              <div
                key={k}
                onClick={() => {
                  setCursor(fromKey(k))
                  setView('day')
                }}
                className={`min-h-[112px] cursor-pointer border-r border-b border-[#0d0d0d]/10 p-1.5 transition hover:bg-[#fff2e8]/45 ${
                  inMonth ? 'bg-[#fffffe]' : 'bg-[#f7f7f9]/80 text-[#2a2a2a]/40'
                }`}
              >
                <div className="mb-1 flex items-center justify-between px-0.5">
                  <span
                    className={`inline-flex size-6 items-center justify-center rounded-full text-xs font-bold ${
                      isToday ? 'bg-[#ff8e3c] text-[#0d0d0d] ring-1 ring-[#0d0d0d]' : ''
                    }`}
                  >
                    {fromKey(k).getDate()}
                  </span>
                  {evs.length > 0 && (
                    <span className="rounded-full bg-[#eff0f3] px-1.5 py-0.5 text-[10px] font-semibold text-[#2a2a2a]/70 tabular-nums">
                      {evs.length}
                    </span>
                  )}
                </div>
                <div className="space-y-1">
                  {evs.slice(0, 3).map((e) => (
                    <button
                      key={e.id}
                      type="button"
                      onClick={(ev) => {
                        if (e.apptId && onEvent) {
                          ev.stopPropagation()
                          click(e)
                        }
                      }}
                      onMouseEnter={() => setHovered(e)}
                      onMouseLeave={() => setHovered(null)}
                      className="flex w-full items-center gap-1.5 truncate rounded-md border border-l-2 px-1.5 py-0.5 text-left text-[11px] transition hover:brightness-[0.97]"
                      style={eventStyle(e)}
                    >
                      <span className="size-1.5 shrink-0 rounded-full" style={{ background: e.color }} />
                      <span className="shrink-0 font-bold tabular-nums">{e.start}</span>
                      <span className="truncate font-medium">{e.label}</span>
                    </button>
                  ))}
                  {evs.length > 3 && <div className="px-1 text-[11px] font-semibold text-[#d9376e]">+{evs.length - 3} รายการ</div>}
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        /* View 3 & 4: Day / Week Time-Grid */
        <div className="overflow-x-auto">
          <div style={{ minWidth: view === 'week' ? (showWeekend ? 840 : 680) : 0 }}>
            {/* Column Headers with Queue Count Badge */}
            <div className="sticky top-0 z-10 flex border-b border-[#0d0d0d]/15 bg-[#fffffe]">
              <div className="w-16 shrink-0" />
              {days.map((k) => {
                const d = fromKey(k)
                const isToday = k === todayKey()
                const isSelected = k === activeKey
                const weekend = [0, 6].includes(d.getDay())
                const dayCount = all.filter((e) => e.date === k).length
                return (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setCursor(d)}
                    className={`flex-1 border-l border-[#0d0d0d]/10 py-2.5 text-center transition hover:bg-[#f7f7f9] ${
                      isToday ? 'bg-[#fff2e8]/80' : isSelected ? 'bg-[#f7f7f9]' : ''
                    }`}
                  >
                    <div className="flex items-center justify-center gap-1.5">
                      <span className={`text-xs ${isToday ? 'font-bold text-[#d9376e]' : 'text-[#2a2a2a]/65'}`}>
                        {d.toLocaleDateString('th-TH', { weekday: 'short' })}
                      </span>
                      {!weekend && (
                        <span
                          className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${
                            dayCount === 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-[#eff0f3] text-[#2a2a2a]/75'
                          }`}
                        >
                          {dayCount === 0 ? 'ว่าง' : `${dayCount} คิว`}
                        </span>
                      )}
                    </div>
                    <div
                      className={`mx-auto mt-1 flex size-7 items-center justify-center rounded-full text-sm font-bold ${
                        isToday
                          ? 'bg-[#ff8e3c] text-[#0d0d0d] ring-1 ring-[#0d0d0d]'
                          : isSelected
                            ? 'bg-[#0d0d0d] text-[#fffffe]'
                            : 'text-[#0d0d0d]'
                      }`}
                    >
                      {d.getDate()}
                    </div>
                  </button>
                )
              })}
            </div>

            {/* Time Grid */}
            <div className="relative flex" style={{ height: (H_END - H_START) * HOUR_PX }}>
              <div className="w-16 shrink-0 bg-[#f7f7f9]">
                {Array.from({ length: H_END - H_START }, (_, i) => (
                  <div key={i} className="relative text-right text-[11px] font-medium text-[#2a2a2a]/55 tabular-nums" style={{ height: HOUR_PX }}>
                    <span className="absolute -top-2 right-2.5">{pad(H_START + i)}:00</span>
                  </div>
                ))}
              </div>
              {days.map((k) => {
                const weekend = [0, 6].includes(fromKey(k).getDay())
                const isToday = k === todayKey()
                const dayWh = resolveWorkHours(execWh, k)
                const whTop = ((toMin(dayWh.start) - H_START * 60) / 60) * HOUR_PX
                const whH = ((toMin(dayWh.end) - toMin(dayWh.start)) / 60) * HOUR_PX
                const hasLunch = !weekend && Boolean(dayWh.lunchStart && dayWh.lunchEnd && toMin(dayWh.lunchEnd) > toMin(dayWh.lunchStart))
                const lunchTop = hasLunch ? ((toMin(dayWh.lunchStart!) - H_START * 60) / 60) * HOUR_PX : 0
                const lunchH = hasLunch ? ((toMin(dayWh.lunchEnd!) - toMin(dayWh.lunchStart!)) / 60) * HOUR_PX : 0
                return (
                  <div key={k} className={`relative flex-1 border-l border-[#0d0d0d]/10 ${weekend ? 'bg-[#eff0f3]/90' : 'bg-[#eff0f3]/55'}`}>
                    {!weekend && <div className="absolute inset-x-0 bg-[#fffffe]" style={{ top: whTop, height: whH }} />}
                    {hasLunch && (
                      <div
                        className="pointer-events-none absolute inset-x-0 flex items-center justify-center border-y border-dashed border-amber-400/50 bg-amber-50/70 text-[10px] font-semibold text-amber-800/75"
                        style={{ top: lunchTop, height: lunchH }}
                      >
                        พักกลางวัน {dayWh.lunchStart}–{dayWh.lunchEnd}
                      </div>
                    )}
                    {Array.from({ length: H_END - H_START }, (_, i) => (
                      <div
                        key={i}
                        className={`group relative border-b border-[#0d0d0d]/8 ${onSlot && !weekend ? 'cursor-pointer hover:bg-emerald-500/8' : ''}`}
                        style={{ height: HOUR_PX }}
                        onClick={() => !weekend && onSlot?.(k, `${pad(H_START + i)}:00`)}
                      >
                        {onSlot && !weekend && (
                          <span className="pointer-events-none absolute top-1.5 right-1.5 hidden rounded-md border border-emerald-600/30 bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800 shadow-2xs group-hover:inline-block">
                            + ว่าง {pad(H_START + i)}:00
                          </span>
                        )}
                      </div>
                    ))}

                    {/* Current Time Indicator with Live Pill */}
                    {isToday && showNowLine && (
                      <div className="pointer-events-none absolute inset-x-0 z-20 flex items-center" style={{ top: nowTop }}>
                        <span className="-ml-1 rounded-full bg-[#d9376e] px-1.5 py-0.5 text-[9px] font-bold text-white tabular-nums shadow-xs">
                          {nowLabel}
                        </span>
                        <div className="h-[2px] flex-1 bg-[#d9376e]" />
                      </div>
                    )}

                    {/* Soft-Tint Event Cards */}
                    {layout(all.filter((e) => e.date === k)).map(({ e, lane, lanes }) => {
                      const top = ((toMin(e.start) - H_START * 60) / 60) * HOUR_PX
                      const h = Math.max(28, ((toMin(e.end) - toMin(e.start)) / 60) * HOUR_PX - 2)
                      return (
                        <button
                          key={e.id}
                          type="button"
                          onClick={() => click(e)}
                          onMouseEnter={() => setHovered(e)}
                          onMouseLeave={() => setHovered(null)}
                          className={`absolute overflow-hidden rounded-xl border border-l-4 px-2.5 py-1.5 text-left text-xs leading-snug shadow-2xs transition ${
                            e.apptId && onEvent ? 'cursor-pointer hover:-translate-y-0.5 hover:shadow-md' : 'cursor-default'
                          }`}
                          style={{
                            top,
                            height: h,
                            left: `calc(${(lane / lanes) * 100}% + 3px)`,
                            width: `calc(${100 / lanes}% - 6px)`,
                            ...eventStyle(e),
                          }}
                        >
                          <div className="flex items-center gap-1 font-bold">
                            {e.confidential && <Icon name="lock" className="size-3 shrink-0 text-[#d9376e]" />}
                            <span className="truncate">{e.label}</span>
                          </div>
                          {h > 42 && (
                            <div className="mt-0.5 flex items-center gap-1 truncate text-[11px] font-medium opacity-80 tabular-nums">
                              <span>{e.start}–{e.end}</span>
                              {e.sub && <span className="truncate">· {e.sub}</span>}
                            </div>
                          )}
                        </button>
                      )
                    })}
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}

      {/* Floating Hover Preview Card */}
      {hovered && (
        <div className="pointer-events-none fixed right-5 bottom-5 z-40 hidden w-80 rounded-2xl border-2 border-[#0d0d0d] bg-[#fffffe] p-3.5 text-[#0d0d0d] shadow-[4px_4px_0_#0d0d0d] sm:block">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="size-2.5 shrink-0 rounded-full" style={{ background: hovered.color }} />
              <span className="text-xs font-bold text-[#2a2a2a]/70 tabular-nums">
                {hovered.start} – {hovered.end} น.
              </span>
            </div>
            <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${TONE_BADGE[hovered.tone].cls}`}>
              {TONE_BADGE[hovered.tone].label}
            </span>
          </div>
          <div className="mt-1.5 flex items-center gap-1.5 text-sm font-bold text-[#0d0d0d]">
            {hovered.confidential && <Icon name="lock" className="size-3.5 shrink-0 text-[#d9376e]" />}
            <span className="line-clamp-2">{hovered.label}</span>
          </div>
          {hovered.sub && <p className="mt-0.5 text-xs text-[#2a2a2a]/70">{hovered.sub}</p>}
          {hovered.apptId && onEvent && (
            <p className="mt-2 text-[11px] font-semibold text-[#d9376e]">คลิกที่การ์ดเพื่อดูรายละเอียด →</p>
          )}
        </div>
      )}

      <Legend viewer={viewer} />
    </div>
  )
}

function Legend({ viewer }: { viewer: User }) {
  const { departments } = useStore()
  const full = viewer.role !== 'STAFF'
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-[#0d0d0d]/12 bg-[#f7f7f9] px-4 py-2.5 text-xs text-[#2a2a2a]">
      {full ? (
        departments.map((d) => (
          <span key={d.id} className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-sm border-l-2" style={{ background: hexToRgba(d.color, 0.25), borderLeftColor: d.color }} />
            {d.name}
          </span>
        ))
      ) : (
        <span className="inline-flex items-center gap-1.5">
          <span
            className="size-2.5 rounded-sm border-l-2"
            style={{
              background: hexToRgba(departments.find((d) => d.id === viewer.deptId)?.color || '#ff8e3c', 0.25),
              borderLeftColor: departments.find((d) => d.id === viewer.deptId)?.color || '#ff8e3c',
            }}
          />
          นัดหมายของฝ่ายคุณ
        </span>
      )}
      <span className="inline-flex items-center gap-1.5">
        <span className="size-2.5 rounded-sm border border-[#0d0d0d]/20 bg-slate-200" />
        ไม่ว่าง / บล็อกเวลา
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="size-2.5 rounded-sm border border-dashed border-[#ff8e3c] bg-[#ff8e3c]/15" />
        รออนุมัติ
      </span>
      <span className="inline-flex items-center gap-1.5">
        <Icon name="lock" className="size-3 text-[#d9376e]" /> ความลับ
      </span>
      <span className="ml-auto hidden text-[#2a2a2a]/60 sm:inline">พื้นที่สีขาว = เวลาทำการ (คลิกช่องว่างเพื่อจอง)</span>
    </div>
  )
}
