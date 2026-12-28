import { useState } from 'react'
import { toMin, type Kind, type LocationType } from '../data'
import { useStore } from '../store'
import { Button, Field, Input, Modal, Select, Textarea } from './ui'

/** Direct calendar entries by secretary (any kind) or executive (block only). */
export default function EntryForm({ open, onClose, execId, date, start, blockOnly }: { open: boolean; onClose: () => void; execId: string; date: string; start: string; blockOnly?: boolean }) {
  const { executives, departments, addEntry, me } = useStore()
  const endDefault = `${String(Math.min(18, Number(start.slice(0, 2)) + 1)).padStart(2, '0')}:${start.slice(3)}`
  const [f, setF] = useState({
    execId,
    date,
    start,
    end: endDefault,
    kind: (blockOnly ? 'BLOCK' : 'MISSION') as Kind,
    title: '',
    detail: '',
    deptId: 'd0',
    locationType: 'OFFICE' as LocationType,
    locationDetail: '',
    urgency: 'NORMAL' as 'NORMAL' | 'URGENT',
    confidential: false,
  })
  const set = (k: string, v: unknown) => setF((p) => ({ ...p, [k]: v }))
  const invalid = toMin(f.end) <= toMin(f.start) || (f.kind !== 'BLOCK' && !f.title)

  const submit = () => {
    addEntry({
      execId: f.execId,
      date: f.date,
      start: f.start,
      end: f.end,
      kind: f.kind,
      title: f.title || 'ไม่ว่าง',
      detail: f.detail,
      deptId: f.kind === 'REQUEST' ? f.deptId : 'd0',
      requesterId: me!.id,
      categoryId: 'c5',
      urgency: f.urgency,
      locationType: f.locationType,
      locationDetail: f.locationDetail,
      files: [],
      confidential: f.confidential,
    })
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={blockOnly ? 'บล็อกช่วงเวลาส่วนตัว' : 'เพิ่มรายการในปฏิทินผู้บริหาร'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            ยกเลิก
          </Button>
          <Button onClick={submit} disabled={invalid}>
            บันทึก
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {!blockOnly && (
          <>
            <Field label="ประเภทรายการ">
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    ['MISSION', 'ภารกิจ/นอกสถานที่'],
                    ['REQUEST', 'นัดหมาย/คิวด่วน'],
                    ['BLOCK', 'บล็อกเวลา'],
                  ] as [Kind, string][]
                ).map(([k, l]) => (
                  <button key={k} type="button" onClick={() => set('kind', k)} className={`rounded-lg px-2 py-2 text-sm ring-1 ${f.kind === k ? 'bg-sp-primary text-white ring-sp-primary' : 'ring-slate-300 hover:bg-sp-surface'}`}>
                    {l}
                  </button>
                ))}
              </div>
            </Field>
            <Field label="ผู้บริหาร">
              <Select value={f.execId} onChange={(e) => set('execId', e.target.value)}>
                {executives.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.name} — {x.title}
                  </option>
                ))}
              </Select>
            </Field>
          </>
        )}
        <div className="grid grid-cols-3 gap-3">
          <Field label="วันที่">
            <Input type="date" value={f.date} onChange={(e) => set('date', e.target.value)} />
          </Field>
          <Field label="เริ่ม">
            <Input type="time" value={f.start} onChange={(e) => set('start', e.target.value)} />
          </Field>
          <Field label="สิ้นสุด">
            <Input type="time" value={f.end} onChange={(e) => set('end', e.target.value)} />
          </Field>
        </div>
        <Field label={f.kind === 'BLOCK' ? 'หัวข้อ (ไม่บังคับ)' : 'หัวข้อ'} required={f.kind !== 'BLOCK'}>
          <Input value={f.title} onChange={(e) => set('title', e.target.value)} placeholder={f.kind === 'BLOCK' ? 'เช่น ภารกิจส่วนตัว' : 'เช่น ประชุมคณะกรรมการ'} />
        </Field>
        <Field label="รายละเอียด" hint={f.kind === 'BLOCK' ? 'พนักงานจะเห็นเพียงสถานะ "ไม่ว่าง"' : undefined}>
          <Textarea value={f.detail} onChange={(e) => set('detail', e.target.value)} />
        </Field>
        {f.kind !== 'BLOCK' && (
          <>
            {f.kind === 'REQUEST' && (
              <div className="grid grid-cols-2 gap-3">
                <Field label="ฝ่ายงาน">
                  <Select value={f.deptId} onChange={(e) => set('deptId', e.target.value)}>
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="ความเร่งด่วน">
                  <Select value={f.urgency} onChange={(e) => set('urgency', e.target.value)}>
                    <option value="NORMAL">ปกติ</option>
                    <option value="URGENT">ด่วน</option>
                  </Select>
                </Field>
              </div>
            )}
            <div className="grid grid-cols-2 gap-3">
              <Field label="สถานที่">
                <Select value={f.locationType} onChange={(e) => set('locationType', e.target.value)}>
                  <option value="OFFICE">ห้องทำงานผู้บริหาร</option>
                  <option value="MEETING_ROOM">ห้องประชุมภายใน</option>
                  <option value="OFFSITE">นอกสถานที่</option>
                  <option value="ONLINE">ออนไลน์</option>
                </Select>
              </Field>
              <Field label="รายละเอียดสถานที่/ลิงก์">
                <Input value={f.locationDetail} onChange={(e) => set('locationDetail', e.target.value)} />
              </Field>
            </div>
            <label className="flex items-start gap-3 rounded-lg bg-stone-50 p-3 ring-1 ring-stone-200">
              <input type="checkbox" className="mt-1 accent-[#c86a0a]" checked={f.confidential} onChange={(e) => set('confidential', e.target.checked)} />
              <span className="text-sm">
                <b className="font-medium">ความลับ (Confidential)</b>
                <span className="block text-stone-500">ซ่อนชื่อฝ่ายงาน — พนักงานจะเห็นเพียงสถานะ "ไม่ว่าง"</span>
              </span>
            </label>
          </>
        )}
      </div>
    </Modal>
  )
}
