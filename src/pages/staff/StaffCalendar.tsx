import { useState } from 'react'
import AppointmentDetail from '../../components/AppointmentDetail'
import Calendar from '../../components/Calendar'
import { Button, Card, Icon, Modal, PageHeader, StatusBadge, UrgentBadge } from '../../components/ui'
import { LOCATION_LABEL, thaiDate, toMin, todayKey } from '../../data'
import { useStore } from '../../store'
import BookingForm from './BookingForm'

export default function StaffCalendar() {
  const { me, executives, appointments, userById } = useStore()
  const [execId, setExecId] = useState(executives[0]?.id)
  const [slot, setSlot] = useState<{ date: string; start: string } | null>(null)
  const [openId, setOpenId] = useState<string | null>(null)
  if (!me) return null

  const myUpcoming = appointments
    .filter((a) => a.requesterId === me.id && a.kind === 'REQUEST' && a.date >= todayKey() && a.status !== 'CANCELLED' && a.status !== 'REJECTED')
    .sort((a, b) => (a.date === b.date ? toMin(a.start) - toMin(b.start) : a.date.localeCompare(b.date)))
    .slice(0, 5)

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="พื้นที่ทำงานพนักงาน"
        title="ตารางเวลาว่างผู้บริหาร"
        desc="เลือกผู้บริหารจากแถบด้านข้าง แล้วคลิกช่องเวลาว่างบนปฏิทินเพื่อส่งคำขอจองคิว"
      />

      {/* Split Workspace: Calendar + Right Quick Panel */}
      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <div className="min-w-0">
          <Calendar key={execId} execId={execId} viewer={me} onSlot={(date, start) => setSlot({ date, start })} onEvent={setOpenId} />
        </div>

        <aside className="space-y-4">
          {/* Executive selector replaces the duplicate booking card */}
          <section className="rounded-xl border border-[#0d0d0d]/15 bg-[#fffffe] p-4 shadow-sm">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#0d0d0d]">เลือกผู้บริหาร</h3>
              <Icon name="calendar" className="size-4 text-[#f97316]" />
            </div>
            <div role="group" aria-label="Select executive" className="space-y-1.5">
              {executives.map((ex) => {
                const active = execId === ex.id
                const todayCount = appointments.filter((a) => a.execId === ex.id && a.date === todayKey() && a.status === 'APPROVED').length
                return (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => setExecId(ex.id)}
                    aria-pressed={active}
                    className={`flex w-full min-w-0 items-center gap-2.5 rounded-lg border px-2.5 py-2 text-left transition ${
                      active
                        ? 'border-[#f97316]/50 bg-[#fff2e8] shadow-sm'
                        : 'border-transparent bg-[#eff0f3]/60 hover:border-[#0d0d0d]/10 hover:bg-[#eff0f3]'
                    }`}
                  >
                    <span className={`flex size-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${active ? 'bg-[#ff8e3c] text-[#0d0d0d]' : 'bg-white text-[#0d0d0d]'}`}>
                      {ex.name.charAt(ex.name.indexOf('.') + 1)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-bold text-[#0d0d0d]">{ex.name}</span>
                      <span className="block truncate text-[10px] text-[#2a2a2a]/70">{ex.title}</span>
                    </span>
                    <span className="shrink-0 text-right">
                      <span className="block text-xs font-bold tabular-nums text-[#0d0d0d]">{todayCount}</span>
                      <span className="block text-[9px] text-[#2a2a2a]/60">คิววันนี้</span>
                    </span>
                  </button>
                )
              })}
            </div>
          </section>
          {/* Upcoming My Appointments */}
          <Card className="p-4">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#0d0d0d]">คิวที่กำลังจะมาถึงของฉัน</h3>
              <span className="rounded-full bg-[#eff0f3] px-2 py-0.5 text-xs font-bold text-[#d9376e]">{myUpcoming.length}</span>
            </div>
            {myUpcoming.length === 0 ? (
              <div className="rounded-lg bg-[#eff0f3] py-6 text-center text-xs text-[#2a2a2a]/60">ยังไม่มีนัดหมายที่กำลังจะมาถึง</div>
            ) : (
              <ul className="space-y-2.5">
                {myUpcoming.map((a) => (
                  <li key={a.id}>
                    <button
                      type="button"
                      onClick={() => setOpenId(a.id)}
                      className="w-full rounded-lg border border-[#0d0d0d]/15 bg-[#eff0f3]/60 p-3 text-left transition hover:border-[#0d0d0d] hover:bg-[#fff2e8]"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="line-clamp-1 text-xs font-bold text-[#0d0d0d]">{a.title}</span>
                        {a.urgency === 'URGENT' && <UrgentBadge />}
                      </div>
                      <div className="mt-1 text-[11px] text-[#2a2a2a]/75">
                        {thaiDate(a.date)} · {a.start}–{a.end} น.
                      </div>
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <span className="truncate text-[11px] text-[#2a2a2a]/70">
                          {userById(a.execId)?.title} · {LOCATION_LABEL[a.locationType]}
                        </span>
                        <StatusBadge status={a.status} />
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          {/* Guidelines */}
          <Card className="p-4">
            <div className="flex items-center gap-2 text-xs font-bold text-[#0d0d0d]">
              <Icon name="info" className="size-4 text-[#d9376e]" />
              <span>ข้อแนะนำการใช้งาน</span>
            </div>
            <ul className="mt-2 space-y-1.5 text-xs text-[#2a2a2a]/75">
              <li>• นัดหมายของฝ่ายอื่นจะแสดงเป็น “ไม่ว่าง” เพื่อรักษาความเป็นส่วนตัว</li>
              
            </ul>
          </Card>
        </aside>
      </div>

      <Modal open={!!slot} onClose={() => setSlot(null)} title="ส่งคำขอจองคิว" wide>
        {slot && (
          <BookingForm
            initial={{ execId, date: slot.date, start: slot.start, end: `${String(Number(slot.start.slice(0, 2)) + 1).padStart(2, '0')}:00` }}
            onDone={() => setSlot(null)}
          />
        )}
      </Modal>
      <AppointmentDetail appt={appointments.find((a) => a.id === openId) || null} onClose={() => setOpenId(null)} />
    </div>
  )
}

export function StaffBook({ onDone }: { onDone: () => void }) {
  return (
    <>
      <PageHeader eyebrow="คำขอจองคิว" title="ส่งคำขอเข้าพบผู้บริหาร" desc="กรอกข้อมูลให้ครบถ้วน ระบบจะตรวจสอบเวลาว่างให้อัตโนมัติ" />
      <Card className="max-w-3xl p-6">
        <BookingForm onDone={onDone} />
      </Card>
    </>
  )
}
