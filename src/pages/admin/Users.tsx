import { useState } from 'react'
import { Button, Card, DeptDot, Field, Icon, Input, Modal, PageHeader, Select } from '../../components/ui'
import { ROLE_LABEL, uid, type Role, type User } from '../../data'
import { useStore } from '../../store'

const blank: User = { id: '', username: '', password: '', name: '', role: 'STAFF', deptId: 'd1', status: 'ACTIVE', email: '' }

export default function Users() {
  const { users, setUsers, departments, deptById, flash, me } = useStore()
  const [edit, setEdit] = useState<User | null>(null)
  const [q, setQ] = useState('')
  const [roleFilter, setRoleFilter] = useState<'ALL' | Role>('ALL')
  const [deptFilter, setDeptFilter] = useState('')
  const [reset, setReset] = useState<{ u: User; pw: string } | null>(null)

  const list = users
    .filter((u) => roleFilter === 'ALL' || u.role === roleFilter)
    .filter((u) => !deptFilter || u.deptId === deptFilter)
    .filter((u) => !q || `${u.name} ${u.username} ${u.email}`.includes(q))

  const save = () => {
    if (!edit) return
    if (users.some((u) => u.username === edit.username && u.id !== edit.id)) return flash('Username นี้ถูกใช้แล้ว')
    if (edit.id) setUsers(users.map((u) => (u.id === edit.id ? edit : u)))
    else setUsers([...users, { ...edit, id: uid() }])
    flash(edit.id ? 'บันทึกข้อมูลผู้ใช้แล้ว' : 'เพิ่มผู้ใช้ใหม่แล้ว')
    setEdit(null)
  }

  const kpis: { key: 'ALL' | Role; label: string; count: number; tone: string }[] = [
    { key: 'ALL', label: 'บัญชีทั้งหมด', count: users.length, tone: 'text-sp-ink' },
    { key: 'STAFF', label: 'พนักงาน', count: users.filter((u) => u.role === 'STAFF').length, tone: 'text-sp-primary' },
    { key: 'EXECUTIVE', label: 'ผู้บริหาร', count: users.filter((u) => u.role === 'EXECUTIVE').length, tone: 'text-amber-700' },
    { key: 'SECRETARY', label: 'เลขานุการ', count: users.filter((u) => u.role === 'SECRETARY').length, tone: 'text-[#5c5156]' },
  ]

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="ผู้ดูแลระบบ"
        title="จัดการบัญชีผู้ใช้งาน"
        desc="บัญชีที่ปิดสถานะ (INACTIVE) จะไม่สามารถเข้าสู่ระบบได้"
        actions={
          <Button icon="plus" onClick={() => setEdit({ ...blank })}>
            เพิ่มผู้ใช้ใหม่
          </Button>
        }
      />

      {/* Role Filter KPI Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {kpis.map((k) => {
          const active = roleFilter === k.key
          return (
            <button
              key={k.key}
              type="button"
              onClick={() => setRoleFilter(k.key)}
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

      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#0d0d0d]/15 bg-[#eff0f3]/60 px-5 py-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative w-72">
              <Icon name="search" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-[#2a2a2a]/50" />
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ค้นหาชื่อ, Username หรือ Email" className="pl-9" />
            </div>
            <Select value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)} className="w-56">
              <option value="">ทุกฝ่ายงาน</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </Select>
          </div>
          <div className="text-xs text-[#2a2a2a]/70">
            แสดง <b className="text-[#0d0d0d]">{list.length}</b> รายการ · ใช้งานอยู่ <b className="text-[#d9376e]">{users.filter((u) => u.status === 'ACTIVE').length}</b> / {users.length} บัญชี
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-sm">
            <thead className="bg-[#eff0f3] text-left text-xs text-[#2a2a2a]/70">
              <tr>
                <th className="px-5 py-2.5 font-semibold">ชื่อ-นามสกุล</th>
                <th className="px-3 py-2.5 font-semibold">Username</th>
                <th className="px-3 py-2.5 font-semibold">บทบาท</th>
                <th className="px-3 py-2.5 font-semibold">ฝ่ายงาน</th>
                <th className="px-3 py-2.5 font-semibold">สถานะ</th>
                <th className="px-5 py-2.5" />
              </tr>
            </thead>
            <tbody className="divide-y divide-[#0d0d0d]/10">
              {list.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-sm text-[#2a2a2a]/50">
                    ไม่พบบัญชีผู้ใช้งานที่ตรงกับเงื่อนไข
                  </td>
                </tr>
              )}
              {list.map((u) => (
                <tr key={u.id} className={`transition hover:bg-[#eff0f3]/60 ${u.status === 'INACTIVE' ? 'opacity-50' : ''}`}>
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <div
                        className="flex size-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold text-white"
                        style={{ background: deptById(u.deptId)?.color || '#ff8e3c' }}
                      >
                        {u.name.replace('ดร.', '').charAt(0)}
                      </div>
                      <div>
                        <div className="font-semibold text-[#0d0d0d]">{u.name}</div>
                        <div className="text-xs text-[#2a2a2a]/65">{u.email}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-3 font-mono text-xs text-[#2a2a2a]">{u.username}</td>
                  <td className="px-3 py-3">
                    <span className="rounded-md bg-[#fff2e8] px-2 py-0.5 text-xs font-semibold text-[#0d0d0d] ring-1 ring-[#0d0d0d]/20">{ROLE_LABEL[u.role]}</span>
                  </td>
                  <td className="px-3 py-3">
                    <span className="flex items-center gap-1.5">
                      <DeptDot color={deptById(u.deptId)?.color} className="size-2" /> {deptById(u.deptId)?.name}
                    </span>
                  </td>
                  <td className="px-3 py-3">
                    <button
                      disabled={u.id === me?.id}
                      onClick={() => {
                        setUsers(users.map((x) => (x.id === u.id ? { ...x, status: x.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE' } : x)))
                        flash(u.status === 'ACTIVE' ? `ระงับบัญชี ${u.username} แล้ว` : `เปิดใช้งานบัญชี ${u.username} แล้ว`)
                      }}
                      className="inline-flex items-center gap-2 disabled:opacity-40"
                      aria-label="สลับสถานะ"
                    >
                      <span className={`relative h-5 w-9 rounded-full transition ${u.status === 'ACTIVE' ? 'bg-sp-accent' : 'bg-slate-300'}`}>
                        <span className={`absolute top-0.5 size-4 rounded-full bg-white shadow transition-all ${u.status === 'ACTIVE' ? 'left-[18px]' : 'left-0.5'}`} />
                      </span>
                      <span className="text-xs font-medium">{u.status}</span>
                    </button>
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex justify-end gap-1">
                      <button title="รีเซ็ตรหัสผ่าน" onClick={() => setReset({ u, pw: Math.random().toString(36).slice(2, 10) })} className="rounded p-1.5 text-slate-500 hover:bg-slate-100">
                        <Icon name="key" />
                      </button>
                      <button title="แก้ไข" onClick={() => setEdit({ ...u })} className="rounded p-1.5 text-slate-500 hover:bg-slate-100">
                        <Icon name="edit" />
                      </button>
                      <button
                        title="ลบ"
                        disabled={u.id === me?.id}
                        onClick={() => {
                          if (confirm(`ลบบัญชี ${u.name}?`)) {
                            setUsers(users.filter((x) => x.id !== u.id))
                            flash('ลบบัญชีแล้ว')
                          }
                        }}
                        className="rounded p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-30"
                      >
                        <Icon name="trash" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal
        open={!!edit}
        onClose={() => setEdit(null)}
        title={edit?.id ? 'แก้ไขบัญชีผู้ใช้' : 'เพิ่มบัญชีผู้ใช้'}
        footer={
          <>
            <Button variant="secondary" onClick={() => setEdit(null)}>
              ยกเลิก
            </Button>
            <Button onClick={save} disabled={!edit?.name || !edit?.username || !edit?.password}>
              บันทึก
            </Button>
          </>
        }
      >
        {edit && (
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Field label="ชื่อ-นามสกุล" required>
                <Input value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} />
              </Field>
            </div>
            <Field label="Username" required>
              <Input value={edit.username} onChange={(e) => setEdit({ ...edit, username: e.target.value })} />
            </Field>
            <Field label="รหัสผ่าน" required>
              <Input type="text" value={edit.password} onChange={(e) => setEdit({ ...edit, password: e.target.value })} />
            </Field>
            <div className="sm:col-span-2">
              <Field label="Email">
                <Input type="email" value={edit.email} onChange={(e) => setEdit({ ...edit, email: e.target.value })} />
              </Field>
            </div>
            <Field label="บทบาท (Role)">
              <Select value={edit.role} onChange={(e) => setEdit({ ...edit, role: e.target.value as Role })}>
                {(Object.keys(ROLE_LABEL) as Role[]).map((r) => (
                  <option key={r} value={r}>
                    {ROLE_LABEL[r]}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="สังกัดฝ่ายงาน">
              <Select value={edit.deptId} onChange={(e) => setEdit({ ...edit, deptId: e.target.value })}>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </Select>
            </Field>
            {edit.role === 'EXECUTIVE' && (
              <div className="sm:col-span-2">
                <Field label="ตำแหน่ง">
                  <Input value={edit.title || ''} onChange={(e) => setEdit({ ...edit, title: e.target.value })} />
                </Field>
              </div>
            )}
          </div>
        )}
      </Modal>

      <Modal
        open={!!reset}
        onClose={() => setReset(null)}
        title="รีเซ็ตรหัสผ่าน"
        footer={
          <>
            <Button variant="secondary" onClick={() => setReset(null)}>
              ยกเลิก
            </Button>
            <Button
              onClick={() => {
                if (!reset) return
                setUsers(users.map((u) => (u.id === reset.u.id ? { ...u, password: reset.pw } : u)))
                flash(`รีเซ็ตรหัสผ่านของ ${reset.u.username} แล้ว`)
                setReset(null)
              }}
            >
              ยืนยันรีเซ็ต
            </Button>
          </>
        }
      >
        <p className="text-sm text-slate-600">
          รหัสผ่านใหม่สำหรับ <b>{reset?.u.name}</b>
        </p>
        <div className="mt-3 rounded-lg bg-sp-surface px-4 py-3 text-center font-mono text-lg tracking-wider text-sp-ink">{reset?.pw}</div>
      </Modal>
    </div>
  )
}
