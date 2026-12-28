import type { ReactNode } from 'react'
import { LOCATION_LABEL, thaiDate, thaiDateTime, type Appointment } from '../data'
import { useStore } from '../store'
import { DeptDot, Icon, Modal, StatusBadge, UrgentBadge } from './ui'

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[120px_1fr] gap-3 py-2 text-sm">
      <dt className="text-[#2a2a2a]/65">{label}</dt>
      <dd className="text-[#0d0d0d]">{children}</dd>
    </div>
  )
}

export default function AppointmentDetail({ appt, onClose, footer, children }: { appt: Appointment | null; onClose: () => void; footer?: ReactNode; children?: ReactNode }) {
  const { userById, deptById, catById } = useStore()
  if (!appt) return null
  const req = userById(appt.requesterId)
  const dept = deptById(appt.deptId)
  const exec = userById(appt.execId)
  return (
    <Modal open onClose={onClose} title="รายละเอียดการนัดหมาย" footer={footer} wide>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <StatusBadge status={appt.status} />
            {appt.urgency === 'URGENT' && <UrgentBadge />}
            {appt.confidential && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#0d0d0d] px-2 py-0.5 text-xs text-white">
                <Icon name="lock" className="size-3" /> ความลับ
              </span>
            )}
            {appt.kind !== 'REQUEST' && <span className="rounded-full bg-[#eff0f3] px-2 py-0.5 text-xs text-[#2a2a2a]">{appt.kind === 'BLOCK' ? 'บล็อกเวลา' : 'ภารกิจ'}</span>}
          </div>
          <h2 className="text-lg font-bold text-[#0d0d0d]">{appt.title}</h2>
        </div>
        <div className="rounded-lg bg-[#eff0f3] px-3 py-2 text-right ring-1 ring-[#0d0d0d]/15">
          <div className="text-sm font-semibold text-[#0d0d0d]">{thaiDate(appt.date, { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' })}</div>
          <div className="text-sm font-semibold text-[#d9376e]">
            {appt.start} – {appt.end} น.
          </div>
        </div>
      </div>

      {appt.execReschedule && (
        <div className="mb-3 flex gap-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-200">
          <Icon name="alert" className="mt-0.5 size-4 shrink-0" />
          <div>
            <b>ผู้บริหารขอเลื่อนนัด</b> — {appt.execReschedule.reason}
          </div>
        </div>
      )}
      {appt.proposal && (
        <div className="mb-3 rounded-lg bg-sky-50 p-3 text-sm text-sky-900 ring-1 ring-sky-200">
          <b>เลขานุการเสนอวันเวลาและสถานที่ใหม่:</b> {thaiDate(appt.proposal.date, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })} {appt.proposal.start}–{appt.proposal.end} น.
          <div className="mt-0.5">
            สถานที่: {LOCATION_LABEL[appt.proposal.locationType]}
            {appt.proposal.locationDetail ? ` (${appt.proposal.locationDetail})` : ''}
          </div>
          {appt.proposal.note && <div className="mt-1 text-sky-800">หมายเหตุ: {appt.proposal.note}</div>}
        </div>
      )}
      {appt.reason && (appt.status === 'REJECTED' || appt.status === 'CANCELLED') && (
        <div className="mb-3 rounded-lg bg-rose-50 p-3 text-sm text-rose-900 ring-1 ring-rose-200">
          <b>เหตุผล:</b> {appt.reason}
        </div>
      )}

      <dl className="divide-y divide-[#0d0d0d]/10">
        <Row label="ผู้บริหาร">
          {exec?.name} <span className="text-[#2a2a2a]/65">({exec?.title})</span>
        </Row>
        <Row label="ผู้จอง">
          {req?.name}
          <span className="ml-2 inline-flex items-center gap-1.5 text-[#2a2a2a]/80">
            <DeptDot color={dept?.color} /> {dept?.name}
          </span>
        </Row>
        {appt.kind === 'REQUEST' && (
          <Row label="หมวดหมู่">
            {catById(appt.categoryId)?.name}
            {appt.categoryDetail ? ` — ${appt.categoryDetail}` : ''}
          </Row>
        )}
        <Row label="วัตถุประสงค์">{appt.detail || <span className="text-[#2a2a2a]/40">—</span>}</Row>
        <Row label="สถานที่/ช่องทาง">
          {LOCATION_LABEL[appt.locationType]}
          {appt.locationDetail && (
            <div className="text-[#2a2a2a]/80">
              {appt.locationType === 'ONLINE' ? (
                <a className="text-[#d9376e] underline" href={appt.locationDetail} target="_blank" rel="noreferrer">
                  {appt.locationDetail}
                </a>
              ) : (
                appt.locationDetail
              )}
            </div>
          )}
        </Row>
        {appt.kind === 'REQUEST' && (
          <Row label="จำนวนผู้เข้าร่วม">{appt.attendeeCount ?? appt.external?.count ?? 1} คน</Row>
        )}
        {appt.external && (
          <Row label="ผู้เข้าพบภายนอก">
            {appt.external.name} · {appt.external.org} · {appt.external.count} คน
          </Row>
        )}
        <Row label="เอกสารประกอบ">
          {appt.files.length ? (
            <div className="flex flex-wrap gap-2">
              {appt.files.map((f) => (
                <span key={f} className="inline-flex items-center gap-1.5 rounded-md bg-[#eff0f3] px-2 py-1 text-xs text-[#0d0d0d] ring-1 ring-[#0d0d0d]/15">
                  <Icon name="file" className="size-3.5" /> {f}
                </span>
              ))}
            </div>
          ) : (
            <span className="text-[#2a2a2a]/40">ไม่มี</span>
          )}
        </Row>
      </dl>

      {children}

      {appt.notes.length > 0 && (
        <section className="mt-5">
          <h4 className="mb-2 text-sm font-semibold text-[#0d0d0d]">ข้อความ / บันทึกการติดต่อ</h4>
          <ul className="space-y-2">
            {appt.notes.map((n, i) => (
              <li key={i} className="rounded-lg bg-[#eff0f3] p-3 text-sm text-[#2a2a2a] ring-1 ring-[#0d0d0d]/15">
                <div className="text-xs text-[#2a2a2a]/60">
                  {n.by} · {thaiDateTime(n.at)}
                </div>
                {n.text}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-5">
        <h4 className="mb-2 text-sm font-semibold text-[#0d0d0d]">ประวัติการดำเนินงาน</h4>
        <ol className="relative ml-1.5 space-y-3 border-l border-[#0d0d0d]/20 pl-4">
          {appt.history.map((h, i) => (
            <li key={i} className="relative text-sm">
              <span className="absolute top-1.5 -left-[21px] size-2.5 rounded-full border-2 border-[#fffffe] bg-[#ff8e3c]" />
              <div className="text-stone-800">
                <b className="font-medium">{h.action}</b> <span className="text-stone-500">โดย {h.by}</span>
              </div>
              {h.note && <div className="text-stone-600">{h.note}</div>}
              <div className="text-xs text-stone-400">{thaiDateTime(h.at)}</div>
            </li>
          ))}
        </ol>
      </section>
    </Modal>
  )
}
