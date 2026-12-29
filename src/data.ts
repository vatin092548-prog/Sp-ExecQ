export type Role = 'STAFF' | 'SECRETARY' | 'EXECUTIVE' | 'ADMIN'
export type Status = 'PENDING' | 'APPROVED' | 'RESCHEDULE' | 'REJECTED' | 'CANCELLED'
export type Kind = 'REQUEST' | 'MISSION' | 'BLOCK'
export type LocationType = 'OFFICE' | 'MEETING_ROOM' | 'OFFSITE' | 'ONLINE'

export interface Department {
  id: string
  name: string
  color: string
}
export interface Category {
  id: string
  name: string
}
export interface User {
  id: string
  username: string
  password: string
  name: string
  role: Role
  deptId: string
  status: 'ACTIVE' | 'INACTIVE'
  email: string
  title?: string
}
export interface LogEntry {
  at: string
  by: string
  action: string
  note?: string
}
export interface Proposal {
  date: string
  start: string
  end: string
  locationType: LocationType
  locationDetail?: string
  note: string
}
export interface Appointment {
  id: string
  execId: string
  date: string
  start: string
  end: string
  title: string
  detail: string
  categoryId: string
  categoryDetail?: string
  urgency: 'NORMAL' | 'URGENT'
  locationType: LocationType
  locationDetail?: string
  attendeeCount?: number
  files: string[]
  external?: { name: string; org: string; count: number }
  requesterId: string
  deptId: string
  status: Status
  kind: Kind
  confidential: boolean
  proposal?: Proposal
  execReschedule?: { reason: string; at: string }
  reason?: string
  notes: { at: string; by: string; text: string }[]
  history: LogEntry[]
  createdAt: string
}
export interface Email {
  id: string
  to: string
  subject: string
  body: string
  at: string
  read: boolean
}
export interface Routine {
  id: string
  execId: string
  weekday: number // 1=Mon
  start: string
  end: string
  title: string
  month?: string // 'YYYY-MM' or undefined/'ALL' for every month
}
export interface WorkHoursRange {
  start: string
  end: string
  lunchStart?: string
  lunchEnd?: string
}
export interface WorkHours extends WorkHoursRange {
  monthly?: Record<string, WorkHoursRange>
}

export function resolveWorkHours(wh: WorkHours | undefined, dateKey: string): WorkHoursRange {
  const base: WorkHoursRange = {
    start: wh?.start || '08:30',
    end: wh?.end || '16:30',
    lunchStart: wh?.lunchStart,
    lunchEnd: wh?.lunchEnd,
  }
  const ym = dateKey.slice(0, 7)
  const override = wh?.monthly?.[ym]
  return override ? { ...override } : base
}

export function routineAppliesToDate(r: Routine, dateKey: string): boolean {
  const wd = ((fromKey(dateKey).getDay() + 6) % 7) + 1
  if (r.weekday !== wd) return false
  if (!r.month || r.month === 'ALL') return true
  return r.month === dateKey.slice(0, 7)
}

export function formatMonthLabel(ym?: string, short = false): string {
  if (!ym || ym === 'ALL') return 'ทุกเดือน'
  const [y, m] = ym.split('-').map(Number)
  if (!y || !m) return ym
  return new Date(y, m - 1, 1).toLocaleDateString('th-TH', { month: short ? 'short' : 'long', year: 'numeric' })
}

export const ROLE_LABEL: Record<Role, string> = {
  STAFF: 'พนักงาน',
  SECRETARY: 'เลขานุการ',
  EXECUTIVE: 'ผู้บริหาร',
  ADMIN: 'ผู้ดูแลระบบ',
}
export const STATUS_LABEL: Record<Status, string> = {
  PENDING: 'รออนุมัติ',
  APPROVED: 'อนุมัติแล้ว',
  RESCHEDULE: 'ขอเลื่อนนัด',
  REJECTED: 'ปฏิเสธ',
  CANCELLED: 'ยกเลิก',
}
export const STATUS_STYLE: Record<Status, string> = {
  PENDING: 'bg-amber-50 text-amber-800 ring-amber-200',
  APPROVED: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  RESCHEDULE: 'bg-sky-50 text-sky-800 ring-sky-200',
  REJECTED: 'bg-rose-50 text-rose-800 ring-rose-200',
  CANCELLED: 'bg-stone-100 text-stone-600 ring-stone-200',
}
export const LOCATION_LABEL: Record<LocationType, string> = {
  OFFICE: 'ห้องทำงานผู้บริหาร',
  MEETING_ROOM: 'ห้องประชุมภายในอุทยานวิทยาศาสตร์',
  OFFSITE: 'นอกสถานที่',
  ONLINE: 'ประชุมออนไลน์',
}

// ---------- date helpers ----------
export const pad = (n: number) => String(n).padStart(2, '0')
export const toKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const fromKey = (k: string) => {
  const [y, m, d] = k.split('-').map(Number)
  return new Date(y, m - 1, d)
}
export const addDays = (d: Date, n: number) => {
  const x = new Date(d)
  x.setDate(x.getDate() + n)
  return x
}
export const startOfWeek = (d: Date) => {
  const x = new Date(d)
  const day = (x.getDay() + 6) % 7
  x.setDate(x.getDate() - day)
  return x
}
export const toMin = (t: string) => {
  const [h, m] = t.split(':').map(Number)
  return h * 60 + m
}
export const thaiDate = (k: string, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' }) =>
  fromKey(k).toLocaleDateString('th-TH', opts)
export const thaiDateTime = (iso: string) =>
  new Date(iso).toLocaleString('th-TH', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
export const todayKey = () => toKey(new Date())
export const uid = () => Math.random().toString(36).slice(2, 9)
export const overlaps = (a: { date: string; start: string; end: string }, b: { date: string; start: string; end: string }) =>
  a.date === b.date && toMin(a.start) < toMin(b.end) && toMin(b.start) < toMin(a.end)

// ---------- seed ----------
export const seedDepartments: Department[] = [
  { id: 'd2', name: 'ศูนย์บ่มเพาะวิสาหกิจ', color: '#d97706' },
  { id: 'd0', name: 'สำนักงานกลาง', color: '#334155' },
  { id: 'd6', name: 'สถานพัฒนาความเป็นผู้ประกอบการนักศึกษา', color: '#0891b2' },
  { id: 'd1', name: 'ฝ่ายยุทธศาสตร์และแผน', color: '#2563eb' },
  { id: 'd3', name: 'ศูนย์ทรัพย์สินทางปัญญา', color: '#059669' },
  { id: 'd4', name: 'สำนักงานความร่วมมืออุตสาหกรรม', color: '#9333ea' },
  { id: 'd7', name: 'ฝ่ายประชาสัมพันธ์และสื่อสารองค์กร', color: '#db2777' },
  { id: 'd5', name: 'ฝ่ายโครงสร้างพื้นฐานด้านวิทยาศาสตร์ เทคโนโลยีและนวัตกรรม', color: '#e11d48' },
  { id: 'd8', name: 'ศูนย์นวัตกรรมการออกแบบ', color: '#65a30d' },
  { id: 'd9', name: 'Business Acceleration Platform', color: '#4f46e5' },
  { id: 'd10', name: 'แผนงานโครงการนวัตกรรมแบบเปิด', color: '#0d9488' },
  { id: 'd11', name: 'อุทยานวิทยาศาสตร์ภูมิภาค ภาคใต้', color: '#ca8a04' },
]

// ---------- business rules ----------
/** Staff may cancel only up to the day before the appointment (not on the day itself). */
export const canStaffCancel = (a: Appointment) => (a.status === 'PENDING' || a.status === 'APPROVED') && a.date > todayKey()
export const seedCategories: Category[] = [
  { id: 'c1', name: 'เสนอเพื่อพิจารณา/ลงนาม' },
  { id: 'c2', name: 'รายงานความก้าวหน้า' },
  { id: 'c3', name: 'หารือความร่วมมือ' },
  { id: 'c4', name: 'งบประมาณ' },
  { id: 'c5', name: 'อื่น ๆ' },
]
export const seedUsers: User[] = [
  { id: 'u1', username: 'staff', password: '1234', name: 'ณัฐธิดา วงศ์ประเสริฐ', role: 'STAFF', deptId: 'd2', status: 'ACTIVE', email: 'nattida@sp.ac.th' },
  { id: 'u2', username: 'staff2', password: '1234', name: 'กิตติพงษ์ ศรีสุข', role: 'STAFF', deptId: 'd3', status: 'ACTIVE', email: 'kittipong@sp.ac.th' },
  { id: 'u3', username: 'secretary', password: '1234', name: 'พิมพ์ชนก แก้วมณี', role: 'SECRETARY', deptId: 'd0', status: 'ACTIVE', email: 'pimchanok@sp.ac.th' },
  { id: 'u4', username: 'director', password: '1234', name: 'ดร.ธนากร เจริญวงศ์', role: 'EXECUTIVE', deptId: 'd0', status: 'ACTIVE', email: 'thanakorn@sp.ac.th', title: 'ผู้อำนวยการ' },
  { id: 'u5', username: 'deputy', password: '1234', name: 'ดร.ศิริพร อินทรสุวรรณ', role: 'EXECUTIVE', deptId: 'd0', status: 'ACTIVE', email: 'siriporn@sp.ac.th', title: 'รองผู้อำนวยการ' },
  { id: 'u6', username: 'admin', password: '1234', name: 'วีรยุทธ ทองดี', role: 'ADMIN', deptId: 'd5', status: 'ACTIVE', email: 'weerayut@sp.ac.th' },
  { id: 'u7', username: 'staff3', password: '1234', name: 'สมศักดิ์ ใจดี', role: 'STAFF', deptId: 'd4', status: 'INACTIVE', email: 'somsak@sp.ac.th' },
  { id: 'u8', username: 'staff4', password: '1234', name: 'อรวรรณ พรหมมา', role: 'STAFF', deptId: 'd1', status: 'ACTIVE', email: 'orawan@sp.ac.th' },
]
export const seedRoutines: Routine[] = [
  { id: 'r1', execId: 'u4', weekday: 1, start: '09:00', end: '10:30', title: 'ประชุมผู้บริหารประจำสัปดาห์' },
  { id: 'r2', execId: 'u5', weekday: 1, start: '09:00', end: '10:30', title: 'ประชุมผู้บริหารประจำสัปดาห์' },
  { id: 'r3', execId: 'u4', weekday: 5, start: '15:00', end: '16:00', title: 'สรุปงานประจำสัปดาห์' },
]

export function seedAppointments(): Appointment[] {
  return []
}

export function seedEmails(): Email[] {
  return []
}
