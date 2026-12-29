import { useState } from 'react'
import { Button, Card, Icon, Input, PageHeader } from '../../components/ui'
import { uid } from '../../data'
import { useStore } from '../../store'

const COLOR_PRESETS = ['#0f766e', '#2563eb', '#d9376e', '#ff8e3c', '#7c3aed', '#059669', '#dc2626', '#475569']

export default function Structure() {
  const { departments, setDepartments, categories, setCategories, users, appointments, flash } = useStore()
  const [dName, setDName] = useState('')
  const [dColor, setDColor] = useState('#0f766e')
  const [cName, setCName] = useState('')

  const activeUsers = users.filter((u) => u.status === 'ACTIVE').length

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="ศูนย์ผู้ดูแลระบบ"
        title="โครงสร้างระบบ"
        desc="จัดการฝ่ายงาน สีประจำฝ่ายสำหรับแสดงผลบนปฏิทินผู้บริหาร และหมวดหมู่การนัดหมาย"
      />

      {/* Top Summary KPI Cards */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
        <Card className="flex items-center justify-between gap-3 p-4">
          <div>
            <div className="text-xs font-semibold text-[#2a2a2a]/65">ฝ่ายงานทั้งหมด</div>
            <div className="mt-1 text-2xl font-extrabold text-[#0d0d0d] tabular-nums">{departments.length}</div>
            <div className="mt-1.5 flex flex-wrap gap-1">
              {departments.map((d) => (
                <span key={d.id} className="size-2.5 rounded-full ring-1 ring-[#0d0d0d]/15" style={{ background: d.color }} title={d.name} />
              ))}
            </div>
          </div>
          <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-[#ff8e3c]/20 text-[#8b3f08]">
            <Icon name="briefcase" className="size-5" />
          </div>
        </Card>

        <Card className="flex items-center justify-between gap-3 p-4">
          <div>
            <div className="text-xs font-semibold text-[#2a2a2a]/65">หมวดหมู่การนัดหมาย</div>
            <div className="mt-1 text-2xl font-extrabold text-[#d9376e] tabular-nums">{categories.length}</div>
            <div className="mt-0.5 text-[11px] text-[#2a2a2a]/55">ใช้จัดกลุ่มคำขอเข้าพบ</div>
          </div>
          <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-[#d9376e]/15 text-[#d9376e]">
            <Icon name="list" className="size-5" />
          </div>
        </Card>

        <Card className="flex items-center justify-between gap-3 p-4">
          <div>
            <div className="text-xs font-semibold text-[#2a2a2a]/65">ผู้ใช้งานในโครงสร้าง</div>
            <div className="mt-1 text-2xl font-extrabold text-[#0d0d0d] tabular-nums">{users.length}</div>
            <div className="mt-0.5 text-[11px] text-emerald-700 font-medium">ใช้งานอยู่ {activeUsers} บัญชี</div>
          </div>
          <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-[#0d0d0d] text-[#ff8e3c]">
            <Icon name="users" className="size-5" />
          </div>
        </Card>
      </div>

      {/* Two-Column Structure Panels */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Departments & Color Codes */}
        <Card className="flex flex-col overflow-hidden border-[#0d0d0d]/20">
          <div className="flex items-center justify-between border-b border-[#0d0d0d]/12 bg-[#f7f7f9] px-5 py-3.5">
            <div>
              <h3 className="text-sm font-bold text-[#0d0d0d]">ฝ่ายงานและสีประจำฝ่าย</h3>
              <p className="text-[11px] text-[#2a2a2a]/60">สีที่เลือกจะใช้แสดงบนบล็อกปฏิทินของฝ่ายนั้นๆ</p>
            </div>
            <span className="rounded-full bg-[#eff0f3] px-2.5 py-0.5 text-xs font-bold text-[#0d0d0d] tabular-nums">
              {departments.length} ฝ่าย
            </span>
          </div>

          <ul className="flex-1 divide-y divide-[#0d0d0d]/8 bg-[#fffffe]">
            {departments.length === 0 && (
              <li className="px-5 py-10 text-center text-xs text-[#2a2a2a]/50">ยังไม่มีฝ่ายงานในระบบ</li>
            )}
            {departments.map((d) => {
              const memberCount = users.filter((u) => u.deptId === d.id).length
              const apptCount = appointments.filter((a) => a.deptId === d.id).length
              const used = memberCount > 0 || apptCount > 0
              return (
                <li key={d.id} className="flex flex-wrap items-center gap-3 px-5 py-3 transition hover:bg-[#f7f7f9]/70">
                  <label
                    className="relative flex size-9 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-xl border border-[#0d0d0d]/25 shadow-2xs transition hover:scale-105"
                    style={{ background: d.color }}
                    title="คลิกเพื่อเปลี่ยนสีประจำฝ่าย"
                  >
                    <input
                      type="color"
                      value={d.color}
                      onChange={(e) => setDepartments(departments.map((x) => (x.id === d.id ? { ...x, color: e.target.value } : x)))}
                      className="absolute inset-0 cursor-pointer opacity-0"
                    />
                  </label>

                  <div className="min-w-[160px] flex-1">
                    <Input
                      value={d.name}
                      onChange={(e) => setDepartments(departments.map((x) => (x.id === d.id ? { ...x, name: e.target.value } : x)))}
                    />
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="hidden rounded-md bg-[#eff0f3] px-2 py-1 font-mono text-[11px] font-semibold text-[#2a2a2a]/75 uppercase sm:inline">
                      {d.color}
                    </span>
                    <span className="rounded-full bg-[#f7f7f9] px-2 py-0.5 text-[11px] font-semibold text-[#2a2a2a]/70 ring-1 ring-[#0d0d0d]/10 tabular-nums">
                      {memberCount} คน
                    </span>
                    <button
                      type="button"
                      disabled={used}
                      title={used ? `ลบไม่ได้ (มีผู้ใช้ ${memberCount} คน / นัดหมาย ${apptCount} รายการ)` : 'ลบฝ่ายงาน'}
                      onClick={() => {
                        setDepartments(departments.filter((x) => x.id !== d.id))
                        flash(`ลบฝ่าย ${d.name} แล้ว`)
                      }}
                      className="rounded-lg border border-[#0d0d0d]/10 bg-[#f7f7f9] p-1.5 text-[#2a2a2a]/60 transition hover:border-rose-500 hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-30"
                    >
                      <Icon name="trash" className="size-4" />
                    </button>
                  </div>
                </li>
              )
            })}
          </ul>

          {/* Add New Department Footer */}
          <div className="space-y-2.5 border-t border-[#0d0d0d]/12 bg-[#f7f7f9] px-5 py-3.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-[11px] font-semibold text-[#2a2a2a]/65">สีแนะนำ:</span>
              {COLOR_PRESETS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setDColor(c)}
                  className={`size-5 rounded-full transition ${dColor === c ? 'scale-110 ring-2 ring-[#0d0d0d] ring-offset-1' : 'opacity-80 hover:opacity-100'}`}
                  style={{ background: c }}
                  aria-label={`เลือกสี ${c}`}
                />
              ))}
            </div>
            <div className="flex gap-2">
              <input
                type="color"
                value={dColor}
                onChange={(e) => setDColor(e.target.value)}
                className="h-9 w-10 shrink-0 cursor-pointer rounded-xl border border-[#0d0d0d]/25 bg-[#fffffe] p-1"
                title="เลือกสีเอง"
              />
              <Input
                value={dName}
                onChange={(e) => setDName(e.target.value)}
                placeholder="ชื่อฝ่ายงานใหม่ เช่น ฝ่ายพัฒนาธุรกิจ"
                className="flex-1"
              />
              <Button
                icon="plus"
                disabled={!dName.trim()}
                onClick={() => {
                  setDepartments([...departments, { id: uid(), name: dName.trim(), color: dColor }])
                  setDName('')
                  flash('เพิ่มฝ่ายงานแล้ว')
                }}
              >
                เพิ่ม
              </Button>
            </div>
          </div>
        </Card>

        {/* Appointment Categories */}
        <Card className="flex flex-col overflow-hidden border-[#0d0d0d]/20">
          <div className="flex items-center justify-between border-b border-[#0d0d0d]/12 bg-[#f7f7f9] px-5 py-3.5">
            <div>
              <h3 className="text-sm font-bold text-[#0d0d0d]">หมวดหมู่การนัดหมาย</h3>
              <p className="text-[11px] text-[#2a2a2a]/60">แสดงให้พนักงานเลือกเวลาส่งคำขอเข้าพบผู้บริหาร</p>
            </div>
            <span className="rounded-full bg-[#eff0f3] px-2.5 py-0.5 text-xs font-bold text-[#0d0d0d] tabular-nums">
              {categories.length} หมวดหมู่
            </span>
          </div>

          <ul className="flex-1 divide-y divide-[#0d0d0d]/8 bg-[#fffffe]">
            {categories.length === 0 && (
              <li className="px-5 py-10 text-center text-xs text-[#2a2a2a]/50">ยังไม่มีหมวดหมู่การนัดหมาย</li>
            )}
            {categories.map((c, idx) => {
              const usedCount = appointments.filter((a) => a.categoryId === c.id).length
              return (
                <li key={c.id} className="flex items-center gap-3 px-5 py-3 transition hover:bg-[#f7f7f9]/70">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-[#eff0f3] text-xs font-bold text-[#0d0d0d] tabular-nums">
                    {idx + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <Input
                      value={c.name}
                      onChange={(e) => setCategories(categories.map((x) => (x.id === c.id ? { ...x, name: e.target.value } : x)))}
                    />
                  </div>
                  <span className="rounded-full bg-[#f7f7f9] px-2 py-0.5 text-[11px] font-semibold text-[#2a2a2a]/70 ring-1 ring-[#0d0d0d]/10 tabular-nums">
                    {usedCount} นัด
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setCategories(categories.filter((x) => x.id !== c.id))
                      flash(`ลบหมวดหมู่ "${c.name}" แล้ว`)
                    }}
                    className="rounded-lg border border-[#0d0d0d]/10 bg-[#f7f7f9] p-1.5 text-[#2a2a2a]/60 transition hover:border-rose-500 hover:bg-rose-50 hover:text-rose-600"
                    title="ลบหมวดหมู่"
                  >
                    <Icon name="trash" className="size-4" />
                  </button>
                </li>
              )
            })}
          </ul>

          {/* Add New Category Footer */}
          <div className="flex gap-2 border-t border-[#0d0d0d]/12 bg-[#f7f7f9] px-5 py-3.5">
            <Input
              value={cName}
              onChange={(e) => setCName(e.target.value)}
              placeholder="ชื่อหมวดหมู่ใหม่ เช่น ติดตามโครงการ"
              className="flex-1"
            />
            <Button
              icon="plus"
              disabled={!cName.trim()}
              onClick={() => {
                setCategories([...categories, { id: uid(), name: cName.trim() }])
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
