import { useEffect, useMemo, useState } from 'react'
import { Button, Card, DeptDot, Empty, Field, Icon, Input, Modal, PageHeader, Segmented, Select, StatusBadge, Textarea, UrgentBadge } from '../../components/ui'
import { LOCATION_LABEL, overlaps, thaiDate, toMin, type Appointment, type LocationType } from '../../data'
import { useStore } from '../../store'

type Tab = 'TODO' | 'PENDING' | 'RESCHEDULE' | 'APPROVED' | 'ALL'
type Action = 'reject' | 'propose' | 'cancel'

export default function Requests() {
  const store = useStore()
  const { appointments, departments, userById, deptById, catById, routines } = store
  const [tab, setTab] = useState<Tab>('TODO')
  const [q, setQ] = useState('')
  const [dept, setDept] = useState('')
  const [urg, setUrg] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [action, setAction] = useState<{ a: Appointment; type: Action } | null>(null)

  const reqs = appointments.filter((a) => a.kind === 'REQUEST')
  const needsAction = (a: Appointment) => a.status === 'PENDING' || !!a.execReschedule
  const list = useMemo(
    () =>
      reqs
        .filter((a) => (tab === 'TODO' ? needsAction(a) : tab === 'ALL' ? true : a.status === tab))
        .filter((a) => !dept || a.deptId === dept)
        .filter((a) => !urg || a.urgency === urg)
        .filter((a) => !q || `${a.title} ${userById(a.requesterId)?.name}`.includes(q))
        .sort((a, b) => (a.urgency === b.urgency ? (a.date < b.date ? -1 : 1) : a.urgency === 'URGENT' ? -1 : 1)),
    [reqs, tab, dept, urg, q, userById],
  )

  useEffect(() => {
    if (list.length > 0 && !list.some((a) => a.id === selectedId)) {
      setSelectedId(list[0].id)
    } else if (list.length === 0) {
      setSelectedId(null)
    }
  }, [list, selectedId])

  const conflictsOf = (a: Appointment) => {
    const wd = ((new Date(a.date + 'T00:00').getDay() + 6) % 7) + 1
    const c = appointments.filter((x) => x.id !== a.id && x.execId === a.execId && x.status === 'APPROVED' && overlaps(x, a)).map((x) => x.title)
    routines.filter((r) => r.execId === a.execId && r.weekday === wd && overlaps({ ...r, date: a.date }, a)).forEach((r) => c.push(r.title))
    return c
  }

  const stats: { label: string; value: number; tone: string; targetTab?: Tab }[] = [
    { label: 'รอพิจารณา', value: reqs.filter((a) => a.status === 'PENDING').length, tone: 'text-[#ff8e3c]', targetTab: 'PENDING' },
    { label: 'ด่วน (รอพิจารณา)', value: reqs.filter((a) => a.status === 'PENDING' && a.urgency === 'URGENT').length, tone: 'text-[#d9376e]', targetTab: 'TODO' },
    { label: 'ผู้บริหารขอเลื่อน', value: reqs.filter((a) => a.execReschedule).length, tone: 'text-amber-600', targetTab: 'TODO' },
    { label: 'รอผู้จองยืนยัน', value: reqs.filter((a) => a.status === 'RESCHEDULE').length, tone: 'text-sky-600', targetTab: 'RESCHEDULE' },
  ]

  const selected = list.find((a) => a.id === selectedId) || null

  const renderActions = (a: Appointment) => {
    const conflicts = conflictsOf(a)
    const blockReason = conflicts.length ? 'มีตารางทับซ้อน' : ''
    return (
      <>
        {a.status === 'PENDING' && (
          <Button variant="success" icon="check" disabled={!!blockReason} title={blockReason} onClick={() => store.approve(a)}>
            อนุมัติคำขอ
          </Button>
        )}
        {(a.status === 'PENDING' || a.status === 'APPROVED') && (
          <Button variant="secondary" icon="clock" onClick={() => setAction({ a, type: 'propose' })}>
            เสนอเวลา/สถานที่ใหม่
          </Button>
        )}
        {a.status === 'PENDING' && (
          <Button variant="secondary" onClick={() => setAction({ a, type: 'reject' })}>
            ปฏิเสธ
          </Button>
        )}
        {(a.status === 'APPROVED' || a.status === 'RESCHEDULE') && (
          <Button variant="danger" onClick={() => setAction({ a, type: 'cancel' })}>
            ยกเลิกนัด
          </Button>
        )}
      </>
    )
  }

  return (
    <div className="space-y-5">
      <PageHeader eyebrow="ศูนย์คัดกรองคำขอ" title="คำขอจองคิวทั้งหมด" desc="เลือกรายการทางซ้ายเพื่อตรวจสอบตารางชน เสนอวันเวลา/สถานที่ และอนุมัติในหน้าเดียว" />

      {/* Clickable 4-Metric Strip */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {stats.map((s) => (
          <button
            key={s.label}
            type="button"
            onClick={() => s.targetTab && setTab(s.targetTab)}
            className="rounded-xl border border-[#0d0d0d]/20 bg-[#fffffe] p-4 text-left transition hover:border-[#0d0d0d] hover:shadow-[2px_2px_0_#0d0d0d]"
          >
            <div className={`text-3xl font-bold tabular-nums ${s.tone}`}>{s.value}</div>
            <div className="mt-1 text-xs font-semibold text-[#2a2a2a]/80">{s.label}</div>
          </button>
        ))}
      </div>

      {/* Filter Toolbar */}
      <Card className="flex flex-wrap items-center gap-3 p-3">
        <div className="overflow-x-auto">
          <Segmented
            value={tab}
            onChange={setTab}
            options={[
              { value: 'TODO', label: 'ต้องดำเนินการ' },
              { value: 'PENDING', label: 'รออนุมัติ' },
              { value: 'RESCHEDULE', label: 'เสนอเลื่อน' },
              { value: 'APPROVED', label: 'อนุมัติแล้ว' },
              { value: 'ALL', label: 'ทั้งหมด' },
            ]}
          />
        </div>
        <div className="relative ml-auto">
          <Icon name="search" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ค้นหาหัวข้อ / ผู้จอง" className="w-52 pl-9" />
        </div>
        <Select value={dept} onChange={(e) => setDept(e.target.value)} className="w-44">
          <option value="">ทุกฝ่ายงาน</option>
          {departments.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </Select>
        <Select value={urg} onChange={(e) => setUrg(e.target.value)} className="w-32">
          <option value="">ทุกระดับ</option>
          <option value="URGENT">ด่วน</option>
          <option value="NORMAL">ปกติ</option>
        </Select>
      </Card>

      {/* Split-Pane Triage Workspace */}
      <div className="grid gap-6 lg:grid-cols-[420px_1fr]">
        {/* Left: Scrollable Queue */}
        <Card className="overflow-hidden">
          {list.length === 0 ? (
            <Empty text="ไม่มีรายการที่ต้องดำเนินการ" />
          ) : (
            <ul className="max-h-[680px] divide-y divide-[#0d0d0d]/10 overflow-y-auto">
              {list.map((a) => {
                const conflicts = a.status === 'PENDING' ? conflictsOf(a) : []
                const isSelected = selected?.id === a.id
                return (
                  <li key={a.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(a.id)}
                      className={`w-full px-4 py-3.5 text-left transition ${
                        isSelected
                          ? 'bg-[#fff2e8] ring-2 ring-inset ring-[#0d0d0d]'
                          : needsAction(a)
                            ? 'bg-[#ff8e3c]/5 hover:bg-[#eff0f3]'
                            : 'hover:bg-[#eff0f3]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2">
                          {needsAction(a) && <span className="size-2 shrink-0 rounded-full bg-[#ff8e3c]" title="ยังไม่ได้พิจารณา" />}
                          <span className="truncate text-sm font-bold text-[#0d0d0d]">{a.title}</span>
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          {a.urgency === 'URGENT' && <UrgentBadge />}
                          <StatusBadge status={a.status} />
                        </div>
                      </div>

                      <div className="mt-1.5 flex items-center justify-between gap-2 text-xs text-[#2a2a2a]/70">
                        <span className="flex items-center gap-1.5 truncate">
                          <DeptDot color={deptById(a.deptId)?.color} className="size-2" />
                          <span className="truncate">{userById(a.requesterId)?.name}</span>
                        </span>
                        <span className="shrink-0 tabular-nums">
                          {thaiDate(a.date)} · {a.start}–{a.end}
                        </span>
                      </div>

                      {(a.execReschedule || conflicts.length > 0) && (
                        <div className="mt-2 flex flex-wrap gap-1.5 text-[11px]">
                          {a.execReschedule && <span className="rounded bg-amber-100 px-1.5 py-0.5 font-medium text-amber-900">ผู้บริหารขอเลื่อน</span>}
                          {conflicts.length > 0 && <span className="rounded bg-rose-100 px-1.5 py-0.5 font-medium text-rose-800">เวลาชน: {conflicts.join(', ')}</span>}
                        </div>
                      )}
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </Card>

        {/* Right: Sticky Inspector & Decision Panel */}
        <aside className="lg:sticky lg:top-6 lg:self-start">
          {selected ? (
            <Card className="p-6">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#0d0d0d]/15 pb-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={selected.status} />
                    {selected.urgency === 'URGENT' && <UrgentBadge />}
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#eff0f3] px-2.5 py-0.5 text-xs text-[#2a2a2a]">
                      <DeptDot color={deptById(selected.deptId)?.color} className="size-2" />
                      {deptById(selected.deptId)?.name}
                    </span>
                  </div>
                  <h2 className="mt-2.5 text-xl font-bold text-[#0d0d0d]">{selected.title}</h2>
                  <p className="mt-0.5 text-xs text-[#2a2a2a]/70">
                    ผู้ขอเข้าพบ: <b className="text-[#0d0d0d]">{userById(selected.requesterId)?.name}</b> · ผู้บริหาร:{' '}
                    <b className="text-[#0d0d0d]">{userById(selected.execId)?.name}</b>
                  </p>
                </div>
                <div className="rounded-xl bg-[#eff0f3] px-3.5 py-2 text-right ring-1 ring-[#0d0d0d]/15">
                  <div className="text-xs text-[#2a2a2a]/70">{thaiDate(selected.date)}</div>
                  <div className="text-base font-bold text-[#d9376e] tabular-nums">
                    {selected.start}–{selected.end} น.
                  </div>
                </div>
              </div>

              {/* Alerts */}
              {selected.execReschedule && (
                <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-sm text-amber-950">
                  <b>ผู้บริหารแจ้งขอเลื่อนนัด:</b> {selected.execReschedule.reason}
                </div>
              )}

              {selected.status === 'RESCHEDULE' && selected.proposal && (
                <div className="mt-4 rounded-xl border border-sky-200 bg-sky-50 p-3.5 text-sm text-sky-950">
                  <div className="font-bold text-sky-900">ข้อเสนอที่ส่งให้ผู้จอง (รอผู้จองยืนยัน)</div>
                  <div className="mt-1">
                    วันเวลา: {thaiDate(selected.proposal.date)} · {selected.proposal.start}–{selected.proposal.end} น.
                  </div>
                  <div>
                    สถานที่: {LOCATION_LABEL[selected.proposal.locationType]}
                    {selected.proposal.locationDetail ? ` (${selected.proposal.locationDetail})` : ''}
                  </div>
                  {selected.proposal.note && <div className="mt-1 text-xs text-sky-800">หมายเหตุ: {selected.proposal.note}</div>}
                </div>
              )}

              {/* Details */}
              <div className="mt-4 grid gap-3 rounded-xl bg-[#eff0f3] p-4 text-sm sm:grid-cols-2">
                <div>
                  <span className="text-xs text-[#2a2a2a]/60">สถานที่ / ช่องทาง</span>
                  <div className="font-semibold text-[#0d0d0d]">
                    {LOCATION_LABEL[selected.locationType]}
                    {selected.locationDetail ? ` · ${selected.locationDetail}` : ''}
                  </div>
                </div>
                <div>
                  <span className="text-xs text-[#2a2a2a]/60">จำนวนผู้เข้าร่วม</span>
                  <div className="font-semibold text-[#0d0d0d]">{selected.attendeeCount ?? selected.external?.count ?? 1} คน</div>
                </div>
                <div>
                  <span className="text-xs text-[#2a2a2a]/60">หมวดหมู่</span>
                  <div className="font-semibold text-[#0d0d0d]">
                    {catById(selected.categoryId)?.name}
                    {selected.categoryDetail ? ` — ${selected.categoryDetail}` : ''}
                  </div>
                </div>
                <div>
                  <span className="text-xs text-[#2a2a2a]/60">เอกสารแนบ</span>
                  <div className="font-semibold text-[#0d0d0d]">{selected.files.length ? selected.files.join(', ') : 'ไม่มีเอกสารแนบ'}</div>
                </div>
                {selected.detail && (
                  <div className="sm:col-span-2">
                    <span className="text-xs text-[#2a2a2a]/60">รายละเอียดเพิ่มเติม</span>
                    <p className="mt-0.5 text-[#2a2a2a]">{selected.detail}</p>
                  </div>
                )}
              </div>

              {/* Same-Day Schedule Check */}
              <ExecDay a={selected} conflicts={conflictsOf(selected)} />

              {selected.notes.length > 0 && (
                <div className="mt-4 space-y-2">
                  <h4 className="text-xs font-bold tracking-wider text-[#d9376e] uppercase">ข้อความ / การติดต่อเพิ่มเติม</h4>
                  {selected.notes.map((n, i) => (
                    <div key={i} className="rounded-lg border border-[#0d0d0d]/15 bg-[#fff2e8] p-3 text-xs text-[#2a2a2a]">
                      <div className="font-semibold text-[#0d0d0d]">{n.by}</div>
                      <div className="mt-0.5">{n.text}</div>
                    </div>
                  ))}
                </div>
              )}

              {/* Action Bar */}
              <div className="mt-5 flex flex-wrap gap-2 border-t border-[#0d0d0d]/15 pt-4">{renderActions(selected)}</div>
            </Card>
          ) : (
            <Card className="p-10 text-center text-sm text-[#2a2a2a]/50">เลือกรายการคำขอทางซ้ายเพื่อตรวจสอบและดำเนินการ</Card>
          )}
        </aside>
      </div>

      {action && <ActionModal key={action.a.id + action.type} {...action} onClose={() => setAction(null)} />}
    </div>
  )
}

function ExecDay({ a, conflicts }: { a: Appointment; conflicts: string[] }) {
  const { appointments, routines, userById } = useStore()
  const wd = ((new Date(a.date + 'T00:00').getDay() + 6) % 7) + 1
  const items = [
    ...appointments
      .filter((x) => x.execId === a.execId && x.date === a.date && x.id !== a.id && (x.status === 'APPROVED' || x.status === 'PENDING'))
      .map((x) => ({ s: x.start, e: x.end, t: x.title, p: x.status === 'PENDING' })),
    ...routines.filter((r) => r.execId === a.execId && r.weekday === wd).map((r) => ({ s: r.start, e: r.end, t: r.title, p: false })),
  ].sort((x, y) => toMin(x.s) - toMin(y.s))
  return (
    <section className="mt-4 rounded-xl border border-[#0d0d0d]/15 bg-[#eff0f3] p-4">
      <h4 className="mb-2 text-xs font-bold tracking-wider text-[#0d0d0d] uppercase">ตารางของ {userById(a.execId)?.title} ในวันเดียวกัน</h4>
      {conflicts.length > 0 && <p className="mb-2 text-xs font-semibold text-[#d9376e]">พบช่วงเวลาทับซ้อน — ไม่สามารถอนุมัติได้จนกว่าจะเสนอเวลาใหม่</p>}
      {items.length === 0 ? (
        <p className="text-xs text-[#2a2a2a]/60">ไม่มีรายการอื่นในวันนี้</p>
      ) : (
        <ul className="space-y-1.5 text-xs">
          {items.map((i, k) => (
            <li key={k} className="flex gap-3">
              <span className="w-24 shrink-0 text-[#2a2a2a]/70 tabular-nums">
                {i.s}–{i.e}
              </span>
              <span className="text-[#0d0d0d]">
                {i.t} {i.p && <span className="font-medium text-[#d9376e]">(รออนุมัติ)</span>}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function ActionModal({ a, type, onClose }: { a: Appointment; type: Action; onClose: () => void }) {
  const store = useStore()
  const [text, setText] = useState('')
  const [p, setP] = useState({
    date: a.date,
    start: a.start,
    end: a.end,
    locationType: a.locationType as LocationType,
    locationDetail: a.locationDetail || '',
  })
  const titles: Record<Action, string> = {
    reject: 'ปฏิเสธคำขอ',
    propose: 'เสนอวันเวลาและสถานที่ใหม่',
    cancel: 'ยกเลิกการนัดหมาย',
  }
  const needsLocationDetail = p.locationType === 'OFFSITE' || p.locationType === 'ONLINE'
  const valid =
    type === 'propose'
      ? toMin(p.end) > toMin(p.start) && (!needsLocationDetail || !!p.locationDetail.trim())
      : !!text.trim()
  const submit = () => {
    if (type === 'reject') store.reject(a, text)
    if (type === 'propose') {
      store.propose(a, {
        date: p.date,
        start: p.start,
        end: p.end,
        locationType: p.locationType,
        locationDetail: p.locationType === 'OFFICE' ? undefined : p.locationDetail.trim() || undefined,
        note: text,
      })
    }
    if (type === 'cancel') store.cancel(a, text)
    onClose()
  }
  return (
    <Modal
      open
      onClose={onClose}
      title={titles[type]}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            ปิด
          </Button>
          <Button variant={type === 'reject' || type === 'cancel' ? 'danger' : 'primary'} disabled={!valid} onClick={submit}>
            ยืนยัน
          </Button>
        </>
      }
    >
      <p className="mb-4 text-sm text-slate-600">
        {a.title} · {thaiDate(a.date)} {a.start}–{a.end} น.
      </p>
      <div className="space-y-4">
        {type === 'propose' && (
          <>
            <div className="grid grid-cols-3 gap-3">
              <Field label="วันที่ใหม่">
                <Input type="date" value={p.date} onChange={(e) => setP({ ...p, date: e.target.value })} />
              </Field>
              <Field label="เริ่ม">
                <Input type="time" value={p.start} onChange={(e) => setP({ ...p, start: e.target.value })} />
              </Field>
              <Field label="สิ้นสุด">
                <Input type="time" value={p.end} onChange={(e) => setP({ ...p, end: e.target.value })} />
              </Field>
            </div>
            <Field label="สถานที่ / ช่องทางใหม่">
              <Select
                value={p.locationType}
                onChange={(e) => {
                  const next = e.target.value as LocationType
                  setP({ ...p, locationType: next, locationDetail: next === 'OFFICE' ? '' : p.locationDetail })
                }}
              >
                {(Object.keys(LOCATION_LABEL) as LocationType[]).map((k) => (
                  <option key={k} value={k}>
                    {LOCATION_LABEL[k]}
                  </option>
                ))}
              </Select>
            </Field>
            {p.locationType !== 'OFFICE' && (
              <Field
                label={p.locationType === 'ONLINE' ? 'ลิงก์การประชุม' : p.locationType === 'OFFSITE' ? 'รายละเอียดสถานที่' : 'ห้องประชุม'}
                required={needsLocationDetail}
              >
                <Input
                  value={p.locationDetail}
                  onChange={(e) => setP({ ...p, locationDetail: e.target.value })}
                  placeholder={
                    p.locationType === 'ONLINE'
                      ? 'https://'
                      : p.locationType === 'OFFSITE'
                        ? 'ชื่อสถานที่และที่อยู่'
                        : 'เช่น ห้องประชุม 3 อาคาร A'
                  }
                />
              </Field>
            )}
          </>
        )}
        <Field
          label={{ reject: 'เหตุผลการปฏิเสธ', propose: 'หมายเหตุถึงผู้จอง', cancel: 'เหตุผลการยกเลิก' }[type]}
          required={type !== 'propose'}
        >
          <Textarea value={text} onChange={(e) => setText(e.target.value)} />
        </Field>
      </div>
    </Modal>
  )
}
