import { createContext, useContext, useEffect, useRef, useState, type ReactNode, type SetStateAction } from 'react'
import {
  type Appointment,
  type Category,
  type Department,
  type Email,
  type Proposal,
  type Routine,
  type User,
  type WorkHours,
  LOCATION_LABEL,
  seedAppointments,
  seedCategories,
  seedDepartments,
  seedEmails,
  seedRoutines,
  seedUsers,
  uid,
  thaiDate,
} from './data'

const SESSION_KEY = 'sp-execq-session-id'

function resolveSetState<T>(action: SetStateAction<T>, prev: T): T {
  return typeof action === 'function' ? (action as (p: T) => T)(prev) : action
}

function useStoreValue() {
  const [users, setUsersState] = useState<User[]>(seedUsers)
  const [departments, setDepartmentsState] = useState<Department[]>(seedDepartments)
  const [categories, setCategoriesState] = useState<Category[]>(seedCategories)
  const [appointments, setAppointments] = useState<Appointment[]>(seedAppointments)
  const [emails, setEmailsState] = useState<Email[]>(seedEmails)
  const [routines, setRoutinesState] = useState<Routine[]>(seedRoutines)
  const [workHours, setWorkHoursState] = useState<Record<string, WorkHours>>({
    u4: { start: '08:30', end: '16:30' },
    u5: { start: '08:30', end: '16:30' },
  })
  const [currentId, setCurrentId] = useState<string | null>(() => {
    try {
      return window.localStorage.getItem(SESSION_KEY)
    } catch {
      return null
    }
  })
  const [toast, setToast] = useState<string | null>(null)
  const dbReady = useRef(false)

  const mutate = (payload: Record<string, unknown>) => {
    if (!dbReady.current) return
    void fetch('/api/mutate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }).catch((err) => console.error('Sync failed:', err))
  }

  useEffect(() => {
    let active = true
    fetch('/api/state')
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(`HTTP ${res.status}`))))
      .then((data) => {
        if (!active || !data?.users) return
        dbReady.current = true
        setUsersState(data.users)
        setDepartmentsState(data.departments)
        setCategoriesState(data.categories)
        setAppointments(data.appointments)
        setEmailsState(data.emails)
        setRoutinesState(data.routines)
        setWorkHoursState(data.workHours)
      })
      .catch(() => {
        // Fallback to local in-memory seed data when API/DATABASE_URL is unavailable
      })
    return () => {
      active = false
    }
  }, [])

  const setUsers = (action: SetStateAction<User[]>) =>
    setUsersState((prev) => {
      const next = resolveSetState(action, prev)
      mutate({ type: 'SYNC_USERS', users: next })
      return next
    })

  const setDepartments = (action: SetStateAction<Department[]>) =>
    setDepartmentsState((prev) => {
      const next = resolveSetState(action, prev)
      mutate({ type: 'SYNC_DEPARTMENTS', departments: next })
      return next
    })

  const setCategories = (action: SetStateAction<Category[]>) =>
    setCategoriesState((prev) => {
      const next = resolveSetState(action, prev)
      mutate({ type: 'SYNC_CATEGORIES', categories: next })
      return next
    })

  const setEmails = (action: SetStateAction<Email[]>) =>
    setEmailsState((prev) => {
      const next = resolveSetState(action, prev)
      mutate({ type: 'SYNC_EMAILS', emails: next })
      return next
    })

  const setRoutines = (action: SetStateAction<Routine[]>) =>
    setRoutinesState((prev) => {
      const next = resolveSetState(action, prev)
      mutate({ type: 'SYNC_ROUTINES', routines: next })
      return next
    })

  const setWorkHours = (action: SetStateAction<Record<string, WorkHours>>) =>
    setWorkHoursState((prev) => {
      const next = resolveSetState(action, prev)
      mutate({ type: 'SYNC_WORK_HOURS', workHours: next })
      return next
    })

  const me = users.find((u) => u.id === currentId && u.status === 'ACTIVE') || null
  const executives = users.filter((u) => u.role === 'EXECUTIVE' && u.status === 'ACTIVE')
  const secretaries = users.filter((u) => u.role === 'SECRETARY' && u.status === 'ACTIVE')
  const userById = (id: string) => users.find((u) => u.id === id)
  const deptById = (id: string) => departments.find((d) => d.id === id)
  const catById = (id: string) => categories.find((c) => c.id === id)

  const flash = (msg: string) => {
    setToast(msg)
    window.setTimeout(() => setToast(null), 2600)
  }

  interface EmailMeta {
    requesterName?: string
    departmentName?: string
    executiveName?: string
    appointmentWhen?: string
    appointmentWhere?: string
  }

  const makeEmails = (to: string[], subject: string, body: string): Email[] => {
    const at = new Date().toISOString()
    return to.map((t) => ({ id: uid(), to: t, subject, body, at, read: false }))
  }

  const resolveRequester = (requesterId: string, deptId?: string) => {
    const reqUser = users.find((u) => u.id === requesterId)
    const dept = departments.find((d) => d.id === (deptId || reqUser?.deptId))
    return {
      name: reqUser?.name || '',
      deptName: dept?.name || '',
      label: reqUser?.name ? `${reqUser.name}${dept?.name ? ` (${dept.name})` : ''}` : dept?.name || '',
    }
  }

  const pushEmails = (newEmails: Email[], meta?: EmailMeta) => {
    if (!newEmails.length) return
    setEmailsState((prev) => [...newEmails, ...prev])

    const appUrl = typeof window !== 'undefined' ? window.location.origin : 'https://sp-execq.vercel.app'
    const messages = newEmails
      .map((em) => {
        const recipient = users.find((u) => u.id === em.to)
        return recipient?.email
          ? { to: recipient.email, subject: em.subject, body: em.body, recipientName: recipient.name, appUrl, ...meta }
          : null
      })
      .filter((m): m is { to: string; subject: string; body: string; recipientName: string; appUrl: string } & EmailMeta => m !== null)

    if (messages.length > 0) {
      fetch('/api/send-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages }),
      }).catch(() => {
        // Ignore network errors (e.g., local Vite dev without Vercel serverless)
      })
    }
  }

  const log = (a: Appointment, action: string, note?: string): Appointment => ({
    ...a,
    history: [...a.history, { at: new Date().toISOString(), by: me?.name || 'ระบบ', action, note }],
  })

  const updateAndSync = (id: string, fn: (a: Appointment) => Appointment, newEmails: Email[] = [], meta?: EmailMeta) => {
    const current = appointments.find((a) => a.id === id)
    if (!current) return
    const nextAppt = fn(current)
    setAppointments((prev) => prev.map((a) => (a.id === id ? nextAppt : a)))
    pushEmails(newEmails, meta)
    mutate({ type: 'UPSERT_APPOINTMENT', appointment: nextAppt, emails: newEmails })
  }

  const when = (a: { date: string; start: string; end: string }) => `${thaiDate(a.date)} ${a.start}–${a.end} น.`
  const where = (a: Pick<Proposal, 'locationType' | 'locationDetail'>) =>
    `${LOCATION_LABEL[a.locationType]}${a.locationDetail ? ` (${a.locationDetail})` : ''}`

  return {
    users,
    setUsers,
    departments,
    setDepartments,
    categories,
    setCategories,
    appointments,
    emails,
    setEmails,
    routines,
    setRoutines,
    workHours,
    setWorkHours,
    me,
    executives,
    userById,
    deptById,
    catById,
    toast,
    flash,

    login(username: string, password: string): string | null {
      const u = users.find((x) => x.username === username.trim())
      if (!u || u.password !== password) return 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง'
      if (u.status === 'INACTIVE') return 'บัญชีนี้ถูกปิดการใช้งาน กรุณาติดต่อผู้ดูแลระบบ'
      setCurrentId(u.id)
      try {
        window.localStorage.setItem(SESSION_KEY, u.id)
      } catch {
        // ignore storage errors
      }
      return null
    },
    logout() {
      setCurrentId(null)
      try {
        window.localStorage.removeItem(SESSION_KEY)
      } catch {
        // ignore storage errors
      }
    },

    createRequest(data: Omit<Appointment, 'id' | 'history' | 'createdAt' | 'notes' | 'status'>, editId?: string) {
      const req = resolveRequester(data.requesterId || me?.id || '', data.deptId || me?.deptId)
      const execName = userById(data.execId)?.name || ''
      const meta: EmailMeta = {
        requesterName: req.name || me?.name || '',
        departmentName: req.deptName,
        executiveName: execName,
        appointmentWhen: when(data),
        appointmentWhere: where(data),
      }
      const newEmails = makeEmails(
        secretaries.map((s) => s.id),
        `คำขอใหม่${data.urgency === 'URGENT' ? ' (ด่วน)' : ''}: ${data.title}`,
        `${req.label || me?.name || 'ผู้จอง'} ส่งคำขอเข้าพบ ${when(data)}`,
      )
      if (editId) {
        updateAndSync(editId, (a) => log({ ...a, ...data, status: 'PENDING', proposal: undefined }, 'แก้ไขและส่งคำขอใหม่'), newEmails, meta)
      } else {
        const a: Appointment = {
          ...data,
          id: uid(),
          status: 'PENDING',
          notes: [],
          createdAt: new Date().toISOString(),
          history: [{ at: new Date().toISOString(), by: me?.name || '', action: 'ส่งคำขอจองคิว' }],
        }
        setAppointments((p) => [...p, a])
        pushEmails(newEmails, meta)
        mutate({ type: 'UPSERT_APPOINTMENT', appointment: a, emails: newEmails })
      }
      flash('ส่งคำขอเรียบร้อย สถานะ: รออนุมัติ — แจ้งเลขานุการทาง Email แล้ว')
    },

    // secretary / executive direct calendar entries
    addEntry(data: Omit<Appointment, 'id' | 'history' | 'createdAt' | 'notes' | 'status'>) {
      const a: Appointment = {
        ...data,
        id: uid(),
        status: 'APPROVED',
        notes: [],
        createdAt: new Date().toISOString(),
        history: [{ at: new Date().toISOString(), by: me?.name || '', action: data.kind === 'BLOCK' ? 'บล็อกช่วงเวลา' : 'เพิ่มรายการในปฏิทิน' }],
      }
      setAppointments((p) => [...p, a])
      mutate({ type: 'UPSERT_APPOINTMENT', appointment: a })
      flash(data.kind === 'BLOCK' ? 'บล็อกช่วงเวลาแล้ว ปฏิทินร่วมอัปเดตเรียบร้อย' : 'เพิ่มรายการในปฏิทินแล้ว')
    },
    removeEntry(id: string) {
      setAppointments((p) => p.filter((a) => a.id !== id))
      mutate({ type: 'DELETE_APPOINTMENT', id })
      flash('ลบรายการแล้ว')
    },
    toggleConfidential(id: string) {
      updateAndSync(id, (a) => log({ ...a, confidential: !a.confidential }, a.confidential ? 'ยกเลิกการซ่อนชื่อฝ่าย' : 'ตั้งเป็นความลับ (ซ่อนชื่อฝ่าย)'))
    },

    approve(a: Appointment) {
      const req = resolveRequester(a.requesterId, a.deptId)
      const meta: EmailMeta = {
        requesterName: req.name,
        departmentName: req.deptName,
        executiveName: userById(a.execId)?.name || '',
        appointmentWhen: when(a),
        appointmentWhere: where(a),
      }
      const newEmails = makeEmails(
        [a.requesterId, a.execId],
        `อนุมัติคำขอ: ${a.title}`,
        `นัดหมาย ${when(a)}${req.label ? ` · ผู้ขอเข้าพบ: ${req.label}` : ''} ได้รับการอนุมัติแล้ว`,
      )
      updateAndSync(a.id, (x) => log({ ...x, status: 'APPROVED', execReschedule: undefined }, 'อนุมัติคำขอ'), newEmails, meta)
      flash('อนุมัติแล้ว และแจ้งผู้จองทาง Email')
    },
    reject(a: Appointment, reason: string) {
      const req = resolveRequester(a.requesterId, a.deptId)
      const meta: EmailMeta = {
        requesterName: req.name,
        departmentName: req.deptName,
        executiveName: userById(a.execId)?.name || '',
        appointmentWhen: when(a),
      }
      const newEmails = makeEmails([a.requesterId], `ปฏิเสธคำขอ: ${a.title}`, `เหตุผล: ${reason}`)
      updateAndSync(a.id, (x) => log({ ...x, status: 'REJECTED', reason }, 'ปฏิเสธคำขอ', reason), newEmails, meta)
      flash('ปฏิเสธคำขอแล้ว และแจ้งผู้จองทาง Email')
    },
    propose(a: Appointment, p: Proposal) {
      const req = resolveRequester(a.requesterId, a.deptId)
      const meta: EmailMeta = {
        requesterName: req.name,
        departmentName: req.deptName,
        executiveName: userById(a.execId)?.name || '',
        appointmentWhen: when(p),
        appointmentWhere: where(p),
      }
      const detail = `${when(p)} · ${where(p)}${p.note ? ` — ${p.note}` : ''}`
      const newEmails = makeEmails(
        [a.requesterId],
        `เสนอวันเวลาและสถานที่ใหม่: ${a.title}`,
        `เสนอเป็น ${when(p)} สถานที่: ${where(p)}${p.note ? ` หมายเหตุ: ${p.note}` : ''}`,
      )
      updateAndSync(a.id, (x) => log({ ...x, status: 'RESCHEDULE', proposal: p, execReschedule: undefined }, 'เสนอวันเวลาและสถานที่ใหม่', detail), newEmails, meta)
      flash('ส่งข้อเสนอวันเวลาและสถานที่ใหม่ให้ผู้จองแล้ว')
    },
    cancel(a: Appointment, reason: string) {
      const req = resolveRequester(a.requesterId, a.deptId)
      const meta: EmailMeta = {
        requesterName: req.name,
        departmentName: req.deptName,
        executiveName: userById(a.execId)?.name || '',
        appointmentWhen: when(a),
      }
      const to = [a.requesterId, a.execId, ...secretaries.map((s) => s.id)].filter((x) => x !== me?.id)
      const newEmails = makeEmails(
        to,
        `ยกเลิกนัดหมาย: ${a.title}`,
        `นัดหมาย ${when(a)}${req.label ? ` · ผู้ขอเข้าพบ: ${req.label}` : ''} ถูกยกเลิก เหตุผล: ${reason}`,
      )
      updateAndSync(a.id, (x) => log({ ...x, status: 'CANCELLED', reason }, 'ยกเลิกนัดหมาย', reason), newEmails, meta)
      flash('ยกเลิกนัดหมายแล้ว ช่วงเวลาในปฏิทินถูกปล่อยว่าง')
    },
    acceptProposal(a: Appointment) {
      if (!a.proposal) return
      const p = a.proposal
      const req = resolveRequester(a.requesterId, a.deptId)
      const meta: EmailMeta = {
        requesterName: req.name,
        departmentName: req.deptName,
        executiveName: userById(a.execId)?.name || '',
        appointmentWhen: when(p),
        appointmentWhere: where(p),
      }
      const newEmails = makeEmails(
        [a.execId, ...secretaries.map((s) => s.id)],
        `ยืนยันวันเวลาและสถานที่ใหม่: ${a.title}`,
        `ผู้จอง${req.label ? ` (${req.label})` : ''} ยืนยัน ${when(p)} สถานที่: ${where(p)}`,
      )
      updateAndSync(
        a.id,
        (x) =>
          log(
            {
              ...x,
              date: p.date,
              start: p.start,
              end: p.end,
              locationType: p.locationType,
              locationDetail: p.locationDetail,
              proposal: undefined,
              status: 'APPROVED',
            },
            'ผู้จองยืนยันวันเวลาและสถานที่ใหม่',
            `${when(p)} · ${where(p)}`,
          ),
        newEmails,
        meta,
      )
      flash('ยืนยันวันเวลาและสถานที่ใหม่แล้ว')
    },
    declineProposal(a: Appointment, reason: string) {
      const req = resolveRequester(a.requesterId, a.deptId)
      const meta: EmailMeta = {
        requesterName: req.name,
        departmentName: req.deptName,
        executiveName: userById(a.execId)?.name || '',
        appointmentWhen: when(a),
      }
      const newEmails = makeEmails(
        secretaries.map((s) => s.id),
        `ไม่ยอมรับวันเวลาและสถานที่ใหม่: ${a.title}`,
        `${req.label ? `${req.label} ไม่ยอมรับข้อเสนอใหม่ · ` : ''}เหตุผล: ${reason}`,
      )
      updateAndSync(a.id, (x) => log({ ...x, status: 'CANCELLED', proposal: undefined, reason }, 'ผู้จองไม่ยอมรับข้อเสนอใหม่', reason), newEmails, meta)
      flash('แจ้งไม่ยอมรับข้อเสนอใหม่แล้ว')
    },
    execRequestReschedule(a: Appointment, reason: string) {
      const req = resolveRequester(a.requesterId, a.deptId)
      const meta: EmailMeta = {
        requesterName: req.name,
        departmentName: req.deptName,
        executiveName: userById(a.execId)?.name || '',
        appointmentWhen: when(a),
      }
      const newEmails = makeEmails(
        secretaries.map((s) => s.id),
        `ผู้บริหารขอเลื่อนนัด: ${a.title}`,
        `${req.label ? `ผู้จอง: ${req.label} · ` : ''}${reason}`,
      )
      updateAndSync(a.id, (x) => log({ ...x, execReschedule: { reason, at: new Date().toISOString() } }, 'ผู้บริหารขอเลื่อนนัด', reason), newEmails, meta)
      flash('แจ้งขอเลื่อนนัดถึงเลขานุการแล้ว')
    },
    addNote(a: Appointment, text: string) {
      const req = resolveRequester(a.requesterId, a.deptId)
      const senderDept = me?.deptId ? deptById(me.deptId)?.name : ''
      const senderLabel = me?.role === 'EXECUTIVE' ? 'ผู้บริหาร' : `ผู้จอง (${me?.name || ''}${senderDept ? ` · ${senderDept}` : ''})`
      const meta: EmailMeta = {
        requesterName: req.name || me?.name || '',
        departmentName: req.deptName || senderDept,
        executiveName: userById(a.execId)?.name || '',
        appointmentWhen: when(a),
      }
      const newEmails = makeEmails(secretaries.map((s) => s.id), `ข้อความจาก${senderLabel}: ${a.title}`, text)
      updateAndSync(a.id, (x) => ({ ...x, notes: [...x.notes, { at: new Date().toISOString(), by: me?.name || '', text }] }), newEmails, meta)
      flash('ส่งข้อความถึงเลขานุการแล้ว')
    },
    sendDailySummary(execId: string, count: number) {
      const newEmails = makeEmails([execId], 'สรุปตารางงานประจำวัน', `วันนี้ท่านมีนัดหมาย ${count} รายการ`)
      pushEmails(newEmails)
      mutate({ type: 'ADD_EMAILS', emails: newEmails })
      flash('ส่ง Email สรุปตารางประจำวันแล้ว')
    },
  }
}

type Store = ReturnType<typeof useStoreValue>
const Ctx = createContext<Store | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const value = useStoreValue()
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useStore() {
  const s = useContext(Ctx)
  if (!s) throw new Error('StoreProvider missing')
  return s
}
