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
}
export interface WorkHours {
  start: string
  end: string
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
  const mon = startOfWeek(new Date())
  const d = (n: number) => toKey(addDays(mon, n))
  const now = new Date().toISOString()
  const base = (p: Partial<Appointment> & Pick<Appointment, 'id' | 'date' | 'start' | 'end' | 'title' | 'requesterId' | 'deptId' | 'status'>): Appointment => ({
    execId: 'u4',
    detail: '',
    categoryId: 'c2',
    urgency: 'NORMAL',
    locationType: 'OFFICE',
    attendeeCount: 1,
    files: [],
    kind: 'REQUEST',
    confidential: false,
    notes: [],
    history: [{ at: now, by: 'ระบบ', action: 'สร้างคำขอ' }],
    createdAt: now,
    ...p,
  })
  return [
    base({ id: 'a1', date: d(0), start: '13:00', end: '14:00', title: 'นำเสนอแผนการตลาดไตรมาส 3', detail: 'นำเสนอแผนกลยุทธ์การตลาดและงบประมาณที่เกี่ยวข้อง', requesterId: 'u1', deptId: 'd2', status: 'APPROVED', categoryId: 'c1', files: ['แผนการตลาด_Q3.pdf'] }),
    base({ id: 'a2', date: d(1), start: '10:00', end: '11:00', title: 'รายงานผลการทดลองต้นแบบ', detail: 'รายงานผลการทดสอบต้นแบบเซนเซอร์ระยะที่ 2', requesterId: 'u2', deptId: 'd3', status: 'APPROVED', locationType: 'MEETING_ROOM', locationDetail: 'ห้องประชุม 3', attendeeCount: 5, files: ['ผลการทดลอง.pdf', 'ภาพประกอบ.zip'] }),
    base({ id: 'a3', date: d(1), start: '14:00', end: '15:30', title: 'หารือการปรับโครงสร้างงบประมาณ', detail: 'ประเด็นอ่อนไหว', requesterId: 'u8', deptId: 'd1', status: 'APPROVED', confidential: true, categoryId: 'c4' }),
    base({ id: 'a4', date: d(2), start: '09:30', end: '10:30', title: 'ขอลงนามบันทึกความร่วมมือกับบริษัท ABC', detail: 'ลงนาม MOU ความร่วมมือด้านการบ่มเพาะสตาร์ทอัพ', requesterId: 'u1', deptId: 'd2', status: 'PENDING', urgency: 'URGENT', categoryId: 'c3', attendeeCount: 3, external: { name: 'คุณวิชัย ตั้งมั่น', org: 'บริษัท ABC จำกัด', count: 3 }, files: ['MOU_draft_v3.docx'] }),
    base({ id: 'a5', date: d(2), start: '13:30', end: '14:30', title: 'ทบทวนระบบเครือข่ายใหม่', detail: 'นำเสนอสถาปัตยกรรมระบบเครือข่ายใหม่', requesterId: 'u8', deptId: 'd1', status: 'PENDING', execId: 'u5', locationType: 'ONLINE', locationDetail: 'https://meet.google.com/abc-defg-hij' }),
    base({ id: 'a6', date: d(3), start: '08:30', end: '12:00', title: 'ภารกิจตรวจเยี่ยมพื้นที่ภาคเหนือ', detail: 'ตรวจเยี่ยมศูนย์บ่มเพาะ จ.เชียงใหม่', requesterId: 'u3', deptId: 'd0', status: 'APPROVED', kind: 'MISSION', locationType: 'OFFSITE', locationDetail: 'จ.เชียงใหม่' }),
    base({ id: 'a7', date: d(4), start: '11:00', end: '12:00', title: 'ติดตามความคืบหน้าโครงการ Smart Lab', detail: 'อัปเดตสถานะโครงการ', requesterId: 'u2', deptId: 'd3', status: 'PENDING', urgency: 'URGENT' }),
    base({ id: 'a8', date: d(0), start: '15:00', end: '16:00', title: 'ไม่ว่าง', detail: 'ภารกิจส่วนตัว', requesterId: 'u4', deptId: 'd0', status: 'APPROVED', kind: 'BLOCK' }),
    base({ id: 'a9', date: d(7), start: '10:00', end: '11:00', title: 'ขอปรึกษาเรื่องงบลงทุน', detail: 'งบลงทุนครุภัณฑ์ปี 2569', requesterId: 'u1', deptId: 'd2', status: 'RESCHEDULE', categoryId: 'c4', proposal: { date: d(8), start: '14:00', end: '15:00', locationType: 'MEETING_ROOM', locationDetail: 'ห้องประชุม 2', note: 'ผู้อำนวยการติดภารกิจช่วงเช้า ขอเสนอเป็นช่วงบ่ายวันถัดไปที่ห้องประชุม 2' } }),
    base({ id: 'a10', date: d(-3), start: '10:00', end: '11:00', title: 'ขออนุมัติจัดงาน Open House', detail: '', requesterId: 'u1', deptId: 'd2', status: 'REJECTED', reason: 'ช่วงเวลาซ้อนกับงานพิธีสำคัญ ขอให้จองใหม่หลังวันที่ 15', categoryId: 'c1' }),
    base({ id: 'a11', date: d(-5), start: '13:00', end: '14:00', title: 'รายงานงบการเงินไตรมาส', detail: '', requesterId: 'u8', deptId: 'd4', status: 'APPROVED', categoryId: 'c4' }),
    base({ id: 'a12', date: d(-8), start: '09:00', end: '10:00', title: 'นำเสนอระบบ ERP', detail: '', requesterId: 'u2', deptId: 'd5', status: 'APPROVED', execId: 'u5' }),
    base({ id: 'a13', date: d(-10), start: '14:00', end: '15:00', title: 'หารือกับมหาวิทยาลัยพันธมิตร', detail: '', requesterId: 'u2', deptId: 'd3', status: 'CANCELLED', reason: 'ผู้เข้าพบติดภารกิจ' }),
    base({ id: 'a14', date: d(8), start: '09:00', end: '10:00', title: 'ประชุมคณะกรรมการบริหารความเสี่ยง', detail: '', requesterId: 'u8', deptId: 'd1', status: 'APPROVED', execId: 'u5', locationType: 'MEETING_ROOM' }),
  ]
}

export function seedEmails(): Email[] {
  const now = new Date().toISOString()
  return [
    { id: 'e1', to: 'u1', subject: 'อนุมัติคำขอ: นำเสนอแผนการตลาดไตรมาส 3', body: 'คำขอเข้าพบผู้อำนวยการของท่านได้รับการอนุมัติแล้ว', at: now, read: false },
    { id: 'e2', to: 'u1', subject: 'เสนอวันเวลาใหม่: ขอปรึกษาเรื่องงบลงทุน', body: 'เลขานุการเสนอวันเวลาใหม่ กรุณายืนยันในระบบ', at: now, read: false },
    { id: 'e3', to: 'u3', subject: 'คำขอใหม่ (ด่วน): ขอลงนามบันทึกความร่วมมือกับบริษัท ABC', body: 'มีคำขอจองคิวใหม่รอการพิจารณา', at: now, read: false },
    { id: 'e4', to: 'u4', subject: 'สรุปตารางงานประจำวัน', body: 'วันนี้ท่านมีนัดหมาย 2 รายการ', at: now, read: false },
  ]
}
