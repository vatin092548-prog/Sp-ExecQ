import { useEffect, useMemo, useState } from 'react'
import { addDays, fromKey, pad, startOfWeek, toKey, toMin, todayKey, type Appointment, type User } from '../data'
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

function expandRoutines(execId: string, dates: string[], routines: { execId: string; weekday: number; start: string; end: string; title: string; id: string }[]): CalEvent[] {
  const out: CalEvent[] = []
  dates.forEach((k) => {
    const wd = ((fromKey(k).getDay() + 6) % 7) + 1
    routines.filter((r) => r.execId === execId && r.weekday === wd).forEach((r) => out.push({ id: `${r.id}-${k}`, date: k, start: r.start, end: r.end, label: r.title, sub: 'ประชุมประจำ', color: '#0f766e', tone: 'routine' }))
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

function readableTextColor(color: string) {
  const match = color.match(/^#?([\da-f]{6})$/i)
  if (!match) return '#0d0d0d'
  const channels = [0, 2, 4].map((offset) => Number.parseInt(match[1].slice(offset, offset + 2), 16) / 255)
  const [r, g, b] = channels.map((value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4))
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b
  const whiteContrast = 1.05 / (luminance + 0.05)
  const darkContrast = (luminance + 0.05) / 0.05
  return whiteContrast >= darkContrast ? '#ffffff' : '#0d0d0d'
}

function eventStyle(e: CalEvent) {
  if (e.tone === 'busy') return { background: e.color, borderColor: '#2a2a2a', color: readableTextColor(e.color) }
  if (e.tone === 'block') return { background: e.color, borderColor: '#0d0d0d', color: readableTextColor(e.color) }
  if (e.tone === 'routine') return { background: e.color, borderColor: e.color, color: readableTextColor(e.color) }
  if (e.tone === 'pending') return { background: e.color, borderColor: '#0d0d0d', color: readableTextColor(e.color), borderStyle: 'dashed' as const }
  return { background: e.color, borderColor: '#0d0d0d', color: readableTextColor(e.color) }
}

function getFreeSlots(dayEvents: CalEvent[], whStart: string, whEnd: string) {
  const startH = Math.ceil(toMin(whStart) / 60)
  const endH = Math.floor(toMin(whEnd) / 60)
  const slots: string[] = []
  for (let h = startH; h < endH; h++) {
    const sMin = h * 60
    const eMin = (h + 1) * 60
    const busy = dayEvents.some((ev) => toMin(ev.start) < eMin && toMin(ev.end) > sMin)
    if (!busy) slots.push(`${pad(h)}:00`)
  }
  return slots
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
  const wh = workHours[execId] || { start: '08:30', end: '16:30' }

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

  const nowTop = ((nowMin - H_START * 60) / 60) * HOUR_PX
  const showNowLine = nowMin >= H_START * 60 && nowMin <= H_END * 60

  return (
    <div className="overflow-hidden rounded-xl border border-[#0d0d0d]/25 bg-[#fffffe] text-[#0d0d0d] shadow-sm">
      {/* Calendar Header Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#0d0d0d]/15 bg-[#fffffe] px-4 py-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setCursor(new Date())}
            className="rounded-lg bg-[#fffffe] px-3 py-1.5 text-sm font-medium text-[#0d0d0d] ring-1 ring-[#0d0d0d]/25 transition hover:bg-[#eff0f3]"
          >
            วันนี้
          </button>
          <button type="button" onClick={() => move(-1)} className="rounded-lg p-1.5 text-[#2a2a2a] hover:bg-[#eff0f3]" aria-label="ก่อนหน้า">
            <Icon name="left" />
          </button>
          <button type="button" onClick={() => move(1)} className="rounded-lg p-1.5 text-[#2a2a2a] hover:bg-[#eff0f3]" aria-label="ถัดไป">
            <Icon name="right" />
          </button>
          <h3 className="ml-1 text-[15px] font-bold text-[#0d0d0d]">{title}</h3>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {view === 'week' && (
            <button
              type="button"
              onClick={() => setShowWeekend((v) => !v)}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-medium ring-1 transition ${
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

      {/* Stable-height hover detail strip to prevent the time grid from jumping */}
      {(view === 'day' || view === 'week') && (
        <div className="flex h-10 items-center overflow-hidden border-b border-sp-border bg-sp-accent-soft/60 px-4 py-2 text-xs text-sp-ink">
          {hovered && (
            <div className="flex min-w-0 items-center gap-2 overflow-hidden">
              <span className="size-2.5 shrink-0 rounded-full" style={{ background: hovered.color }} />
              <span className="max-w-[240px] truncate font-semibold">{hovered.label}</span>
              <span className="shrink-0 text-slate-500">({hovered.start}-{hovered.end})</span>
              {hovered.sub && <span className="truncate text-slate-600">{hovered.sub}</span>}
              {hovered.tone === 'pending' && <span className="shrink-0 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">รออนุมัติ</span>}
              {hovered.apptId && onEvent && <span className="hidden shrink-0 text-[11px] text-sp-primary sm:inline">คลิกเพื่อดูรายละเอียด</span>}
            </div>
          )}
        </div>
      )}
      {/* View 1: Agenda List + Free Slots */}
      {view === 'agenda' ? (
        <div className="divide-y divide-slate-100">
          {days.map((k) => {
            const d = fromKey(k)
            const weekend = [0, 6].includes(d.getDay())
            const dayEvs = all.filter((e) => e.date === k).sort((a, b) => toMin(a.start) - toMin(b.start))
            const freeSlots = weekend ? [] : getFreeSlots(dayEvs, wh.start, wh.end)
            const isToday = k === todayKey()
            return (
              <div key={k} className={`grid gap-4 p-4 sm:grid-cols-[180px_1fr] ${weekend ? 'bg-slate-50/70' : ''}`}>
                <div>
                  <div className="flex items-center gap-2">
                    <span className={`text-sm font-bold ${isToday ? 'text-sp-primary' : 'text-sp-ink'}`}>
                      {d.toLocaleDateString('th-TH', { weekday: 'long' })}
                    </span>
                    {isToday && <span className="rounded-full bg-sp-primary px-2 py-0.5 text-[10px] font-semibold text-white">วันนี้</span>}
                  </div>
                  <div className="text-xs text-slate-500">{d.toLocaleDateString('th-TH', { day: 'numeric', month: 'long', year: 'numeric' })}</div>

                  {!weekend && onSlot && freeSlots.length > 0 && (
                    <div className="mt-2.5">
                      <div className="mb-1 text-[10px] font-semibold tracking-wider text-slate-400 uppercase">เวลาว่าง (คลิกจอง)</div>
                      <div className="flex flex-wrap gap-1">
                        {freeSlots.map((s) => (
                          <button
                            key={s}
                            type="button"
                            onClick={() => onSlot(k, s)}
                            className="rounded-md bg-sp-accent-soft px-2 py-0.5 text-[11px] font-medium text-sp-primary ring-1 ring-[#f39419]/30 transition hover:bg-sp-primary hover:text-white"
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
                    <div className="flex h-full min-h-[52px] items-center rounded-lg border border-dashed border-sp-border px-4 text-xs text-slate-400">
                      {weekend ? 'วันหยุดสุดสัปดาห์' : 'ไม่มีนัดหมาย — ว่างตลอดวัน'}
                    </div>
                  ) : (
                    <ul className="space-y-2">
                      {dayEvs.map((e) => (
                        <li key={e.id}>
                          <button
                            type="button"
                            onClick={() => click(e)}
                            className={`flex w-full items-center gap-3 rounded-lg border-l-4 px-3.5 py-2.5 text-left text-sm ring-1 ring-black/5 transition ${
                              e.apptId && onEvent ? 'cursor-pointer hover:brightness-[0.97]' : 'cursor-default'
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
                            {e.tone === 'pending' && (
                              <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">รออนุมัติ</span>
                            )}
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
        /* View 2: Month Grid */
        <div className="grid grid-cols-7">
          {['จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.', 'อา.'].map((d) => (
            <div key={d} className="border-b border-sp-border bg-sp-surface/60 py-2 text-center text-xs font-semibold text-slate-500">
              {d}
            </div>
          ))}
          {days.map((k) => {
            const inMonth = fromKey(k).getMonth() === cursor.getMonth()
            const evs = all.filter((e) => e.date === k).sort((a, b) => toMin(a.start) - toMin(b.start))
            return (
              <div
                key={k}
                onClick={() => {
                  setCursor(fromKey(k))
                  setView('day')
                }}
                className={`min-h-[108px] cursor-pointer border-r border-b border-slate-100 p-1.5 transition hover:bg-sp-surface ${inMonth ? '' : 'bg-slate-50/70 text-slate-400'}`}
              >
                <div className={`mb-1 inline-flex size-6 items-center justify-center rounded-full text-xs ${k === todayKey() ? 'bg-sp-primary font-semibold text-white' : ''}`}>{fromKey(k).getDate()}</div>
                <div className="space-y-0.5">
                  {evs.slice(0, 3).map((e) => (
                    <div
                      key={e.id}
                      className="flex items-center gap-1 truncate rounded px-1.5 py-0.5 text-[11px]"
                      style={
                        e.tone === 'solid' || e.tone === 'pending' || e.tone === 'routine'
                          ? {
                              background: e.color,
                              color: readableTextColor(e.color),
                              ...(e.tone === 'pending' ? { border: '1px dashed #0d0d0d' } : {}),
                            }
                          : { background: e.color, color: readableTextColor(e.color) }
                      }
                    >
                      <span className="size-1.5 shrink-0 rounded-full" style={{ background: e.tone === 'solid' ? 'rgba(255,255,255,0.85)' : e.color }} />
                      <span className="truncate font-medium">
                        {e.start} {e.label}
                      </span>
                    </div>
                  ))}
                  {evs.length > 3 && <div className="px-1 text-[11px] font-medium text-sp-primary">+{evs.length - 3} รายการ</div>}
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        /* View 3 & 4: Day / Week Time-Grid */
        <div className="overflow-x-auto">
          <div style={{ minWidth: view === 'week' ? (showWeekend ? 840 : 680) : 0 }}>
            <div className="sticky top-0 z-10 flex border-b border-[#0d0d0d]/15 bg-[#fffffe]">
              <div className="w-16 shrink-0" />
              {days.map((k) => {
                const d = fromKey(k)
                const isToday = k === todayKey()
                return (
                  <div key={k} className={`flex-1 border-l border-[#0d0d0d]/10 py-2.5 text-center ${isToday ? 'bg-[#fff2e8]' : ''}`}>
                    <div className={`text-xs ${isToday ? 'font-bold text-[#d9376e]' : 'text-[#2a2a2a]/65'}`}>
                      {d.toLocaleDateString('th-TH', { weekday: 'short' })}
                    </div>
                    <div className={`mx-auto mt-0.5 flex size-7 items-center justify-center rounded-full text-sm font-bold ${isToday ? 'bg-[#ff8e3c] text-[#0d0d0d] ring-1 ring-[#0d0d0d]' : 'text-[#0d0d0d]'}`}>
                      {d.getDate()}
                    </div>
                  </div>
                )
              })}
            </div>
            <div className="relative flex" style={{ height: (H_END - H_START) * HOUR_PX }}>
              <div className="w-16 shrink-0 bg-[#eff0f3]/60">
                {Array.from({ length: H_END - H_START }, (_, i) => (
                  <div key={i} className="relative text-right text-[11px] font-medium text-[#2a2a2a]/55" style={{ height: HOUR_PX }}>
                    <span className="absolute -top-2 right-2.5">{pad(H_START + i)}:00</span>
                  </div>
                ))}
              </div>
              {days.map((k) => {
                const weekend = [0, 6].includes(fromKey(k).getDay())
                const isToday = k === todayKey()
                const whTop = ((toMin(wh.start) - H_START * 60) / 60) * HOUR_PX
                const whH = ((toMin(wh.end) - toMin(wh.start)) / 60) * HOUR_PX
                return (
                  <div key={k} className={`relative flex-1 border-l border-[#0d0d0d]/10 ${weekend ? 'bg-[#eff0f3]' : 'bg-[#eff0f3]/75'}`}>
                    {!weekend && <div className="absolute inset-x-0 bg-[#fffffe]" style={{ top: whTop, height: whH }} />}
                    {Array.from({ length: H_END - H_START }, (_, i) => (
                      <div
                        key={i}
                        className={`group relative border-b border-[#0d0d0d]/10 ${onSlot ? 'cursor-pointer hover:bg-[#ff8e3c]/15' : ''}`}
                        style={{ height: HOUR_PX }}
                        onClick={() => onSlot?.(k, `${pad(H_START + i)}:00`)}
                      >
                        {onSlot && (
                          <span className="pointer-events-none absolute top-1.5 right-2 hidden rounded bg-[#ff8e3c] px-1.5 py-0.5 text-[10px] font-bold text-[#0d0d0d] ring-1 ring-[#0d0d0d] group-hover:inline-block">
                            + จอง {pad(H_START + i)}:00
                          </span>
                        )}
                      </div>
                    ))}

                    {/* Current Time Indicator */}
                    {isToday && showNowLine && (
                      <div className="pointer-events-none absolute inset-x-0 z-20 flex items-center" style={{ top: nowTop }}>
                        <span className="-ml-1.5 size-3 rounded-full bg-[#d9376e] ring-2 ring-[#fffffe]" />
                        <div className="h-[2px] flex-1 bg-[#d9376e]" />
                      </div>
                    )}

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
                          title={`${e.label} (${e.start}–${e.end} น.)${e.sub ? ` · ${e.sub}` : ''}`}
                          className={`absolute overflow-hidden rounded-lg border-l-4 px-2 py-1.5 text-left text-xs leading-snug shadow-xs ring-1 ring-black/5 transition ${
                            e.apptId && onEvent ? 'cursor-pointer hover:brightness-[0.96]' : 'cursor-default'
                          }`}
                          style={{ top, height: h, left: `calc(${(lane / lanes) * 100}% + 3px)`, width: `calc(${100 / lanes}% - 6px)`, ...eventStyle(e) }}
                        >
                          <div className="flex items-center gap-1 font-semibold">
                            {e.confidential && <Icon name="lock" className="size-3 shrink-0" />}
                            <span className="truncate">{e.label}</span>
                          </div>
                          {h > 40 && (
                            <div className="mt-0.5 truncate text-[11px] opacity-80">
                              {e.start}–{e.end}
                              {e.sub ? ` · ${e.sub}` : ''}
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
      <Legend viewer={viewer} />
    </div>
  )
}

function Legend({ viewer }: { viewer: User }) {
  const { departments } = useStore()
  const full = viewer.role !== 'STAFF'
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-[#0d0d0d]/15 bg-[#eff0f3]/60 px-4 py-2.5 text-xs text-[#2a2a2a]">
      {full ? (
        departments.map((d) => (
          <span key={d.id} className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-sm" style={{ background: d.color }} />
            {d.name}
          </span>
        ))
      ) : (
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm" style={{ background: departments.find((d) => d.id === viewer.deptId)?.color || '#ff8e3c' }} />
          นัดหมายของฝ่ายคุณ
        </span>
      )}
      <span className="inline-flex items-center gap-1.5">
        <span className="size-2.5 rounded-sm bg-[#e2e4e9] ring-1 ring-[#0d0d0d]/30" />
        ไม่ว่าง / บล็อกเวลา
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="size-2.5 rounded-sm border border-dashed border-[#ff8e3c] bg-[#fff2e8]" />
        รออนุมัติ
      </span>
      <span className="inline-flex items-center gap-1.5">
        <Icon name="lock" className="size-3" /> ความลับ
      </span>
      <span className="ml-auto hidden sm:inline text-[#2a2a2a]/65">พื้นที่สีขาว = เวลาทำการ (คลิกช่องว่างเพื่อจอง)</span>
    </div>
  )
}
