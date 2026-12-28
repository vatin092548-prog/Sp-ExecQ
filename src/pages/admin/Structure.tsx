import { useState } from 'react'
import { Button, Card, Icon, Input, PageHeader } from '../../components/ui'
import { uid } from '../../data'
import { useStore } from '../../store'

export default function Structure() {
  const { departments, setDepartments, categories, setCategories, users, appointments, flash } = useStore()
  const [dName, setDName] = useState('')
  const [dColor, setDColor] = useState('#0f766e')
  const [cName, setCName] = useState('')

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="ผู้ดูแลระบบ" title="โครงสร้างระบบ" desc="จัดการฝ่ายงาน สีประจำฝ่ายสำหรับปฏิทินผู้บริหาร และหมวดหมู่การนัดหมาย" />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Card className="p-4">
          <div className="text-2xl font-bold text-[#ff8e3c] tabular-nums">{departments.length}</div>
          <div className="mt-1 text-xs font-semibold text-[#2a2a2a]/70">ฝ่ายงานทั้งหมด</div>
        </Card>
        <Card className="p-4">
          <div className="text-2xl font-bold text-[#d9376e] tabular-nums">{categories.length}</div>
          <div className="mt-1 text-xs font-semibold text-[#2a2a2a]/70">หมวดหมู่การนัดหมาย</div>
        </Card>
        <Card className="col-span-2 p-4 sm:col-span-1">
          <div className="text-2xl font-bold text-[#0d0d0d] tabular-nums">{users.length}</div>
          <div className="mt-1 text-xs font-semibold text-[#2a2a2a]/70">ผู้ใช้งานในโครงสร้าง</div>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="overflow-hidden">
          <div className="border-b border-[#0d0d0d]/15 bg-[#eff0f3]/60 px-5 py-3">
            <h3 className="text-sm font-bold text-[#0d0d0d]">ฝ่ายงานและสีประจำฝ่าย (COLOR CODE)</h3>
          </div>
          <ul className="divide-y divide-[#0d0d0d]/10">
            {departments.map((d) => {
              const used = users.some((u) => u.deptId === d.id) || appointments.some((a) => a.deptId === d.id)
              return (
                <li key={d.id} className="flex items-center gap-3 px-5 py-2.5">
                  <label className="relative size-8 shrink-0 cursor-pointer overflow-hidden rounded-lg ring-1 ring-[#0d0d0d]/25" style={{ background: d.color }} title="เปลี่ยนสี">
                    <input type="color" value={d.color} onChange={(e) => setDepartments(departments.map((x) => (x.id === d.id ? { ...x, color: e.target.value } : x)))} className="absolute inset-0 cursor-pointer opacity-0" />
                  </label>
                  <Input value={d.name} onChange={(e) => setDepartments(departments.map((x) => (x.id === d.id ? { ...x, name: e.target.value } : x)))} className="flex-1" />
                  <span className="w-20 font-mono text-xs text-[#2a2a2a]/70 uppercase">{d.color}</span>
                  <button
                    disabled={used}
                    title={used ? 'มีผู้ใช้หรือนัดหมายอ้างอิงฝ่ายนี้' : 'ลบ'}
                    onClick={() => setDepartments(departments.filter((x) => x.id !== d.id))}
                    className="rounded p-1.5 text-[#2a2a2a]/50 hover:bg-[#d9376e]/10 hover:text-[#d9376e] disabled:opacity-30"
                  >
                    <Icon name="trash" />
                  </button>
                </li>
              )
            })}
          </ul>
          <div className="flex gap-2 border-t border-[#0d0d0d]/15 bg-[#eff0f3]/60 px-5 py-3">
            <input type="color" value={dColor} onChange={(e) => setDColor(e.target.value)} className="h-9 w-10 cursor-pointer rounded-lg border border-[#0d0d0d]/30 bg-[#fffffe] p-1" />
            <Input value={dName} onChange={(e) => setDName(e.target.value)} placeholder="ชื่อฝ่ายงานใหม่" />
            <Button
              icon="plus"
              disabled={!dName}
              onClick={() => {
                setDepartments([...departments, { id: uid(), name: dName, color: dColor }])
                setDName('')
                flash('เพิ่มฝ่ายงานแล้ว')
              }}
            >
              เพิ่ม
            </Button>
          </div>
        </Card>

        <Card className="overflow-hidden">
          <div className="border-b border-[#0d0d0d]/15 bg-[#eff0f3]/60 px-5 py-3">
            <h3 className="text-sm font-bold text-[#0d0d0d]">หมวดหมู่การนัดหมาย</h3>
          </div>
          <ul className="divide-y divide-[#0d0d0d]/10">
            {categories.map((c) => (
              <li key={c.id} className="flex items-center gap-3 px-5 py-2.5">
                <Input value={c.name} onChange={(e) => setCategories(categories.map((x) => (x.id === c.id ? { ...x, name: e.target.value } : x)))} className="flex-1" />
                <button onClick={() => setCategories(categories.filter((x) => x.id !== c.id))} className="rounded p-1.5 text-[#2a2a2a]/50 hover:bg-[#d9376e]/10 hover:text-[#d9376e]" title="ลบ">
                  <Icon name="trash" />
                </button>
              </li>
            ))}
          </ul>
          <div className="flex gap-2 border-t border-[#0d0d0d]/15 bg-[#eff0f3]/60 px-5 py-3">
            <Input value={cName} onChange={(e) => setCName(e.target.value)} placeholder="หมวดหมู่ใหม่" />
            <Button
              icon="plus"
              disabled={!cName}
              onClick={() => {
                setCategories([...categories, { id: uid(), name: cName }])
                setCName('')
                flash('เพิ่มหมวดหมู่แล้ว')
              }}
            >
              เพิ่ม
            </Button>
          </div>
        </Card>
      </div>
    </div>
  )
}
