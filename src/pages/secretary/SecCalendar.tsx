import { useState } from 'react'
import AppointmentDetail from '../../components/AppointmentDetail'
import Calendar from '../../components/Calendar'
import EntryForm from '../../components/EntryForm'
import { Button, Card, Field, Icon, Input, Modal, PageHeader, Select } from '../../components/ui'
import { todayKey, uid } from '../../data'
import { useStore } from '../../store'

const WD = ['', 'จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์', 'อาทิตย์']

export default function SecCalendar() {
  const { me, executives, appointments, toggleConfidential, removeEntry, workHours, setWorkHours, routines, setRoutines, flash } = useStore()
  const [execId, setExecId] = useState(executives[0]?.id)
  const [entry, setEntry] = useState<{ date: string; start: string } | null>(null)
  const [openId, setOpenId] = useState<string | null>(null)
  const [settings, setSettings] = useState(false)
  const [newR, setNewR] = useState({ weekday: 1, start: '09:00', end: '10:00', title: '' })
  if (!me) return null
  const open = appointments.find((a) => a.id === openId) || null
  const wh = workHours[execId] || { start: '08:30', end: '16:30' }
  const execRoutines = routines.filter((r) => r.execId === execId)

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
            <div className="mt-3 rounded-lg bg-sp-surface px-3 py-2 text-xs text-sp-ink">
              เวลาทำการ (จ–ศ): <b className="tabular-nums">{wh.start}–{wh.end} น.</b>
            </div>
            <div className="mt-3 space-y-1.5">
              {execRoutines.length === 0 ? (
                <p className="text-xs text-slate-400">ยังไม่มีประชุมประจำ</p>
              ) : (
                execRoutines.map((r) => (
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

      <Modal open={settings} onClose={() => setSettings(false)} title="เวลาทำการและประชุมประจำ" footer={<Button onClick={() => setSettings(false)}>เสร็จสิ้น</Button>}>
        <div className="space-y-5">
          <div>
            <h4 className="mb-2 text-sm font-semibold">เวลาทำการ (จันทร์–ศุกร์)</h4>
            <div className="grid grid-cols-2 gap-3">
              <Field label="เริ่ม">
                <Input type="time" value={wh.start} onChange={(e) => setWorkHours({ ...workHours, [execId]: { ...wh, start: e.target.value } })} />
              </Field>
              <Field label="สิ้นสุด">
                <Input type="time" value={wh.end} onChange={(e) => setWorkHours({ ...workHours, [execId]: { ...wh, end: e.target.value } })} />
              </Field>
            </div>
          </div>
          <div>
            <h4 className="mb-2 text-sm font-semibold">ประชุมประจำ</h4>
            <Card>
              <ul className="divide-y divide-slate-100">
                {execRoutines.map((r) => (
                  <li key={r.id} className="flex items-center gap-3 px-3 py-2 text-sm">
                    <span className="w-20 text-slate-500">ทุกวัน{WD[r.weekday]}</span>
                    <span className="w-24 tabular-nums">
                      {r.start}–{r.end}
                    </span>
                    <span className="flex-1">{r.title}</span>
                    <button onClick={() => setRoutines(routines.filter((x) => x.id !== r.id))} className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-rose-600" aria-label="ลบ">
                      <Icon name="trash" />
                    </button>
                  </li>
                ))}
              </ul>
            </Card>
            <div className="mt-3 grid grid-cols-[1fr_90px_90px] gap-2">
              <Select value={newR.weekday} onChange={(e) => setNewR({ ...newR, weekday: Number(e.target.value) })}>
                {[1, 2, 3, 4, 5].map((w) => (
                  <option key={w} value={w}>
                    ทุกวัน{WD[w]}
                  </option>
                ))}
              </Select>
              <Input type="time" value={newR.start} onChange={(e) => setNewR({ ...newR, start: e.target.value })} />
              <Input type="time" value={newR.end} onChange={(e) => setNewR({ ...newR, end: e.target.value })} />
            </div>
            <div className="mt-2 flex gap-2">
              <Input value={newR.title} onChange={(e) => setNewR({ ...newR, title: e.target.value })} placeholder="ชื่อประชุมประจำ" />
              <Button
                disabled={!newR.title}
                onClick={() => {
                  setRoutines([...routines, { ...newR, id: uid(), execId }])
                  setNewR({ ...newR, title: '' })
                  flash('เพิ่มประชุมประจำแล้ว')
                }}
              >
                เพิ่ม
              </Button>
            </div>
          </div>
        </div>
      </Modal>
    </div>
  )
}
