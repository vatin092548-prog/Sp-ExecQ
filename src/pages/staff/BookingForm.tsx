import { useMemo, useState } from 'react'
import { LOCATION_LABEL, overlaps, resolveWorkHours, routineAppliesToDate, thaiDate, toMin, todayKey, type Appointment, type LocationType } from '../../data'
import { useStore } from '../../store'
import { Button, Field, Icon, Input, Select, Textarea } from '../../components/ui'

export default function BookingForm({ initial, editing, onDone }: { initial?: Partial<Appointment>; editing?: Appointment; onDone?: () => void }) {
  const { executives, categories, appointments, routines, workHours, createRequest, me, deptById } = useStore()
  const src = editing ?? initial ?? {}
  const [f, setF] = useState({
    execId: src.execId || executives[0]?.id || '',
    date: editing?.proposal?.date || src.date || todayKey(),
    start: editing?.proposal?.start || src.start || '10:00',
    end: editing?.proposal?.end || src.end || '11:00',
    title: src.title || '',
    detail: src.detail || '',
    categoryId: src.categoryId || categories[0]?.id || '',
    categoryDetail: src.categoryDetail || '',
    urgency: (src.urgency || 'NORMAL') as 'NORMAL' | 'URGENT',
    locationType: (editing?.proposal?.locationType || src.locationType || 'OFFICE') as LocationType,
    locationDetail: editing?.proposal?.locationDetail ?? src.locationDetail ?? '',
    attendeeCount: src.attendeeCount ?? src.external?.count ?? 1,
    files: src.files || ([] as string[]),
    isExternal: !!src.external,
    extName: src.external?.name || '',
    extOrg: src.external?.org || '',
  })
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((p) => ({ ...p, [k]: v }))

  const issues = useMemo(() => {
    const out: string[] = []
    if (toMin(f.end) <= toMin(f.start)) out.push('เวลาสิ้นสุดต้องหลังเวลาเริ่มต้น')
    if (f.date < todayKey()) out.push('ไม่สามารถจองวันที่ผ่านมาแล้ว')
    const wh = resolveWorkHours(workHours[f.execId], f.date)
    if (toMin(f.start) < toMin(wh.start) || toMin(f.end) > toMin(wh.end)) out.push(`อยู่นอกเวลาทำการของผู้บริหาร (${wh.start}–${wh.end} น.)`)
    if (wh.lunchStart && wh.lunchEnd && toMin(f.start) < toMin(wh.lunchEnd) && toMin(f.end) > toMin(wh.lunchStart)) {
      out.push(`ตรงกับเวลาพักกลางวัน (${wh.lunchStart}–${wh.lunchEnd} น.)`)
    }
    const clash = appointments.some((a) => a.id !== editing?.id && a.execId === f.execId && (a.status === 'APPROVED' || a.status === 'PENDING') && overlaps(a, f))
    const routineClash = routines.some((r) => r.execId === f.execId && routineAppliesToDate(r, f.date) && overlaps({ ...r, date: f.date }, f))
    if (clash || routineClash) out.push('ช่วงเวลานี้ผู้บริหารไม่ว่าง กรุณาตรวจสอบปฏิทิน')
    return out
  }, [f, appointments, routines, workHours, editing])

  const isOtherCategory = (categories.find((c) => c.id === f.categoryId)?.name || '').replace(/\s+/g, '').includes('อื่น')
  const blocking = issues.some((i) => i.startsWith('เวลาสิ้นสุด') || i.startsWith('ไม่สามารถ'))
  const missing =
    !f.title ||
    !f.detail ||
    (isOtherCategory && !f.categoryDetail.trim()) ||
    (f.locationType === 'OFFSITE' && !f.locationDetail) ||
    (f.locationType === 'ONLINE' && !f.locationDetail) ||
    (f.isExternal && (!f.extName || !f.extOrg))

  const submit = () => {
    createRequest(
      {
        execId: f.execId,
        date: f.date,
        start: f.start,
        end: f.end,
        title: f.title,
        detail: f.detail,
        categoryId: f.categoryId,
        categoryDetail: isOtherCategory ? f.categoryDetail.trim() : undefined,
        urgency: f.urgency,
        locationType: f.locationType,
        locationDetail: f.locationType === 'OFFSITE' || f.locationType === 'ONLINE' || f.locationType === 'MEETING_ROOM' ? f.locationDetail : undefined,
        attendeeCount: Math.max(1, Number(f.attendeeCount) || 1),
        files: f.files,
        external: f.isExternal ? { name: f.extName, org: f.extOrg, count: Math.max(1, Number(f.attendeeCount) || 1) } : undefined,
        requesterId: me!.id,
        deptId: me!.deptId,
        kind: 'REQUEST',
        confidential: false,
      },
      editing?.id,
    )
    onDone?.()
  }

  const section = 'grid gap-4 border-t border-[#0d0d0d]/15 pt-5 first:border-t-0 first:pt-0'
  return (
    <div className="space-y-5 text-[#2a2a2a]">
      <div className={section}>
        <h3 className="text-sm font-bold text-[#0d0d0d]">1. ผู้บริหารและวันเวลา</h3>
        <Field label="ผู้บริหารที่ต้องการเข้าพบ" required>
          <Select value={f.execId} onChange={(e) => set('execId', e.target.value)}>
            {executives.map((x) => (
              <option key={x.id} value={x.id}>
                {x.name} — {x.title}
              </option>
            ))}
          </Select>
        </Field>
        <div className="grid grid-cols-3 gap-3">
          <Field label="วันที่" required>
            <Input type="date" value={f.date} min={todayKey()} onChange={(e) => set('date', e.target.value)} />
          </Field>
          <Field label="เวลาเริ่มต้น" required>
            <Input type="time" value={f.start} onChange={(e) => set('start', e.target.value)} />
          </Field>
          <Field label="เวลาสิ้นสุด" required>
            <Input type="time" value={f.end} onChange={(e) => set('end', e.target.value)} />
          </Field>
        </div>
        {issues.length > 0 ? (
          <ul className="space-y-1 rounded-lg bg-[#fff2e8] p-3 text-sm text-[#d9376e] ring-1 ring-[#d9376e]/30">
            {issues.map((i) => (
              <li key={i} className="flex gap-2">
                <Icon name="alert" className="mt-0.5 size-4 shrink-0" /> {i}
              </li>
            ))}
          </ul>
        ) : (
          <p className="flex items-center gap-2 text-sm font-medium text-emerald-700">
            <Icon name="check" /> ช่วงเวลา {thaiDate(f.date)} {f.start}–{f.end} น. ว่าง
          </p>
        )}
      </div>

      <div className={section}>
        <h3 className="text-sm font-bold text-[#0d0d0d]">2. ข้อมูลการนัดหมาย</h3>
        <Field label="หัวข้อการเข้าพบ" required>
          <Input value={f.title} onChange={(e) => set('title', e.target.value)} placeholder="เช่น เสนอแผนงบประมาณประจำปี" />
        </Field>
        <Field label="รายละเอียด / วัตถุประสงค์" required>
          <Textarea value={f.detail} onChange={(e) => set('detail', e.target.value)} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="หมวดหมู่เรื่อง">
            <Select
              value={f.categoryId}
              onChange={(e) => {
                const nextId = e.target.value
                const nextOther = (categories.find((c) => c.id === nextId)?.name || '').replace(/\s+/g, '').includes('อื่น')
                setF((p) => ({ ...p, categoryId: nextId, categoryDetail: nextOther ? p.categoryDetail : '' }))
              }}
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="ระดับความเร่งด่วน">
            <div className="grid grid-cols-2 gap-2">
              {(['NORMAL', 'URGENT'] as const).map((u) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => set('urgency', u)}
                  className={`rounded-lg py-2 text-sm ring-1 ${f.urgency === u ? (u === 'URGENT' ? 'bg-[#d9376e] font-semibold text-white ring-[#0d0d0d]' : 'bg-[#ff8e3c] font-semibold text-[#0d0d0d] ring-[#0d0d0d]') : 'bg-[#fffffe] text-[#2a2a2a] ring-[#0d0d0d]/25 hover:bg-[#eff0f3]'}`}
                >
                  {u === 'NORMAL' ? 'ปกติ' : 'ด่วน'}
                </button>
              ))}
            </div>
          </Field>
        </div>
        {isOtherCategory && (
          <Field label="ระบุหมวดหมู่ / รายละเอียดเพิ่มเติม" required>
            <Input
              value={f.categoryDetail}
              onChange={(e) => set('categoryDetail', e.target.value)}
              placeholder="โปรดระบุหัวข้อหรือลักษณะเรื่องเพิ่มเติม"
            />
          </Field>
        )}
      </div>

      <div className={section}>
        <h3 className="text-sm font-bold text-[#0d0d0d]">3. สถานที่ / ช่องทาง</h3>
        <div className="grid gap-2 sm:grid-cols-2">
          {(Object.keys(LOCATION_LABEL) as LocationType[]).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => set('locationType', k)}
              className={`flex items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm ring-1 ${f.locationType === k ? 'bg-[#fff2e8] font-semibold text-[#0d0d0d] ring-2 ring-[#0d0d0d]' : 'bg-[#fffffe] text-[#2a2a2a] ring-[#0d0d0d]/25 hover:bg-[#eff0f3]'}`}
            >
              <span className={`size-3.5 rounded-full border-2 ${f.locationType === k ? 'border-[#0d0d0d] bg-[#ff8e3c]' : 'border-[#2a2a2a]/35'}`} />
              {LOCATION_LABEL[k]}
            </button>
          ))}
        </div>
        {f.locationType === 'OFFSITE' && (
          <Field label="รายละเอียดสถานที่" required>
            <Input value={f.locationDetail} onChange={(e) => set('locationDetail', e.target.value)} placeholder="ชื่อสถานที่และที่อยู่" />
          </Field>
        )}
        {f.locationType === 'ONLINE' && (
          <Field label="ลิงก์การประชุม" required>
            <Input value={f.locationDetail} onChange={(e) => set('locationDetail', e.target.value)} placeholder="https://" />
          </Field>
        )}
        {f.locationType === 'MEETING_ROOM' && (
          <Field label="ห้องประชุม">
            <Input value={f.locationDetail} onChange={(e) => set('locationDetail', e.target.value)} placeholder="เช่น ห้องประชุม 3 อาคาร A" />
          </Field>
        )}
        <div className="grid items-end gap-3 sm:grid-cols-[180px_1fr]">
          <Field label="จำนวนผู้เข้าร่วม (คน)">
            <Input
              type="number"
              min={1}
              value={f.attendeeCount}
              onChange={(e) => set('attendeeCount', Math.max(1, Number(e.target.value) || 1))}
            />
          </Field>
          <p className="pb-2 text-xs text-[#2a2a2a]/65">ค่าเริ่มต้น 1 คน — ใช้ประกอบการพิจารณาและจัดเตรียมสถานที่</p>
        </div>
      </div>

      <div className={section}>
        <h3 className="text-sm font-semibold text-stone-900">4. เอกสารและผู้เข้าพบ</h3>
        <label className="flex cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-slate-300 px-4 py-5 text-center text-sm text-slate-500 hover:border-sp-primary/50 hover:bg-sp-surface">
          <Icon name="clip" className="size-5" />
          <span>
            <b className="text-stone-800">แนบไฟล์เอกสารประกอบ</b> (เลือกได้หลายไฟล์)
          </span>
          <input
            type="file"
            multiple
            className="hidden"
            onChange={(e) => {
              const names = Array.from(e.target.files || []).map((x) => x.name)
              set('files', [...f.files, ...names.filter((n) => !f.files.includes(n))])
              e.target.value = ''
            }}
          />
        </label>
        {f.files.length > 0 && (
          <ul className="flex flex-wrap gap-2">
            {f.files.map((n) => (
              <li key={n} className="inline-flex items-center gap-1.5 rounded-md bg-stone-100 py-1 pr-1 pl-2 text-xs ring-1 ring-stone-200">
                <Icon name="file" className="size-3.5" /> {n}
                <button onClick={() => set('files', f.files.filter((x) => x !== n))} className="rounded p-0.5 hover:bg-stone-200" aria-label="ลบไฟล์">
                  <Icon name="x" className="size-3" />
                </button>
              </li>
            ))}
          </ul>
        )}
        <label className="flex items-center gap-3 text-sm">
          <input type="checkbox" className="accent-[#c86a0a]" checked={f.isExternal} onChange={(e) => set('isExternal', e.target.checked)} />
          จองคิวแทนบุคคลภายนอก
        </label>
        {f.isExternal && (
          <div className="grid gap-3 rounded-lg bg-stone-50 p-3 ring-1 ring-stone-200 sm:grid-cols-2">
            <Field label="ชื่อผู้เข้าพบ" required>
              <Input value={f.extName} onChange={(e) => set('extName', e.target.value)} />
            </Field>
            <Field label="หน่วยงาน" required>
              <Input value={f.extOrg} onChange={(e) => set('extOrg', e.target.value)} />
            </Field>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-200 pt-5">
        <p className="text-xs text-stone-500">
          ผู้จอง: {me?.name} · {deptById(me!.deptId)?.name} — เมื่อส่งแล้วสถานะจะเป็น “รออนุมัติ” และแจ้งเลขานุการทาง Email
        </p>
        <Button onClick={submit} disabled={blocking || missing} icon="check">
          {editing ? 'ส่งคำขอใหม่' : 'ส่งคำขอจองคิว'}
        </Button>
      </div>
    </div>
  )
}
