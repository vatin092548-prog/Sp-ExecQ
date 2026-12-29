import { useMemo, useState } from 'react'
import AppointmentDetail from '../../components/AppointmentDetail'
import Calendar from '../../components/Calendar'
import EntryForm from '../../components/EntryForm'
import { Button, Card, Field, Icon, Input, Modal, PageHeader, Select } from '../../components/ui'
import { formatMonthLabel, resolveWorkHours, todayKey, toMin, uid, type WorkHoursRange } from '../../data'
import { useStore } from '../../store'

const WD = ['', 'จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์', 'อาทิตย์']

function buildMonthOptions() {
  const now = new Date()
  const list: { value: string; label: string }[] = [{ value: 'ALL', label: 'ค่าเริ่มต้น (ทุกเดือน)' }]
  for (let i = 0; i < 12; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() + i, 1)
    const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    list.push({ value: ym, label: formatMonthLabel(ym) })
  }
  return list
}

export default function SecCalendar() {
  const { me, executives, appointments, toggleConfidential, removeEntry, workHours, setWorkHours, routines, setRoutines, flash } = useStore()
  const [execId, setExecId] = useState(executives[0]?.id)
  const [entry, setEntry] = useState<{ date: string; start: string } | null>(null)
  const [openId, setOpenId] = useState<string | null>(null)
  const [settings, setSettings] = useState(false)
  const [settingMonth, setSettingMonth] = useState<string>('ALL')
  const [editingRoutineId, setEditingRoutineId] = useState<string | null>(null)
  const [newR, setNewR] = useState({ weekday: 1, start: '09:00', end: '10:00', title: '', month: 'ALL' })

  const monthOptions = useMemo(() => buildMonthOptions(), [])

  if (!me) return null
  const open = appointments.find((a) => a.id === openId) || null
  const currentExec = executives.find((x) => x.id === execId)
  const rawWh = workHours[execId] || { start: '08:30', end: '16:30' }
  const currentYm = todayKey().slice(0, 7)
  const railWh = resolveWorkHours(rawWh, todayKey())

  const isMonthlyOverride = settingMonth !== 'ALL' && Boolean(rawWh.monthly?.[settingMonth])
  const activeWh: WorkHoursRange =
    settingMonth === 'ALL'
      ? { start: rawWh.start, end: rawWh.end, lunchStart: rawWh.lunchStart, lunchEnd: rawWh.lunchEnd }
      : rawWh.monthly?.[settingMonth] || { start: rawWh.start, end: rawWh.end, lunchStart: rawWh.lunchStart, lunchEnd: rawWh.lunchEnd }

  const updateActiveWh = (patch: Partial<WorkHoursRange>) => {
    const nextRange: WorkHoursRange = { ...activeWh, ...patch }
    if (settingMonth === 'ALL') {
      setWorkHours({ ...workHours, [execId]: { ...rawWh, ...nextRange } })
    } else {
      setWorkHours({
        ...workHours,
        [execId]: {
          ...rawWh,
          monthly: { ...(rawWh.monthly || {}), [settingMonth]: nextRange },
        },
      })
    }
  }

  const resetMonthlyWh = () => {
    if (settingMonth === 'ALL' || !rawWh.monthly) return
    const nextMonthly = { ...rawWh.monthly }
    delete nextMonthly[settingMonth]
    setWorkHours({ ...workHours, [execId]: { ...rawWh, monthly: nextMonthly } })
    flash(`รีเซ็ตเวลาทำการเดือน ${formatMonthLabel(settingMonth)} กลับไปใช้ค่าเริ่มต้นแล้ว`)
  }

  const execRoutines = routines.filter((r) => r.execId === execId)
  const visibleRailRoutines = execRoutines.filter((r) => !r.month || r.month === 'ALL' || r.month === currentYm)
  const visibleModalRoutines =
    settingMonth === 'ALL'
      ? execRoutines
      : execRoutines.filter((r) => !r.month || r.month === 'ALL' || r.month === settingMonth)

  // Validation checks
  const whError = toMin(activeWh.end) <= toMin(activeWh.start) ? 'เวลาสิ้นสุดต้องหลังเวลาเริ่มต้น' : ''
  const hasLunch = Boolean(activeWh.lunchStart && activeWh.lunchEnd)
  const lunchError =
    hasLunch && toMin(activeWh.lunchEnd!) <= toMin(activeWh.lunchStart!)
      ? 'เวลาสิ้นสุดพักกลางวันต้องหลังเวลาเริ่มต้น'
      : ''

  const routineTimeError = toMin(newR.end) <= toMin(newR.start) ? 'เวลาสิ้นสุดประชุมต้องหลังเวลาเริ่มต้น' : ''
  const routineOverlap = execRoutines.some((r) => {
    if (r.id === editingRoutineId || r.weekday !== newR.weekday) return false
    const rMonth = r.month || 'ALL'
    const nMonth = newR.month || 'ALL'
    const samePeriod = rMonth === 'ALL' || nMonth === 'ALL' || rMonth === nMonth
    if (!samePeriod) return false
    return toMin(r.start) < toMin(newR.end) && toMin(r.end) > toMin(newR.start)
  })
  const routineError = routineTimeError || (routineOverlap ? 'ช่วงเวลานี้ทับซ้อนกับประชุมประจำรายการอื่น' : '')

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="ศูนย์ควบคุมตาราง"
        title="บริหารจัดการปฏิทินผู้บริหาร"
        desc="เลือกผู้บริหารด้านซ้าย แล้วคลิกช่องเวลาบนปฏิทินเพื่อเพิ่มภารกิจ คิวด่วน หรือบล็อกเวลา"
        actions={
          <Button icon="plus" onClick={() => setEntry({ date: todayKey(), start: '09:00' })}>
            เพิ่มรายการใหม่
          </Button>
        }
      />

      {/* 2-Column Command Center */}
      <div className="grid gap-6 xl:grid-cols-[300px_1fr]">
        {/* Left Control Rail */}
        <aside className="space-y-4">
          <Card className="p-4">
            <h3 className="mb-3 text-xs font-semibold tracking-wider text-slate-500 uppercase">เลือกผู้บริหาร</h3>
            <div className="space-y-2">
              {executives.map((x) => {
                const active = execId === x.id
                return (
                  <button
                    key={x.id}
                    type="button"
                    onClick={() => setExecId(x.id)}
                    className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition ${
                      active
                        ? 'border-[#0d0d0d] bg-[#fff2e8] shadow-[2px_2px_0_#0d0d0d]'
                        : 'border-[#0d0d0d]/20 bg-[#fffffe] hover:border-[#0d0d0d]'
                    }`}
                  >
                    <div
                      className={`flex size-9 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                        active ? 'bg-[#ff8e3c] text-[#0d0d0d] ring-1 ring-[#0d0d0d]' : 'bg-[#eff0f3] text-[#0d0d0d]'
                      }`}
                    >
                      {x.name.replace('ดร.', '').charAt(0)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-bold text-[#0d0d0d]">{x.name}</div>
                      <div className="truncate text-[11px] text-[#2a2a2a]/70">{x.title}</div>
                    </div>
                  </button>
                )
              })}
            </div>
          </Card>

          <Card className="p-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold tracking-wider text-slate-500 uppercase">เวลาทำการ & ประชุมประจำ</h3>
              <button
                type="button"
                onClick={() => setSettings(true)}
                className="text-xs font-semibold text-sp-primary hover:underline"
              >
                ตั้งค่า
              </button>
            </div>
            <div className="mt-3 space-y-1 rounded-lg bg-sp-surface px-3 py-2 text-xs text-sp-ink">
              <div>
                เวลาทำการ ({formatMonthLabel(currentYm, true)}): <b className="tabular-nums">{railWh.start}–{railWh.end} น.</b>
              </div>
              {railWh.lunchStart && railWh.lunchEnd && (
                <div className="text-[11px] text-amber-800">
                  พักกลางวัน: <b className="tabular-nums">{railWh.lunchStart}–{railWh.lunchEnd} น.</b>
                </div>
              )}
            </div>
            <div className="mt-3 space-y-1.5">
              {visibleRailRoutines.length === 0 ? (
                <p className="text-xs text-slate-400">ยังไม่มีประชุมประจำ</p>
              ) : (
                visibleRailRoutines.map((r) => (
                  <div key={r.id} className="flex items-center justify-between gap-2 rounded-lg border border-sp-border/60 px-2.5 py-1.5 text-xs">
                    <span className="truncate font-medium text-sp-ink">{r.title}</span>
                    <span className="shrink-0 text-slate-500 tabular-nums">
                      {WD[r.weekday]} {r.start}
                    </span>
                  </div>
                ))
              )}
            </div>
            <Button variant="secondary" icon="settings" onClick={() => setSettings(true)} className="mt-3 w-full">
              จัดการเวลาทำการ / ประชุมประจำ
            </Button>
          </Card>
        </aside>

        {/* Right Main Calendar */}
        <div className="min-w-0">
          <Calendar key={execId} execId={execId} viewer={me} onSlot={(date, start) => setEntry({ date, start })} onEvent={setOpenId} />
        </div>
      </div>

      {entry && <EntryForm open onClose={() => setEntry(null)} execId={execId} date={entry.date} start={entry.start} />}

      <AppointmentDetail
        appt={open}
        onClose={() => setOpenId(null)}
        footer={
          open && (
            <>
              {open.kind !== 'REQUEST' && (
                <Button variant="danger" icon="trash" onClick={() => { removeEntry(open.id); setOpenId(null) }}>
                  ลบรายการ
                </Button>
              )}
              <Button variant="secondary" icon="lock" onClick={() => toggleConfidential(open.id)}>
                {open.confidential ? 'ยกเลิกความลับ' : 'ตั้งเป็นความลับ'}
              </Button>
            </>
          )
        }
      />

      <Modal
        open={settings}
        onClose={() => {
          setSettings(false)
          setEditingRoutineId(null)
        }}
        title="เวลาทำการและประชุมประจำ"
        wide
        footer={
          <Button
            onClick={() => {
              setSettings(false)
              setEditingRoutineId(null)
            }}
          >
            เสร็จสิ้น
          </Button>
        }
      >
        <div className="space-y-5">
          {/* Executive Banner & Month Scope Selector */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#0d0d0d]/15 bg-[#fff2e8] px-3.5 py-2.5">
            <div className="min-w-0">
              <div className="text-[11px] font-bold tracking-wider text-[#d9376e] uppercase">กำลังตั้งค่าสำหรับ</div>
              <div className="truncate text-sm font-bold text-[#0d0d0d]">
                {currentExec?.name} <span className="font-normal text-[#2a2a2a]/75">· {currentExec?.title}</span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Select
                value={settingMonth}
                onChange={(e) => {
                  const m = e.target.value
                  setSettingMonth(m)
                  setNewR((p) => ({ ...p, month: m }))
                }}
              >
                {monthOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          {/* Work Hours & Lunch Break */}
          <div className="rounded-xl border border-[#0d0d0d]/12 bg-[#f7f7f9]/70 p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h4 className="text-sm font-bold text-[#0d0d0d]">เวลาทำการ (จันทร์–ศุกร์)</h4>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    isMonthlyOverride ? 'bg-[#ff8e3c]/25 text-[#8b3f08]' : 'bg-[#eff0f3] text-[#2a2a2a]/75'
                  }`}
                >
                  {settingMonth === 'ALL' ? 'ค่าเริ่มต้นทุกเดือน' : isMonthlyOverride ? `กำหนดเฉพาะ ${formatMonthLabel(settingMonth, true)}` : 'ใช้ค่าเริ่มต้น'}
                </span>
              </div>
              {isMonthlyOverride && (
                <button type="button" onClick={resetMonthlyWh} className="text-xs font-semibold text-[#d9376e] hover:underline">
                  รีเซ็ตกลับไปใช้ค่าเริ่มต้น
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="เวลาเริ่ม">
                <Input type="time" value={activeWh.start} onChange={(e) => updateActiveWh({ start: e.target.value })} />
              </Field>
              <Field label="เวลาสิ้นสุด">
                <Input type="time" value={activeWh.end} onChange={(e) => updateActiveWh({ end: e.target.value })} />
              </Field>
            </div>
            {whError && <p className="mt-2 text-xs font-semibold text-[#d9376e]">{whError}</p>}

            {/* Lunch Break Toggle */}
            <div className="mt-3 border-t border-[#0d0d0d]/10 pt-3">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#0d0d0d]">
                <input
                  type="checkbox"
                  checked={hasLunch}
                  onChange={(e) =>
                    updateActiveWh(
                      e.target.checked
                        ? { lunchStart: '12:00', lunchEnd: '13:00' }
                        : { lunchStart: undefined, lunchEnd: undefined },
                    )
                  }
                  className="size-4 accent-[#ff8e3c]"
                />
                <span>กำหนดเวลาพักกลางวัน (ไม่เปิดรับจองคิว)</span>
              </label>

              {hasLunch && (
                <div className="mt-2.5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Field label="เริ่มพัก">
                    <Input type="time" value={activeWh.lunchStart || '12:00'} onChange={(e) => updateActiveWh({ lunchStart: e.target.value })} />
                  </Field>
                  <Field label="สิ้นสุดพัก">
                    <Input type="time" value={activeWh.lunchEnd || '13:00'} onChange={(e) => updateActiveWh({ lunchEnd: e.target.value })} />
                  </Field>
                </div>
              )}
              {lunchError && <p className="mt-2 text-xs font-semibold text-[#d9376e]">{lunchError}</p>}
            </div>
          </div>

          {/* Routines */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <h4 className="text-sm font-bold text-[#0d0d0d]">ประชุมประจำ ({visibleModalRoutines.length} รายการ)</h4>
              <span className="text-xs text-[#2a2a2a]/60">
                {settingMonth === 'ALL' ? 'แสดงทุกรายการ' : `แสดงรายการที่ใช้ใน ${formatMonthLabel(settingMonth, true)}`}
              </span>
            </div>

            <Card>
              {visibleModalRoutines.length === 0 ? (
                <div className="px-4 py-6 text-center text-xs text-slate-400">ยังไม่มีประชุมประจำในช่วงเวลานี้</div>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {visibleModalRoutines.map((r) => (
                    <li key={r.id} className="flex flex-wrap items-center gap-2.5 px-3.5 py-2.5 text-sm">
                      <span className="w-20 shrink-0 text-xs font-semibold text-slate-600">ทุกวัน{WD[r.weekday]}</span>
                      <span className="w-24 shrink-0 text-xs font-bold text-[#0d0d0d] tabular-nums">
                        {r.start}–{r.end}
                      </span>
                      <span className="min-w-0 flex-1 truncate font-medium text-[#0d0d0d]">{r.title}</span>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          r.month && r.month !== 'ALL' ? 'bg-[#ff8e3c]/20 text-[#8b3f08]' : 'bg-[#eff0f3] text-[#2a2a2a]/70'
                        }`}
                      >
                        {formatMonthLabel(r.month, true)}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingRoutineId(r.id)
                          setNewR({ weekday: r.weekday, start: r.start, end: r.end, title: r.title, month: r.month || 'ALL' })
                        }}
                        className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-[#0d0d0d]"
                        aria-label="แก้ไข"
                      >
                        <Icon name="edit" className="size-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setRoutines(routines.filter((x) => x.id !== r.id))
                          if (editingRoutineId === r.id) {
                            setEditingRoutineId(null)
                            setNewR({ weekday: 1, start: '09:00', end: '10:00', title: '', month: settingMonth })
                          }
                        }}
                        className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-rose-600"
                        aria-label="ลบ"
                      >
                        <Icon name="trash" className="size-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            {/* Add / Edit Routine Form (Fixed wide time inputs) */}
            <div className="mt-3 rounded-xl border border-[#0d0d0d]/12 bg-[#f7f7f9]/70 p-3.5">
              <div className="mb-2 text-xs font-bold text-[#0d0d0d]">
                {editingRoutineId ? 'แก้ไขรายการประชุมประจำ' : 'เพิ่มประชุมประจำใหม่'}
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_130px_130px]">
                <Select value={newR.weekday} onChange={(e) => setNewR({ ...newR, weekday: Number(e.target.value) })}>
                  {[1, 2, 3, 4, 5].map((w) => (
                    <option key={w} value={w}>
                      ทุกวัน{WD[w]}
                    </option>
                  ))}
                </Select>
                <Select value={newR.month} onChange={(e) => setNewR({ ...newR, month: e.target.value })}>
                  {monthOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.value === 'ALL' ? 'ใช้ทุกเดือน' : `เฉพาะ ${opt.label}`}
                    </option>
                  ))}
                </Select>
                <Input type="time" value={newR.start} onChange={(e) => setNewR({ ...newR, start: e.target.value })} />
                <Input type="time" value={newR.end} onChange={(e) => setNewR({ ...newR, end: e.target.value })} />
              </div>
              {routineError && <p className="mt-2 text-xs font-semibold text-[#d9376e]">{routineError}</p>}
              <div className="mt-2.5 flex flex-wrap gap-2">
                <div className="min-w-[200px] flex-1">
                  <Input value={newR.title} onChange={(e) => setNewR({ ...newR, title: e.target.value })} placeholder="ชื่อประชุมประจำ" />
                </div>
                {editingRoutineId && (
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setEditingRoutineId(null)
                      setNewR({ weekday: 1, start: '09:00', end: '10:00', title: '', month: settingMonth })
                    }}
                  >
                    ยกเลิก
                  </Button>
                )}
                <Button
                  disabled={!newR.title.trim() || Boolean(routineError)}
                  onClick={() => {
                    const payload = {
                      weekday: newR.weekday,
                      start: newR.start,
                      end: newR.end,
                      title: newR.title.trim(),
                      month: newR.month === 'ALL' ? undefined : newR.month,
                    }
                    if (editingRoutineId) {
                      setRoutines(routines.map((r) => (r.id === editingRoutineId ? { ...r, ...payload } : r)))
                      setEditingRoutineId(null)
                      flash('บันทึกการแก้ไขประชุมประจำแล้ว')
                    } else {
                      setRoutines([...routines, { ...payload, id: uid(), execId }])
                      flash('เพิ่มประชุมประจำแล้ว')
                    }
                    setNewR({ weekday: 1, start: '09:00', end: '10:00', title: '', month: settingMonth })
                  }}
                >
                  {editingRoutineId ? 'บันทึกการแก้ไข' : 'เพิ่ม'}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </Modal>
    </div>
  )
}
