import { useEffect, useState } from 'react'
import { Button, Card, Empty, Field, Icon, Modal, PageHeader, Segmented, StatusBadge, Textarea, UrgentBadge } from '../../components/ui'
import { LOCATION_LABEL, STATUS_LABEL, canStaffCancel, fromKey, thaiDate, todayKey, type Appointment, type Status } from '../../data'
import { useStore } from '../../store'
import BookingForm from './BookingForm'

export default function MyAppointments() {
  const { me, appointments, userById, catById, cancel, acceptProposal, declineProposal, addNote } = useStore()
  const [filter, setFilter] = useState<'ALL' | Status>('ALL')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [reasonFor, setReasonFor] = useState<{ a: Appointment; mode: 'cancel' | 'decline' | 'message' } | null>(null)
  const [reason, setReason] = useState('')
  const [editing, setEditing] = useState<Appointment | null>(null)

  const mine = appointments.filter((a) => a.requesterId === me?.id && a.kind === 'REQUEST').sort((a, b) => (a.date < b.date ? 1 : -1))
  const list = filter === 'ALL' ? mine : mine.filter((a) => a.status === filter)

  useEffect(() => {
    if (list.length > 0 && !list.some((a) => a.id === selectedId)) {
      setSelectedId(list[0].id)
    } else if (list.length === 0) {
      setSelectedId(null)
    }
  }, [filter, list, selectedId])

  const selected = list.find((a) => a.id === selectedId) || null
  const canCancel = canStaffCancel
  const cancelLocked = (a: Appointment) => (a.status === 'PENDING' || a.status === 'APPROVED') && a.date === todayKey()
  const counts = (s: Status) => mine.filter((a) => a.status === s).length

  const actionsFor = (a: Appointment) => (
    <>
      {a.status === 'RESCHEDULE' && a.proposal && (
        <>
          <Button variant="success" icon="check" onClick={() => acceptProposal(a)}>
            ยืนยันวันเวลา/สถานที่ใหม่
          </Button>
          <Button variant="secondary" icon="edit" onClick={() => setEditing(a)}>
            แก้ไข/ส่งคำขอใหม่
          </Button>
          <Button variant="ghost" onClick={() => setReasonFor({ a, mode: 'decline' })}>
            ไม่ยอมรับ
          </Button>
        </>
      )}
      {a.status === 'APPROVED' && (
        <Button variant="secondary" icon="message" onClick={() => setReasonFor({ a, mode: 'message' })}>
          ส่งข้อความถึงเลขานุการ
        </Button>
      )}
      {canCancel(a) && (
        <Button variant="danger" icon="ban" onClick={() => setReasonFor({ a, mode: 'cancel' })}>
          ยกเลิกคำขอ
        </Button>
      )}
      {cancelLocked(a) && (
        <span className="text-xs text-slate-500" title="ยกเลิกได้ถึงวันก่อนวันนัดเท่านั้น">
          ยกเลิกในวันนัดไม่ได้ — กดส่งข้อความถึงเลขานุการเพื่อขอยกเลิก
        </span>
      )}
    </>
  )

  const kpis: { key: 'ALL' | Status; label: string; count: number; tone: string }[] = [
    { key: 'ALL', label: 'คำขอทั้งหมด', count: mine.length, tone: 'text-sp-ink' },
    { key: 'PENDING', label: 'รออนุมัติ', count: counts('PENDING'), tone: 'text-amber-700' },
    { key: 'RESCHEDULE', label: 'เสนอเลื่อนนัด', count: counts('RESCHEDULE'), tone: 'text-sky-700' },
    { key: 'APPROVED', label: 'อนุมัติแล้ว', count: counts('APPROVED'), tone: 'text-emerald-700' },
  ]

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="ติดตามสถานะ"
        title="คำขอจองคิวของฉัน"
        desc="คลิกเลือกรายการทางซ้ายเพื่อดูรายละเอียดและจัดการคำขอได้ทันทีทางขวา"
      />

      {/* Interactive KPI Filter Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {kpis.map((k) => {
          const active = filter === k.key
          return (
            <button
              key={k.key}
              type="button"
              onClick={() => setFilter(k.key)}
              className={`rounded-xl border p-4 text-left transition ${
                active
                  ? 'border-[#0d0d0d] bg-[#fff2e8] shadow-[3px_3px_0_#0d0d0d]'
                  : 'border-[#0d0d0d]/20 bg-[#fffffe] hover:border-[#0d0d0d]'
              }`}
            >
              <div className={`text-2xl font-bold tabular-nums ${active ? 'text-[#d9376e]' : 'text-[#0d0d0d]'}`}>{k.count}</div>
              <div className="mt-1 text-xs font-semibold text-[#2a2a2a]/80">{k.label}</div>
            </button>
          )
        })}
      </div>

      {mine.some((a) => a.status === 'RESCHEDULE') && (
        <div className="flex items-center gap-3 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-900">
          <Icon name="clock" className="size-5 shrink-0 text-sky-600" />
          <div>
            มี <b>{counts('RESCHEDULE')}</b> คำขอที่เลขานุการเสนอวันเวลาและสถานที่ใหม่ — กรุณาตรวจสอบและยืนยัน
          </div>
        </div>
      )}

      {/* Secondary filter for Rejected / Cancelled */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="overflow-x-auto">
          <Segmented
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'ALL', label: `ทั้งหมด (${mine.length})` },
              ...(['PENDING', 'APPROVED', 'RESCHEDULE', 'REJECTED', 'CANCELLED'] as Status[]).map((s) => ({
                value: s,
                label: `${STATUS_LABEL[s]} (${counts(s)})`,
              })),
            ]}
          />
        </div>
        <span className="text-xs text-slate-500">เงื่อนไข: ยกเลิกคำขอได้ถึงวันก่อนวันนัดเท่านั้น</span>
      </div>

      {/* Master-Detail Split Layout */}
      <div className="grid gap-6 lg:grid-cols-[1fr_420px]">
        {/* Left: Request List */}
        <Card className="overflow-hidden">
          {list.length === 0 ? (
            <Empty text="ไม่มีรายการในหมวดหมู่นี้" />
          ) : (
            <ul className="divide-y divide-[#0d0d0d]/10">
              {list.map((a) => {
                const isSelected = selected?.id === a.id
                return (
                  <li key={a.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(a.id)}
                      className={`flex w-full items-center gap-4 px-5 py-4 text-left transition ${
                        isSelected ? 'bg-[#fff2e8] ring-1 ring-inset ring-[#0d0d0d]' : 'hover:bg-[#eff0f3]/70'
                      }`}
                    >
                      <div
                        className={`flex w-14 shrink-0 flex-col items-center justify-center rounded-xl py-2 ${
                          isSelected ? 'bg-[#ff8e3c] text-[#0d0d0d] ring-1 ring-[#0d0d0d]' : 'bg-[#eff0f3] text-[#0d0d0d]'
                        }`}
                      >
                        <span className="text-xl leading-none font-bold">{fromKey(a.date).getDate()}</span>
                        <span className={`mt-0.5 text-[10px] ${isSelected ? 'text-[#0d0d0d]/80' : 'text-[#2a2a2a]/65'}`}>
                          {thaiDate(a.date, { month: 'short' })}
                        </span>
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="truncate font-bold text-[#0d0d0d]">{a.title}</span>
                          {a.urgency === 'URGENT' && <UrgentBadge />}
                        </div>
                        <div className="mt-1 text-xs text-[#2a2a2a]/75">
                          {a.start}–{a.end} น. · {userById(a.execId)?.name}
                        </div>
                        {a.status === 'RESCHEDULE' && a.proposal && (
                          <div className="mt-1 text-xs font-semibold text-[#d9376e]">
                            เสนอใหม่: {thaiDate(a.proposal.date)} {a.proposal.start}–{a.proposal.end} น. · {LOCATION_LABEL[a.proposal.locationType]}
                            {a.proposal.locationDetail ? ` (${a.proposal.locationDetail})` : ''}
                          </div>
                        )}
                      </div>

                      <div className="shrink-0">
                        <StatusBadge status={a.status} />
                      </div>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </Card>

        {/* Right: Sticky Inspector Panel */}
        <aside className="lg:sticky lg:top-6 lg:self-start">
          {selected ? (
            <Card className="p-5">
              <div className="flex items-start justify-between gap-3 border-b border-[#0d0d0d]/15 pb-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={selected.status} />
                    {selected.urgency === 'URGENT' && <UrgentBadge />}
                  </div>
                  <h3 className="mt-2 text-lg font-bold text-[#0d0d0d]">{selected.title}</h3>
                </div>
              </div>

              {selected.status === 'RESCHEDULE' && selected.proposal && (
                <div className="mt-4 rounded-xl border border-[#0d0d0d]/20 bg-[#fff2e8] p-3.5 text-sm text-[#0d0d0d]">
                  <div className="font-bold text-[#d9376e]">เลขานุการเสนอวันเวลาและสถานที่ใหม่</div>
                  <div className="mt-1">
                    วันเวลา: {thaiDate(selected.proposal.date)} · {selected.proposal.start}–{selected.proposal.end} น.
                  </div>
                  <div>
                    สถานที่: {LOCATION_LABEL[selected.proposal.locationType]}
                    {selected.proposal.locationDetail ? ` (${selected.proposal.locationDetail})` : ''}
                  </div>
                  {selected.proposal.note && <div className="mt-1 text-xs text-[#2a2a2a]">หมายเหตุ: {selected.proposal.note}</div>}
                </div>
              )}

              <dl className="mt-4 space-y-3 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-[#2a2a2a]/65">ผู้บริหาร</dt>
                  <dd className="font-semibold text-[#0d0d0d]">{userById(selected.execId)?.name}</dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-[#2a2a2a]/65">วันเวลา</dt>
                  <dd className="font-semibold text-[#d9376e]">
                    {thaiDate(selected.date)} · {selected.start}–{selected.end} น.
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-[#2a2a2a]/65">สถานที่ / ช่องทาง</dt>
                  <dd className="font-semibold text-[#0d0d0d]">
                    {LOCATION_LABEL[selected.locationType]}
                    {selected.locationDetail ? ` (${selected.locationDetail})` : ''}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-[#2a2a2a]/65">หมวดหมู่</dt>
                  <dd className="font-semibold text-[#0d0d0d]">
                    {catById(selected.categoryId)?.name}
                    {selected.categoryDetail ? ` — ${selected.categoryDetail}` : ''}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-[#2a2a2a]/65">จำนวนผู้เข้าร่วม</dt>
                  <dd className="font-semibold text-[#0d0d0d]">{selected.attendeeCount ?? selected.external?.count ?? 1} คน</dd>
                </div>
              </dl>

              {selected.detail && (
                <div className="mt-4 rounded-lg bg-[#eff0f3] p-3 text-xs leading-relaxed text-[#2a2a2a]">
                  {selected.detail}
                </div>
              )}

              {selected.reason && (
                <div className="mt-3 rounded-lg border border-[#d9376e]/40 bg-[#d9376e]/10 p-3 text-xs text-[#d9376e]">
                  <b>เหตุผล:</b> {selected.reason}
                </div>
              )}

              {selected.notes.length > 0 && (
                <div className="mt-3 space-y-1.5">
                  <div className="text-xs font-bold text-[#0d0d0d]">ข้อความถึงเลขานุการ</div>
                  {selected.notes.map((n, i) => (
                    <div key={i} className="rounded-lg bg-[#eff0f3] px-3 py-2 text-xs text-[#2a2a2a]">
                      <span className="font-semibold text-[#0d0d0d]">{n.by}:</span> {n.text}
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-5 flex flex-wrap gap-2 border-t border-[#0d0d0d]/15 pt-4">{actionsFor(selected)}</div>
            </Card>
          ) : (
            <Card className="p-8 text-center text-sm text-[#2a2a2a]/50">เลือกรายการทางซ้ายเพื่อดูรายละเอียด</Card>
          )}
        </aside>
      </div>

      <Modal
        open={!!reasonFor}
        onClose={() => setReasonFor(null)}
        title={
          reasonFor?.mode === 'cancel'
            ? 'ยกเลิกคำขอจองคิว'
            : reasonFor?.mode === 'message'
              ? 'ส่งข้อความถึงเลขานุการ'
              : 'ไม่ยอมรับวันเวลาและสถานที่ใหม่'
        }
        footer={
          <>
            <Button variant="secondary" onClick={() => setReasonFor(null)}>
              ปิด
            </Button>
            <Button
              variant={reasonFor?.mode === 'message' ? 'primary' : 'danger'}
              disabled={!reason.trim()}
              onClick={() => {
                if (!reasonFor) return
                if (reasonFor.mode === 'cancel') cancel(reasonFor.a, reason)
                else if (reasonFor.mode === 'message') addNote(reasonFor.a, reason)
                else declineProposal(reasonFor.a, reason)
                setReason('')
                setReasonFor(null)
              }}
            >
              {reasonFor?.mode === 'message' ? 'ส่งข้อความ' : 'ยืนยัน'}
            </Button>
          </>
        }
      >
        <Field label={reasonFor?.mode === 'message' ? 'ข้อความถึงเลขานุการ' : 'เหตุผล'} required>
          <Textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder={
              reasonFor?.mode === 'message'
                ? 'เช่น ขอยกเลิกนัดหมายเนื่องจากติดภารกิจด่วน / แจ้งรายละเอียดเพิ่มเติม...'
                : 'ระบุเหตุผล...'
            }
          />
        </Field>
      </Modal>

      <Modal open={!!editing} onClose={() => setEditing(null)} title="แก้ไขและส่งคำขอใหม่" wide>
        {editing && <BookingForm editing={editing} onDone={() => setEditing(null)} />}
      </Modal>
    </div>
  )
}
