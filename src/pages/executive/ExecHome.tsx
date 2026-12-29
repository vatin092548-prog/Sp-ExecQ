import { useState } from 'react'
import AppointmentDetail from '../../components/AppointmentDetail'
import Calendar from '../../components/Calendar'
import EntryForm from '../../components/EntryForm'
import { SpatialDial } from '../../components/SpatialDial'
import { Button, Card, DeptDot, Field, Icon, Modal, Textarea } from '../../components/ui'
import { LOCATION_LABEL, resolveWorkHours, thaiDate, toMin, todayKey, type Appointment } from '../../data'
import { useStore } from '../../store'

export default function ExecHome() {
  const { me, appointments, workHours, deptById, userById, execRequestReschedule, addNote, sendDailySummary } = useStore()
  const [openId, setOpenId] = useState<string | null>(null)
  const [block, setBlock] = useState<{ date: string; start: string } | null>(null)
  const [msg, setMsg] = useState<{ a: Appointment; mode: 'reschedule' | 'note' } | null>(null)
  const [text, setText] = useState('')
  const [sunSpin, setSunSpin] = useState(false)
  if (!me) return null

  const mine = appointments.filter((a) => a.execId === me.id)
  const today = mine.filter((a) => a.date === todayKey() && a.status === 'APPROVED').sort((a, b) => toMin(a.start) - toMin(b.start))
  const open = appointments.find((a) => a.id === openId) || null

  const wh = resolveWorkHours(workHours[me.id], todayKey())
  const lunchMin = wh.lunchStart && wh.lunchEnd ? Math.max(0, toMin(wh.lunchEnd) - toMin(wh.lunchStart)) : 0
  const totalWorkMin = Math.max(60, toMin(wh.end) - toMin(wh.start) - lunchMin)
  const bookedMin = today.reduce((acc, a) => acc + Math.max(0, toMin(a.end) - toMin(a.start)), 0)
  const utilPct = Math.min(100, Math.round((bookedMin / totalWorkMin) * 100))
  const bookedHrs = (bookedMin / 60).toFixed(1).replace(/\.0$/, '')
  const nextAppt = today[0] || null

  const triggerBriefing = () => {
    setSunSpin(true)
    sendDailySummary(me.id, today.length)
    setTimeout(() => setSunSpin(false), 1800)
  }

  const submit = () => {
    if (!msg) return
    if (msg.mode === 'reschedule') execRequestReschedule(msg.a, text)
    if (msg.mode === 'note') addNote(msg.a, text)
    setText('')
    setMsg(null)
  }

  return (
    <div className="space-y-6">
      {/* Executive Daily Briefing Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border-2 border-[#0d0d0d] bg-[#fffffe] p-6 text-[#0d0d0d] shadow-[4px_4px_0_#0d0d0d]">
        <div>
          <div className="text-xs font-bold tracking-wider text-[#d9376e] uppercase">{me.title} · EXECUTIVE BRIEFING</div>
          <h1 className="mt-1 text-2xl font-bold text-[#0d0d0d]">สวัสดี {me.name}</h1>
          <p className="mt-1 text-sm text-[#2a2a2a]">
            วันนี้ท่านมีนัดหมาย <b className="text-[#d9376e]">{today.length}</b> รายการ
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Button
            variant="secondary"
            icon="inbox"
            onClick={() => sendDailySummary(me.id, today.length)}
          >
            ส่งสรุปประจำวันทาง Email
          </Button>
          <Button
            icon="lock"
            onClick={() => setBlock({ date: todayKey(), start: '13:00' })}
          >
            บล็อกเวลา
          </Button>
        </div>
      </div>

      {/* 2-Column Asymmetric Layout: Left Agenda & Spatial Gauges + Right Calendar */}
      <div className="grid gap-6 xl:grid-cols-[360px_1fr]">
        {/* Left Briefing & Agenda Rail */}
        <aside className="space-y-4">
          {/* HAVEN-inspired Spatial Schedule Dial + Morning Scene Pill */}
          <Card className="p-5">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#0d0d0d]">ความหนาแน่นตารางวันนี้</h3>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#fff2e8] px-2.5 py-0.5 text-[11px] font-semibold text-[#d9376e] ring-1 ring-[#0d0d0d]/15">
                <span className="size-1.5 animate-pulse rounded-full bg-[#d9376e]" />
                {today.length > 0 ? 'มีวาระวันนี้' : 'ว่างตลอดวัน'}
              </span>
            </div>
            <SpatialDial
              value={utilPct}
              label="เวลาที่มีนัดหมาย"
              sublabel={`จองแล้ว ${bookedHrs} ชม. จากเวลาทำการ ${wh.start}–${wh.end} น.`}
            />

            {/* Scene Pill: Morning Summary */}
            <button
              type="button"
              onClick={triggerBriefing}
              className="mt-4 flex w-full items-center justify-between gap-3 rounded-full border border-[#0d0d0d]/25 bg-[#eff0f3] p-1.5 pr-3 text-left transition hover:border-[#0d0d0d] hover:bg-[#fff2e8]"
            >
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#ff8e3c] to-[#d9376e] text-white shadow-xs">
                <Icon name="sun" className={`size-5 ${sunSpin ? 'animate-spin' : ''}`} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-xs font-bold text-[#0d0d0d]">Morning Briefing</span>
                <span className="block truncate text-[11px] text-[#2a2a2a]/70">ส่งสรุปวาระวันนี้เข้า Email</span>
              </span>
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#0d0d0d] text-[#ff8e3c]">
                <Icon name="arrowRight" className="size-4" />
              </span>
            </button>

            {nextAppt && (
              <button
                type="button"
                onClick={() => setOpenId(nextAppt.id)}
                className="mt-3 flex w-full items-center justify-between gap-2 rounded-xl border border-[#0d0d0d]/15 bg-[#fffffe] px-3.5 py-2.5 text-left transition hover:border-[#0d0d0d]"
              >
                <div className="min-w-0">
                  <div className="text-[10px] font-bold tracking-wider text-[#d9376e] uppercase">วาระถัดไป · {nextAppt.start} น.</div>
                  <div className="truncate text-xs font-bold text-[#0d0d0d]">{nextAppt.title}</div>
                </div>
                <Icon name="right" className="size-4 shrink-0 text-[#2a2a2a]/60" />
              </button>
            )}
          </Card>

          <Card className="p-4">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#0d0d0d]">วาระวันนี้</h3>
              <span className="text-xs text-[#2a2a2a]/60">{thaiDate(todayKey())}</span>
            </div>
            {today.length === 0 ? (
              <div className="rounded-lg bg-[#eff0f3] py-8 text-center text-xs text-[#2a2a2a]/50">ไม่มีนัดหมายในวันนี้</div>
            ) : (
              <ol className="space-y-2">
                {today.map((a) => (
                  <li key={a.id}>
                    <button
                      onClick={() => setOpenId(a.id)}
                      className="flex w-full gap-3 rounded-xl border border-transparent p-2.5 text-left transition hover:border-[#0d0d0d]/20 hover:bg-[#eff0f3]"
                    >
                      <span className="w-12 shrink-0 text-sm font-bold text-[#d9376e] tabular-nums">{a.start}</span>
                      <span className="min-w-0 flex-1 border-l-2 pl-3" style={{ borderColor: deptById(a.deptId)?.color || '#ff8e3c' }}>
                        <span className="block truncate text-sm font-bold text-[#0d0d0d]">{a.title}</span>
                        <span className="block truncate text-xs text-[#2a2a2a]/70">
                          {a.kind === 'REQUEST' ? userById(a.requesterId)?.name : 'ภารกิจ'} · {LOCATION_LABEL[a.locationType]}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ol>
            )}
          </Card>

          <Card className="p-4">
            <h3 className="mb-2 text-xs font-bold tracking-wider text-[#d9376e] uppercase">คำอธิบายสีตาราง</h3>
            <p className="text-xs text-[#2a2a2a]/75">นัดหมายในปฏิทินแยกสีตามฝ่ายที่ส่งคำขอ ดูคำอธิบายสีได้ด้านล่างปฏิทิน</p>
            <div className="mt-2.5 flex items-center gap-2 text-xs text-[#2a2a2a]">
              <DeptDot color="#334155" /> ภารกิจที่เลขานุการบันทึก
            </div>
          </Card>
        </aside>

        {/* Right Main Calendar */}
        <div className="min-w-0">
          <Calendar execId={me.id} viewer={me} onEvent={setOpenId} onSlot={(date, start) => setBlock({ date, start })} />
        </div>
      </div>

      {block && <EntryForm open blockOnly onClose={() => setBlock(null)} execId={me.id} date={block.date} start={block.start} />}

      <AppointmentDetail
        appt={open}
        onClose={() => setOpenId(null)}
        footer={
          open &&
          open.kind === 'REQUEST' && (
            <>
              <Button variant="secondary" icon="message" onClick={() => { setMsg({ a: open, mode: 'note' }); setOpenId(null) }}>
                ส่งข้อความถึงเลขานุการ
              </Button>
              {open.status === 'APPROVED' && !open.execReschedule && open.date >= todayKey() && (
                <Button icon="clock" onClick={() => { setMsg({ a: open, mode: 'reschedule' }); setOpenId(null) }}>
                  แจ้งขอเลื่อนนัด
                </Button>
              )}
            </>
          )
        }
      />

      <Modal
        open={!!msg}
        onClose={() => setMsg(null)}
        title={msg?.mode === 'reschedule' ? 'แจ้งขอเลื่อนนัดหมาย' : 'ส่งข้อความถึงเลขานุการ'}
        footer={
          <>
            <Button variant="secondary" onClick={() => setMsg(null)}>
              ปิด
            </Button>
            <Button disabled={!text.trim()} onClick={submit}>
              ส่ง
            </Button>
          </>
        }
      >
        <p className="mb-3 text-sm text-slate-600">{msg?.a.title}</p>
        <Field label={msg?.mode === 'reschedule' ? 'เหตุผล / หมายเหตุ' : 'ข้อความ'} required>
          <Textarea value={text} onChange={(e) => setText(e.target.value)} autoFocus />
        </Field>
      </Modal>
    </div>
  )
}
