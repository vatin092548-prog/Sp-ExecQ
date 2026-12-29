import { useState } from 'react'
import { Button, Card, DeptDot, Field, Icon, Input, Modal, PageHeader, Select } from '../../components/ui'
import { ROLE_LABEL, uid, type Role, type User } from '../../data'
import { useStore } from '../../store'

const blank: User = { id: '', username: '', password: '', name: '', role: 'STAFF', deptId: 'd1', status: 'ACTIVE', email: '' }

const ROLE_BADGE: Record<Role, string> = {
  STAFF: 'bg-[#fff2e8] text-[#8b3f08] ring-1 ring-[#ff8e3c]/40',
  EXECUTIVE: 'bg-[#d9376e]/12 text-[#9f1d49] ring-1 ring-[#d9376e]/30',
  SECRETARY: 'bg-sky-50 text-sky-800 ring-1 ring-sky-300/60',
  ADMIN: 'bg-[#0d0d0d] text-[#ff8e3c] ring-1 ring-[#0d0d0d]',
}

function genPassword() {
  return Math.random().toString(36).slice(2, 10)
}

export default function Users() {
  const { users, setUsers, departments, deptById, flash, me } = useStore()
  const [edit, setEdit] = useState<User | null>(null)
  const [q, setQ] = useState('')
  const [roleFilter, setRoleFilter] = useState<'ALL' | Role>('ALL')
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL')
  const [deptFilter, setDeptFilter] = useState('')
  const [reset, setReset] = useState<{ u: User; pw: string } | null>(null)
  const [copied, setCopied] = useState(false)

  const query = q.trim().toLowerCase()
  const list = users
    .filter((u) => roleFilter === 'ALL' || u.role === roleFilter)
    .filter((u) => statusFilter === 'ALL' || u.status === statusFilter)
    .filter((u) => !deptFilter || u.deptId === deptFilter)
    .filter((u) => !query || `${u.name} ${u.username} ${u.email} ${u.title || ''}`.toLowerCase().includes(query))

  const save = () => {
    if (!edit) return
    const trimmedUsername = edit.username.trim()
    if (users.some((u) => u.username.toLowerCase() === trimmedUsername.toLowerCase() && u.id !== edit.id)) {
      return flash('Username นี้ถูกใช้แล้ว')
    }
    const payload = { ...edit, username: trimmedUsername, name: edit.name.trim(), email: edit.email.trim() }
    if (edit.id) setUsers(users.map((u) => (u.id === edit.id ? payload : u)))
    else setUsers([...users, { ...payload, id: uid() }])
    flash(edit.id ? 'บันทึกข้อมูลผู้ใช้แล้ว' : 'เพิ่มผู้ใช้ใหม่แล้ว')
    setEdit(null)
  }

  const activeCount = users.filter((u) => u.status === 'ACTIVE').length
  const kpis: { key: 'ALL' | Role; label: string; sub: string; count: number; icon: string; accent: string }[] = [
    { key: 'ALL', label: 'บัญชีทั้งหมด', sub: `ใช้งานอยู่ ${activeCount} บัญชี`, count: users.length, icon: 'users', accent: 'bg-[#0d0d0d] text-[#ff8e3c]' },
    { key: 'STAFF', label: 'พนักงาน', sub: 'ผู้ขอจองคิว', count: users.filter((u) => u.role === 'STAFF').length, icon: 'user', accent: 'bg-[#ff8e3c]/20 text-[#8b3f08]' },
    { key: 'EXECUTIVE', label: 'ผู้บริหาร', sub: 'เจ้าของตาราง', count: users.filter((u) => u.role === 'EXECUTIVE').length, icon: 'briefcase', accent: 'bg-[#d9376e]/15 text-[#d9376e]' },
    { key: 'SECRETARY', label: 'เลขานุการ', sub: 'ผู้จัดคิวและอนุมัติ', count: users.filter((u) => u.role === 'SECRETARY').length, icon: 'inbox', accent: 'bg-sky-100 text-sky-700' },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="ศูนย์ผู้ดูแลระบบ"
        title="จัดการบัญชีผู้ใช้งาน"
        desc="บริหารจัดการสิทธิ์ บทบาท สังกัดฝ่ายงาน และสถานะการเข้าสู่ระบบของบุคลากรทั้งหมด"
        actions={
          <Button icon="plus" onClick={() => setEdit({ ...blank, deptId: departments[0]?.id || 'd1' })}>
            เพิ่มผู้ใช้ใหม่
          </Button>
        }
      />

      {/* Role Filter KPI Strip */}
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        {kpis.map((k) => {
          const active = roleFilter === k.key
          return (
            <button
              key={k.key}
              type="button"
              onClick={() => setRoleFilter(k.key)}
              className={`group flex items-center justify-between gap-3 rounded-2xl border p-4 text-left transition ${
                active
                  ? 'border-[#0d0d0d] bg-[#fff2e8] shadow-[4px_4px_0_#0d0d0d]'
                  : 'border-[#0d0d0d]/15 bg-[#fffffe] hover:border-[#0d0d0d] hover:-translate-y-0.5'
              }`}
            >
              <div className="min-w-0">
                <div className="text-xs font-semibold text-[#2a2a2a]/70">{k.label}</div>
                <div className={`mt-1 text-2xl font-extrabold tabular-nums ${active ? 'text-[#d9376e]' : 'text-[#0d0d0d]'}`}>
                  {k.count}
                </div>
                <div className="mt-0.5 truncate text-[11px] text-[#2a2a2a]/55">{k.sub}</div>
              </div>
              <div className={`flex size-11 shrink-0 items-center justify-center rounded-2xl ${k.accent}`}>
                <Icon name={k.icon} className="size-5" />
              </div>
            </button>
          )
        })}
      </div>

      {/* Main Directory Card */}
      <Card className="overflow-hidden border-[#0d0d0d]/20">
        {/* Filter & Search Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#0d0d0d]/12 bg-[#f7f7f9] px-5 py-3.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative w-full sm:w-72">
              <Icon name="search" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-[#2a2a2a]/45" />
              <Input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="ค้นหาชื่อ, Username, Email..."
                className="pr-8 pl-9"
              />
              {q && (
                <button
                  type="button"
                  onClick={() => setQ('')}
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-0.5 text-[#2a2a2a]/50 hover:bg-[#0d0d0d]/10 hover:text-[#0d0d0d]"
                  aria-label="ล้างคำค้นหา"
                >
                  <Icon name="x" className="size-3.5" />
                </button>
              )}
            </div>

            <Select value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)} className="w-48">
              <option value="">ทุกฝ่ายงาน</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </Select>

            {/* Status Segmented Filter */}
            <div className="inline-flex rounded-xl border border-[#0d0d0d]/15 bg-[#fffffe] p-0.5 text-xs font-semibold">
              {(
                [
                  { id: 'ALL', label: 'ทั้งหมด' },
                  { id: 'ACTIVE', label: 'ใช้งาน' },
                  { id: 'INACTIVE', label: 'ระงับ' },
                ] as const
              ).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setStatusFilter(s.id)}
                  className={`rounded-lg px-2.5 py-1.5 transition ${
                    statusFilter === s.id ? 'bg-[#0d0d0d] text-[#fffffe]' : 'text-[#2a2a2a]/70 hover:text-[#0d0d0d]'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <div className="text-xs text-[#2a2a2a]/70">
            แสดง <b className="text-[#0d0d0d] tabular-nums">{list.length}</b> จาก {users.length} บัญชี
          </div>
        </div>

        {/* Users Table */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-sm">
            <thead className="border-b border-[#0d0d0d]/10 bg-[#fffffe] text-left text-[11px] font-bold tracking-wider text-[#2a2a2a]/60 uppercase">
              <tr>
                <th className="px-5 py-3">ผู้ใช้งาน</th>
                <th className="px-3 py-3">Username</th>
                <th className="px-3 py-3">บทบาท</th>
                <th className="px-3 py-3">สังกัดฝ่ายงาน</th>
                <th className="px-3 py-3">สถานะบัญชี</th>
                <th className="px-5 py-3 text-right">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#0d0d0d]/8 bg-[#fffffe]">
              {list.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center">
                    <div className="mx-auto max-w-xs space-y-1">
                      <p className="text-sm font-semibold text-[#0d0d0d]">ไม่พบบัญชีผู้ใช้งาน</p>
                      <p className="text-xs text-[#2a2a2a]/60">ลองปรับคำค้นหา ตัวกรองบทบาท หรือฝ่ายงานใหม่อีกครั้ง</p>
                    </div>
                  </td>
                </tr>
              )}
              {list.map((u) => {
                const dept = deptById(u.deptId)
                const isMe = u.id === me?.id
                return (
                  <tr
                    key={u.id}
                    className={`transition hover:bg-[#fff2e8]/35 ${u.status === 'INACTIVE' ? 'bg-[#f7f7f9]/70 opacity-65' : ''}`}
                  >
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="relative">
                          <div
                            className="flex size-9 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold text-white shadow-xs"
                            style={{ background: dept?.color || '#ff8e3c' }}
                          >
                            {u.name.replace('ดร.', '').charAt(0)}
                          </div>
                          <span
                            className={`absolute -right-0.5 -bottom-0.5 size-2.5 rounded-full ring-2 ring-[#fffffe] ${
                              u.status === 'ACTIVE' ? 'bg-emerald-500' : 'bg-slate-400'
                            }`}
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 font-bold text-[#0d0d0d]">
                            <span className="truncate">{u.name}</span>
                            {isMe && (
                              <span className="rounded-full bg-[#ff8e3c]/25 px-1.5 py-0.5 text-[10px] font-bold text-[#8b3f08]">
                                คุณ
                              </span>
                            )}
                          </div>
                          <div className="truncate text-xs text-[#2a2a2a]/60">{u.email || '—'}</div>
                        </div>
                      </div>
                    </td>

                    <td className="px-3 py-3.5">
                      <code className="rounded-md bg-[#eff0f3] px-2 py-0.5 font-mono text-xs font-semibold text-[#0d0d0d]">
                        @{u.username}
                      </code>
                    </td>

                    <td className="px-3 py-3.5">
                      <div className="inline-flex flex-col items-start gap-0.5">
                        <span className={`rounded-lg px-2.5 py-0.5 text-xs font-bold ${ROLE_BADGE[u.role]}`}>
                          {ROLE_LABEL[u.role]}
                        </span>
                        {u.title && <span className="text-[11px] text-[#2a2a2a]/65">{u.title}</span>}
                      </div>
                    </td>

                    <td className="px-3 py-3.5">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#0d0d0d]/10 bg-[#f7f7f9] px-2.5 py-1 text-xs font-medium text-[#0d0d0d]">
                        <DeptDot color={dept?.color} className="size-2" />
                        <span>{dept?.name || 'ไม่ระบุ'}</span>
                      </span>
                    </td>

                    <td className="px-3 py-3.5">
                      <button
                        type="button"
                        disabled={isMe}
                        onClick={() => {
                          setUsers(users.map((x) => (x.id === u.id ? { ...x, status: x.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE' } : x)))
                          flash(u.status === 'ACTIVE' ? `ระงับบัญชี ${u.username} แล้ว` : `เปิดใช้งานบัญชี ${u.username} แล้ว`)
                        }}
                        className="inline-flex items-center gap-2 rounded-full border border-[#0d0d0d]/10 bg-[#f7f7f9] py-1 pr-2.5 pl-1 transition hover:border-[#0d0d0d]/30 disabled:cursor-not-allowed disabled:opacity-45"
                        aria-label="สลับสถานะ"
                      >
                        <span className={`relative h-5 w-9 rounded-full transition ${u.status === 'ACTIVE' ? 'bg-emerald-500' : 'bg-slate-300'}`}>
                          <span
                            className={`absolute top-0.5 size-4 rounded-full bg-white shadow transition-all ${
                              u.status === 'ACTIVE' ? 'left-[18px]' : 'left-0.5'
                            }`}
                          />
                        </span>
                        <span className={`text-xs font-bold ${u.status === 'ACTIVE' ? 'text-emerald-700' : 'text-slate-500'}`}>
                          {u.status === 'ACTIVE' ? 'ใช้งาน' : 'ระงับ'}
                        </span>
                      </button>
                    </td>

                    <td className="px-5 py-3.5">
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          title="รีเซ็ตรหัสผ่าน"
                          onClick={() => {
                            setCopied(false)
                            setReset({ u, pw: genPassword() })
                          }}
                          className="rounded-lg border border-[#0d0d0d]/10 bg-[#f7f7f9] p-1.5 text-[#2a2a2a]/75 transition hover:border-[#0d0d0d] hover:bg-[#fff2e8] hover:text-[#0d0d0d]"
                        >
                          <Icon name="key" className="size-4" />
                        </button>
                        <button
                          type="button"
                          title="แก้ไขข้อมูล"
                          onClick={() => setEdit({ ...u })}
                          className="rounded-lg border border-[#0d0d0d]/10 bg-[#f7f7f9] p-1.5 text-[#2a2a2a]/75 transition hover:border-[#0d0d0d] hover:bg-[#fff2e8] hover:text-[#0d0d0d]"
                        >
                          <Icon name="edit" className="size-4" />
                        </button>
                        <button
                          type="button"
                          title={isMe ? 'ไม่สามารถลบบัญชีของตัวเองได้' : 'ลบบัญชี'}
                          disabled={isMe}
                          onClick={() => {
                            if (confirm(`ลบบัญชี ${u.name}?`)) {
                              setUsers(users.filter((x) => x.id !== u.id))
                              flash('ลบบัญชีแล้ว')
                            }
                          }}
                          className="rounded-lg border border-[#0d0d0d]/10 bg-[#f7f7f9] p-1.5 text-[#2a2a2a]/75 transition hover:border-rose-500 hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-30"
                        >
                          <Icon name="trash" className="size-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Add / Edit User Modal */}
      <Modal
        open={!!edit}
        onClose={() => setEdit(null)}
        title={edit?.id ? 'แก้ไขบัญชีผู้ใช้งาน' : 'เพิ่มบัญชีผู้ใช้งานใหม่'}
        footer={
          <>
            <Button variant="secondary" onClick={() => setEdit(null)}>
              ยกเลิก
            </Button>
            <Button onClick={save} disabled={!edit?.name.trim() || !edit?.username.trim() || !edit?.password}>
              {edit?.id ? 'บันทึกการเปลี่ยนแปลง' : 'สร้างบัญชี'}
            </Button>
          </>
        }
      >
        {edit && (
          <div className="space-y-4">
            {/* Live Preview Header */}
            <div className="flex items-center gap-3 rounded-xl border border-[#0d0d0d]/12 bg-[#f7f7f9] p-3">
              <div
                className="flex size-10 shrink-0 items-center justify-center rounded-xl text-sm font-extrabold text-white"
                style={{ background: deptById(edit.deptId)?.color || '#ff8e3c' }}
              >
                {(edit.name || '?').replace('ดร.', '').charAt(0)}
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-bold text-[#0d0d0d]">{edit.name || 'ชื่อ-นามสกุลผู้ใช้'}</div>
                <div className="truncate text-xs text-[#2a2a2a]/60">
                  @{edit.username || 'username'} · {ROLE_LABEL[edit.role]}
                </div>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Field label="ชื่อ-นามสกุล" required>
                  <Input value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} placeholder="เช่น ดร.ธนากร เจริญวงศ์" />
                </Field>
              </div>
              <Field label="Username" required>
                <Input value={edit.username} onChange={(e) => setEdit({ ...edit, username: e.target.value })} placeholder="เช่น staff01" />
              </Field>
              <Field label="รหัสผ่าน" required>
                <div className="flex gap-1.5">
                  <Input type="text" value={edit.password} onChange={(e) => setEdit({ ...edit, password: e.target.value })} />
                  <button
                    type="button"
                    onClick={() => setEdit({ ...edit, password: genPassword() })}
                    className="shrink-0 rounded-xl border border-[#0d0d0d]/20 bg-[#f7f7f9] px-2.5 text-xs font-semibold text-[#0d0d0d] hover:bg-[#eff0f3]"
                    title="สุ่มรหัสผ่าน"
                  >
                    สุ่ม
                  </button>
                </div>
              </Field>
              <div className="sm:col-span-2">
                <Field label="Email">
                  <Input type="email" value={edit.email} onChange={(e) => setEdit({ ...edit, email: e.target.value })} placeholder="name@sp.ac.th" />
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
                  <Field label="ตำแหน่งผู้บริหาร">
                    <Input value={edit.title || ''} onChange={(e) => setEdit({ ...edit, title: e.target.value })} placeholder="เช่น ผู้อำนวยการ / รองผู้อำนวยการ" />
                  </Field>
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Reset Password Modal */}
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
        <p className="text-sm text-[#2a2a2a]/80">
          รหัสผ่านใหม่สำหรับ <b className="text-[#0d0d0d]">{reset?.u.name}</b> (@{reset?.u.username})
        </p>
        <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-[#0d0d0d]/15 bg-[#f7f7f9] px-4 py-3">
          <span className="font-mono text-lg font-bold tracking-wider text-[#0d0d0d]">{reset?.pw}</span>
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => {
                if (!reset) return
                setCopied(false)
                setReset({ ...reset, pw: genPassword() })
              }}
              className="rounded-lg border border-[#0d0d0d]/15 bg-[#fffffe] px-2.5 py-1.5 text-xs font-semibold text-[#0d0d0d] hover:bg-[#eff0f3]"
            >
              สุ่มใหม่
            </button>
            <button
              type="button"
              onClick={() => {
                if (!reset) return
                navigator.clipboard?.writeText(reset.pw)
                setCopied(true)
              }}
              className="rounded-lg border border-[#0d0d0d] bg-[#ff8e3c] px-2.5 py-1.5 text-xs font-bold text-[#0d0d0d] hover:bg-[#ff7e21]"
            >
              {copied ? 'คัดลอกแล้ว' : 'คัดลอก'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
