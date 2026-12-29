import { useEffect, useMemo, useState } from 'react'
import { LOCATION_LABEL, ROLE_LABEL, type LocationType, type Role, type Status } from '../data'
import { Icon, StatusBadge } from './ui'

type SectionTab = 'guide' | 'legend' | 'faq'

interface GuideStep {
  title: string
  where: string
  desc: string
  icon: string
  tip?: string
}

interface FaqItem {
  q: string
  a: string
}

interface RoleGuide {
  tagline: string
  summary: string
  dockMenus: { label: string; icon: string; desc: string }[]
  steps: GuideStep[]
  faqs: FaqItem[]
}

const ROLE_ORDER: Role[] = ['STAFF', 'SECRETARY', 'EXECUTIVE', 'ADMIN']

const ROLE_GUIDES: Record<Role, RoleGuide> = {
  STAFF: {
    tagline: 'ดูตารางว่าง · ส่งคำขอ · ติดตามผล',
    summary: 'ตรวจสอบเวลาว่างของผู้บริหาร ส่งคำขอเข้าพบ และติดตามสถานะอนุมัติได้ครบในหน้าเดียว',
    dockMenus: [
      { label: 'ปฏิทินผู้บริหาร', icon: 'calendar', desc: 'ดูช่วงเวลาว่างแบบวัน / สัปดาห์ / เดือน' },
      { label: 'คำขอของฉัน', icon: 'list', desc: 'เช็กสถานะ ตอบรับเวลาใหม่ หรือยกเลิก' },
      { label: 'ปุ่ม + จองคิว', icon: 'plus', desc: 'เปิดฟอร์มขอเข้าพบได้จากทุกหน้า' },
    ],
    steps: [
      {
        title: 'ดูช่วงเวลาว่างบนปฏิทิน',
        where: 'เมนู: ปฏิทินผู้บริหาร',
        desc: 'เช็กวันและเวลาที่ผู้บริหารว่างก่อนส่งคำขอ ช่วงที่มีภารกิจส่วนตัวจะแสดงเป็น "ไม่ว่าง" เพื่อความเป็นส่วนตัว',
        icon: 'calendar',
        tip: 'คลิกที่ช่องเวลาบนปฏิทินเพื่อดูช่วงเวลาได้ทันที',
      },
      {
        title: 'กรอกฟอร์มส่งคำขอจองคิว',
        where: 'ปุ่ม: + จองคิว (แถบล่าง)',
        desc: 'ระบุวันที่ เวลา สถานที่ หัวข้อ ความเร่งด่วน (ปกติ / ด่วน) และแนบเอกสารประกอบหากมี',
        icon: 'plus',
        tip: 'หากมีบุคคลภายนอกร่วมเข้าพบ สามารถกรอกชื่อ-หน่วยงานเพิ่มเติมได้',
      },
      {
        title: 'ติดตามผลและตอบรับนัดหมาย',
        where: 'เมนู: คำขอของฉัน / กระดิ่งแจ้งเตือน',
        desc: 'ดูสถานะคำขอทั้งหมด หากเลขานุการเสนอเวลาใหม่ (ขอเลื่อนนัด) สามารถกดยืนยันเวลาใหม่ได้ทันที',
        icon: 'bell',
      },
    ],
    faqs: [
      {
        q: 'ทำไมบางช่วงเวลาในปฏิทินถึงขึ้นว่า "ไม่ว่าง" โดยไม่เห็นชื่อเรื่อง?',
        a: 'รายการที่เป็นภารกิจลับหรือเวลาส่วนตัวของผู้บริหาร ระบบจะซ่อนรายละเอียดไว้ โดยแสดงเฉพาะสถานะไม่ว่างเพื่อให้เลือกเวลาอื่นแทน',
      },
      {
        q: 'ถ้าต้องการยกเลิกคำขอที่ส่งไปแล้ว ทำอย่างไร?',
        a: 'ไปที่เมนู "คำขอของฉัน" เลือกรายการที่ต้องการ แล้วกดปุ่มยกเลิกพร้อมระบุเหตุผล ระบบจะแจ้งเตือนเลขานุการทันที',
      },
      {
        q: 'เมื่อเลขานุการกด "ขอเลื่อนนัด" ต้องทำอย่างไรต่อ?',
        a: 'รายการจะมีป้ายสีฟ้า "ขอเลื่อนนัด" พร้อมแจ้งเตือนที่รูปกระดิ่ง เปิดดูวัน-เวลาที่เสนอใหม่แล้วกดยืนยันหรือโต้ตอบได้เลย',
      },
    ],
  },
  SECRETARY: {
    tagline: 'กลั่นกรองคำขอ · จัดตาราง · ดูรายงาน',
    summary: 'ศูนย์กลางบริหารคิวผู้บริหาร อนุมัติคำขอ จัดการปฏิทินประจำสัปดาห์ และสรุปสถิติ',
    dockMenus: [
      { label: 'คำขอจองคิว', icon: 'inbox', desc: 'อนุมัติ ปฏิเสธ หรือเสนอเวลาใหม่' },
      { label: 'ปฏิทินผู้บริหาร', icon: 'calendar', desc: 'ลงภารกิจ บล็อกเวลา และตารางประจำ' },
      { label: 'รายงาน', icon: 'chart', desc: 'ดูสถิติแยกตามสถานะและหน่วยงาน' },
    ],
    steps: [
      {
        title: 'ตรวจสอบคำขอจองคิวใหม่',
        where: 'เมนู: คำขอจองคิว',
        desc: 'รายการที่รอพิจารณาจะมีตัวเลขแจ้งเตือนสีชมพู ตรวจสอบความเร่งด่วน เอกสารแนบ และเวลาที่ขอเข้ามา',
        icon: 'inbox',
        tip: 'กดเปิดดูประวัติการดำเนินการย้อนหลังของแต่ละคำขอได้',
      },
      {
        title: 'อนุมัติ / ขอเลื่อนนัด / ปฏิเสธ',
        where: 'หน้าต่างรายละเอียดคำขอ',
        desc: 'เลือก "อนุมัติ" เมื่อเวลาเหมาะสม, "ขอเลื่อนนัด" เพื่อเสนอเวลาใหม่ หรือ "ปฏิเสธ" พร้อมระบุเหตุผล',
        icon: 'check',
      },
      {
        title: 'ลงภารกิจผู้บริหารและดูรายงาน',
        where: 'เมนู: ปฏิทินผู้บริหาร & รายงาน',
        desc: 'เพิ่มภารกิจ (Mission) หรือบล็อกเวลาส่วนตัว (Block) รวมถึงตั้งตารางประจำสัปดาห์ และติดตามสถิติในหน้ารายงาน',
        icon: 'chart',
      },
    ],
    faqs: [
      {
        q: 'เมื่อผู้บริหารกดขอเลื่อนนัด เลขานุการต้องทำอย่างไร?',
        a: 'รายการจะเด้งขึ้นมาที่เมนู "คำขอจองคิว" พร้อมป้ายแจ้งเตือน เพื่อให้เลขานุการช่วยเสนอเวลาใหม่ให้ผู้ขอจองคิวต่อไป',
      },
      {
        q: 'ต่างกันอย่างไรระหว่าง "ภารกิจ (Mission)" กับ "บล็อกเวลา (Block)"?',
        a: 'ภารกิจใช้สำหรับงานประชุมหรืองานนอกสถานที่ ส่วนบล็อกเวลาใช้กันเวลาส่วนตัวหรือเวลาเตรียมงาน และตั้งเป็นความลับได้ทั้งคู่',
      },
    ],
  },
  EXECUTIVE: {
    tagline: 'ดูตารางส่วนตัว · อ่านเอกสาร · แจ้งเลื่อนง่าย',
    summary: 'ดูคิวเข้าพบและภารกิจทั้งหมดแบบครบถ้วน พร้อมปุ่มขอเลื่อนนัดและบันทึกข้อความในคลิกเดียว',
    dockMenus: [
      { label: 'ตารางของฉัน', icon: 'calendar', desc: 'หน้าหลักแสดงคิวเข้าพบและภารกิจทั้งหมด' },
    ],
    steps: [
      {
        title: 'ดูตารางประจำวันและสัปดาห์',
        where: 'เมนู: ตารางของฉัน',
        desc: 'เมื่อเข้าสู่ระบบจะเห็นตารางนัดหมายที่อนุมัติแล้ว ภารกิจ และตารางประจำสัปดาห์เรียงตามเวลาอย่างชัดเจน',
        icon: 'calendar',
      },
      {
        title: 'เปิดดูรายละเอียดและเอกสารแนบ',
        where: 'คลิกที่รายการนัดหมาย',
        desc: 'อ่านหัวข้อ ผู้ขอเข้าพบ หน่วยงาน สถานที่ และดาวน์โหลดไฟล์ประกอบการประชุมได้จากหน้าต่างเดียว',
        icon: 'file',
      },
      {
        title: 'ขอเลื่อนนัดหรือเพิ่มบันทึกข้อความ',
        where: 'ปุ่มในหน้ารายละเอียด',
        desc: 'หากติดภารกิจด่วน กด "ขอเลื่อนนัด" พร้อมเหตุผลสั้นๆ เพื่อส่งให้เลขานุการช่วยจัดเวลาใหม่ให้ทันที',
        icon: 'message',
        tip: 'สามารถพิมพ์บันทึกข้อความ (Note) เพื่อสื่อสารกับเลขานุการและผู้ขอได้',
      },
    ],
    faqs: [
      {
        q: 'หากไม่สะดวกเข้าพบตามเวลาที่อนุมัติไปแล้ว ต้องแจ้งใคร?',
        a: 'เปิดรายการนัดหมายนั้นแล้วกด "ขอเลื่อนนัด" ระบบจะส่งเรื่องตรงไปยังเลขานุการทันทีโดยไม่ต้องติดต่อแยก',
      },
      {
        q: 'รายการที่ตั้งเป็นความลับ คนอื่นจะเห็นข้อมูลไหม?',
        a: 'พนักงานทั่วไปจะเห็นเพียงว่า "ไม่ว่าง" เท่านั้น มีเพียงผู้บริหารและเลขานุการที่เห็นรายละเอียดเต็ม',
      },
    ],
  },
  ADMIN: {
    tagline: 'จัดการผู้ใช้ · ตั้งค่าหน่วยงาน · เวลาทำการ',
    summary: 'ดูแลบัญชีผู้ใช้งาน กำหนดสิทธิ์การเข้าถึง และตั้งค่าโครงสร้างพื้นฐานของระบบ',
    dockMenus: [
      { label: 'บัญชีผู้ใช้งาน', icon: 'users', desc: 'สร้าง แก้ไข ระงับบัญชี และกำหนดบทบาท' },
      { label: 'โครงสร้างระบบ', icon: 'settings', desc: 'ตั้งค่าหน่วยงาน สี หมวดหมู่ และเวลาทำการ' },
    ],
    steps: [
      {
        title: 'สร้างและจัดการบัญชีผู้ใช้งาน',
        where: 'เมนู: บัญชีผู้ใช้งาน',
        desc: 'เพิ่มบัญชีใหม่ กำหนด Username/รหัสผ่านเริ่มต้น เลือกบทบาท (พนักงาน, เลขานุการ, ผู้บริหาร, ผู้ดูแลระบบ) และสังกัดหน่วยงาน',
        icon: 'users',
      },
      {
        title: 'ระงับหรือเปิดใช้งานบัญชี',
        where: 'ตารางรายชื่อผู้ใช้',
        desc: 'กรณีบุคลากรย้ายหรือลาออก สามารถปิดการใช้งานบัญชีได้โดยไม่กระทบประวัติการนัดหมายเดิม',
        icon: 'shield',
      },
      {
        title: 'ตั้งค่าหน่วยงาน หมวดหมู่ และเวลาทำการ',
        where: 'เมนู: โครงสร้างระบบ',
        desc: 'เพิ่ม/แก้ไขหน่วยงานพร้อมสีประจำหน่วยงาน หมวดหมู่หัวข้อเข้าพบ และกำหนดเวลาเปิด-ปิดทำการของระบบ',
        icon: 'settings',
      },
    ],
    faqs: [
      {
        q: 'ถ้าผู้ใช้งานลืมรหัสผ่าน ต้องช่วยอย่างไร?',
        a: 'เข้าไปที่เมนู "บัญชีผู้ใช้งาน" เพื่อตั้งรหัสผ่านชั่วคราวใหม่ให้ผู้ใช้ แล้วแจ้งกลับทางอีเมล',
      },
      {
        q: 'สีประจำหน่วยงานที่ตั้งค่าไว้ จะไปแสดงที่ไหนบ้าง?',
        a: 'จะแสดงเป็นจุดสีในโปรไฟล์ ปฏิทิน และรายการคำขอจองคิว เพื่อให้แยกแยะหน่วยงานได้ง่ายขึ้น',
      },
    ],
  },
}

const STATUS_ITEMS: { status: Status; actionHint: string; accent: string }[] = [
  { status: 'PENDING', actionHint: 'รอเลขานุการตรวจสอบและอนุมัติ', accent: 'border-l-amber-400' },
  { status: 'APPROVED', actionHint: 'ยืนยันนัดหมายแล้ว เข้าพบตามเวลาที่กำหนด', accent: 'border-l-emerald-500' },
  { status: 'RESCHEDULE', actionHint: 'มีการเสนอเวลาใหม่ — กดเปิดดูเพื่อตอบรับ', accent: 'border-l-sky-500' },
  { status: 'REJECTED', actionHint: 'ไม่ได้รับการอนุมัติ (ดูเหตุผลในรายละเอียด)', accent: 'border-l-rose-500' },
  { status: 'CANCELLED', actionHint: 'รายการถูกยกเลิกแล้ว ไม่มีการนัดหมาย', accent: 'border-l-stone-400' },
]

const LOCATION_ITEMS: { type: LocationType; icon: string; hint: string }[] = [
  { type: 'OFFICE', icon: 'home', hint: 'เข้าพบที่ห้องผู้บริหารโดยตรง' },
  { type: 'MEETING_ROOM', icon: 'users', hint: 'ระบุชื่อห้องประชุมในอุทยานฯ' },
  { type: 'OFFSITE', icon: 'pin', hint: 'ระบุสถานที่ภายนอกให้ชัดเจน' },
  { type: 'ONLINE', icon: 'laptop', hint: 'แนบลิงก์ประชุมออนไลน์ได้' },
]

export default function UserManualDrawer({
  open,
  onClose,
  initialRole = 'STAFF',
  isLoggedIn = false,
}: {
  open: boolean
  onClose: () => void
  initialRole?: Role
  isLoggedIn?: boolean
}) {
  const [role, setRole] = useState<Role>(initialRole)
  const [section, setSection] = useState<SectionTab>('guide')
  const [query, setQuery] = useState('')
  const [openFaq, setOpenFaq] = useState<number | null>(0)

  useEffect(() => {
    if (open) {
      setRole(initialRole)
      setSection('guide')
      setQuery('')
      setOpenFaq(0)
    }
  }, [open, initialRole])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  const guide = ROLE_GUIDES[role]
  const q = query.trim().toLowerCase()
  const isSearching = q.length > 0

  const filteredSteps = useMemo(
    () =>
      q
        ? guide.steps.filter(
            (s) =>
              s.title.toLowerCase().includes(q) ||
              s.where.toLowerCase().includes(q) ||
              s.desc.toLowerCase().includes(q) ||
              (s.tip && s.tip.toLowerCase().includes(q)),
          )
        : guide.steps,
    [guide.steps, q],
  )

  const filteredFaqs = useMemo(
    () =>
      q
        ? guide.faqs.filter((f) => f.q.toLowerCase().includes(q) || f.a.toLowerCase().includes(q))
        : guide.faqs,
    [guide.faqs, q],
  )

  const filteredStatuses = useMemo(
    () =>
      q
        ? STATUS_ITEMS.filter((s) => s.actionHint.toLowerCase().includes(q) || s.status.toLowerCase().includes(q))
        : STATUS_ITEMS,
    [q],
  )

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 lg:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="คู่มือการใช้งานระบบ"
    >
      {/* Backdrop */}
      <div className="fixed inset-0 bg-[#0d0d0d]/50 backdrop-blur-xs transition-opacity" onClick={onClose} />

      {/* Large Centered Modal Panel */}
      <section className="relative z-10 flex h-full max-h-[92vh] w-full max-w-6xl animate-[modal-in_0.25s_cubic-bezier(0.16,1,0.3,1)] flex-col overflow-hidden rounded-2xl border-2 border-[#0d0d0d] bg-[#f7f7f9] text-[#0d0d0d] shadow-[6px_6px_0_#0d0d0d] sm:rounded-3xl sm:shadow-[8px_8px_0_#0d0d0d]">
        {/* Header */}
        <header className="flex flex-col gap-3 border-b border-[#0d0d0d]/10 bg-[#fffffe] px-4 py-3.5 sm:px-6 sm:py-4 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3.5">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl border border-[#0d0d0d] bg-[#ff8e3c] text-[#0d0d0d] shadow-[2px_2px_0_#0d0d0d] sm:size-11">
                <Icon name="book" className="size-5" />
              </div>
              <div>
                <p className="text-[11px] font-bold tracking-[0.14em] text-[#d9376e] uppercase">SP-ExecQ · User Guide</p>
                <h2 className="text-lg font-bold tracking-tight text-[#0d0d0d] sm:text-xl">คู่มือการใช้งานระบบ</h2>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#0d0d0d]/10 bg-[#f7f7f9] p-2 text-[#2a2a2a] transition hover:border-[#0d0d0d]/30 hover:bg-[#eff0f3] md:hidden"
              aria-label="ปิดคู่มือการใช้งาน"
            >
              <Icon name="x" className="size-5" />
            </button>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Search Bar */}
            <div className="relative flex-1 md:w-80 lg:w-96">
              <Icon name="search" className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[#2a2a2a]/45" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="ค้นหาวิธีใช้งาน เช่น จองคิว, เลื่อนนัด, สถานะ..."
                className="w-full rounded-xl border border-[#0d0d0d]/15 bg-[#f7f7f9] py-2 pr-9 pl-10 text-sm text-[#0d0d0d] placeholder:text-[#2a2a2a]/45 transition focus:border-[#0d0d0d] focus:bg-[#fffffe] focus:outline-none focus:ring-2 focus:ring-[#ff8e3c]/35"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-lg p-1 text-[#2a2a2a]/55 hover:bg-[#0d0d0d]/10 hover:text-[#0d0d0d]"
                  aria-label="ล้างคำค้นหา"
                >
                  <Icon name="x" className="size-3.5" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={onClose}
              className="hidden rounded-xl border border-[#0d0d0d]/10 bg-[#f7f7f9] p-2.5 text-[#2a2a2a] transition hover:border-[#0d0d0d]/30 hover:bg-[#eff0f3] md:inline-flex"
              aria-label="ปิดคู่มือการใช้งาน"
            >
              <Icon name="x" className="size-5" />
            </button>
          </div>
        </header>

        {/* Mobile/Tablet Navigation (Role Pills + Section Tabs) */}
        <div className="border-b border-[#0d0d0d]/10 bg-[#fffffe] px-4 py-3 sm:px-6 lg:hidden">
          <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="เลือกบทบาทผู้ใช้งาน">
            {ROLE_ORDER.map((r) => {
              const active = role === r
              const isMine = isLoggedIn && r === initialRole
              return (
                <button
                  key={r}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setRole(r)
                    setOpenFaq(0)
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? 'border border-[#0d0d0d] bg-[#ff8e3c] text-[#0d0d0d] shadow-[2px_2px_0_#0d0d0d]'
                      : 'border border-transparent bg-[#eff0f3] text-[#2a2a2a]/80 hover:bg-[#e4e6eb] hover:text-[#0d0d0d]'
                  }`}
                >
                  <span>{ROLE_LABEL[r]}</span>
                  {isMine && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none ${
                        active ? 'bg-[#0d0d0d] text-[#fffffe]' : 'bg-[#d9376e]/15 text-[#d9376e]'
                      }`}
                    >
                      ของคุณ
                    </span>
                  )}
                </button>
              )
            })}
          </div>

          {!isSearching && (
            <div className="mt-3 flex gap-1 rounded-xl bg-[#eff0f3] p-1">
              {(
                [
                  { id: 'guide', label: 'ขั้นตอนการใช้งาน', icon: 'list' },
                  { id: 'legend', label: 'สถานะ & สัญลักษณ์', icon: 'info' },
                  { id: 'faq', label: 'คำถามที่พบบ่อย', icon: 'help' },
                ] as const
              ).map((tab) => {
                const active = section === tab.id
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setSection(tab.id)}
                    className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold transition ${
                      active
                        ? 'bg-[#fffffe] text-[#0d0d0d] shadow-xs ring-1 ring-[#0d0d0d]/10'
                        : 'text-[#2a2a2a]/70 hover:text-[#0d0d0d]'
                    }`}
                  >
                    <Icon name={tab.icon} className={`size-3.5 ${active ? 'text-[#d9376e]' : ''}`} />
                    <span className="truncate">{tab.label}</span>
                  </button>
                )
              })}
            </div>
          )}
        </div>

        {/* Main 2-Column Body on Desktop */}
        <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
          {/* Desktop Left Sidebar */}
          <aside className="hidden lg:flex lg:w-76 lg:shrink-0 lg:flex-col lg:justify-between lg:overflow-y-auto lg:border-r lg:border-[#0d0d0d]/10 lg:bg-[#fffffe]/85 lg:p-5 xl:w-84">
            <div className="space-y-6">
              {/* Role Selector */}
              <div>
                <p className="mb-2.5 px-1 text-[11px] font-bold tracking-[0.12em] text-[#2a2a2a]/55 uppercase">
                  เลือกบทบาทผู้ใช้งาน
                </p>
                <div className="space-y-2" role="tablist" aria-label="เลือกบทบาทผู้ใช้งาน">
                  {ROLE_ORDER.map((r) => {
                    const active = role === r
                    const isMine = isLoggedIn && r === initialRole
                    return (
                      <button
                        key={r}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => {
                          setRole(r)
                          setOpenFaq(0)
                        }}
                        className={`w-full rounded-2xl border px-3.5 py-2.5 text-left transition ${
                          active
                            ? 'border-[#0d0d0d] bg-[#ff8e3c] text-[#0d0d0d] shadow-[2px_2px_0_#0d0d0d]'
                            : 'border-[#0d0d0d]/10 bg-[#f7f7f9] text-[#2a2a2a] hover:border-[#0d0d0d]/25 hover:bg-[#eff0f3]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold">{ROLE_LABEL[r]}</span>
                          {isMine && (
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold leading-none ${
                                active ? 'bg-[#0d0d0d] text-[#fffffe]' : 'bg-[#d9376e]/15 text-[#d9376e]'
                              }`}
                            >
                              ของคุณ
                            </span>
                          )}
                        </div>
                        <p className={`mt-0.5 text-[11px] leading-snug ${active ? 'text-[#0d0d0d]/80' : 'text-[#2a2a2a]/60'}`}>
                          {ROLE_GUIDES[r].tagline}
                        </p>
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Section Navigation */}
              {!isSearching ? (
                <div>
                  <p className="mb-2.5 px-1 text-[11px] font-bold tracking-[0.12em] text-[#2a2a2a]/55 uppercase">
                    หมวดหมู่คู่มือ
                  </p>
                  <div className="space-y-1.5">
                    {(
                      [
                        { id: 'guide', label: 'ขั้นตอนการใช้งาน', icon: 'list' },
                        { id: 'legend', label: 'สถานะ & สัญลักษณ์', icon: 'info' },
                        { id: 'faq', label: 'คำถามที่พบบ่อย', icon: 'help' },
                      ] as const
                    ).map((tab) => {
                      const active = section === tab.id
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setSection(tab.id)}
                          className={`flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs font-semibold transition ${
                            active
                              ? 'bg-[#0d0d0d] text-[#fffffe] shadow-xs'
                              : 'text-[#2a2a2a]/80 hover:bg-[#eff0f3] hover:text-[#0d0d0d]'
                          }`}
                        >
                          <Icon name={tab.icon} className={`size-4 ${active ? 'text-[#ff8e3c]' : 'text-[#2a2a2a]/60'}`} />
                          <span>{tab.label}</span>
                        </button>
                      )
                    })}
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl border border-[#ff8e3c]/40 bg-[#ff8e3c]/12 p-3.5 text-xs text-[#7a3706]">
                  กำลังแสดงผลการค้นหาทุกหมวดสำหรับ <strong className="font-bold">"{query}"</strong>
                </div>
              )}
            </div>

            {/* Sidebar Tip */}
            <div className="mt-6 rounded-2xl border border-[#0d0d0d]/10 bg-[#f7f7f9] p-3.5 text-[11px] leading-relaxed text-[#2a2a2a]/75">
              <div className="flex items-center gap-1.5 font-bold text-[#0d0d0d]">
                <Icon name="info" className="size-3.5 text-[#d9376e]" />
                <span>เคล็ดลับ</span>
              </div>
              <p className="mt-1">กดปุ่ม Esc บนคีย์บอร์ดเพื่อปิดหน้าต่างคู่มือได้ทันที หรือสลับดูคู่มือของบทบาทอื่นได้ทางด้านบน</p>
            </div>
          </aside>

          {/* Scrollable Content Pane */}
          <div className="flex-1 space-y-6 overflow-y-auto px-4 py-5 sm:px-7 sm:py-6">
          {/* TAB 1: GUIDE (or Search Results) */}
          {(section === 'guide' || isSearching) && (
            <>
              {/* Role Hero Banner */}
              {!isSearching && (
                <div className="rounded-2xl border border-[#0d0d0d]/10 bg-[#fffffe] p-5 shadow-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ff8e3c]/15 px-3 py-1 text-[11px] font-bold text-[#8b3f08]">
                      <span className="size-1.5 rounded-full bg-[#ff8e3c]" />
                      คู่มือสำหรับ {ROLE_LABEL[role]}
                    </span>
                    <span className="text-xs font-medium text-[#2a2a2a]/55">{guide.tagline}</span>
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-[#2a2a2a]">{guide.summary}</p>

                  {/* Menu Shortcuts Overview */}
                  <div className="mt-4 grid gap-2.5 sm:grid-cols-3">
                    {guide.dockMenus.map((m) => (
                      <div
                        key={m.label}
                        className="rounded-xl border border-[#0d0d0d]/8 bg-[#f7f7f9] p-3 transition hover:border-[#0d0d0d]/20"
                      >
                        <div className="flex items-center gap-2">
                          <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-[#0d0d0d] text-[#ff8e3c]">
                            <Icon name={m.icon} className="size-3.5" />
                          </span>
                          <span className="text-xs font-bold text-[#0d0d0d]">{m.label}</span>
                        </div>
                        <p className="mt-1.5 text-[11px] leading-relaxed text-[#2a2a2a]/70">{m.desc}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Timeline Steps */}
              <section>
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="text-sm font-bold text-[#0d0d0d]">
                    {isSearching ? 'ขั้นตอนที่พบ' : 'เริ่มต้นใช้งาน 3 ขั้นตอนง่ายๆ'}
                  </h3>
                  <span className="text-xs text-[#2a2a2a]/55">{filteredSteps.length} ขั้นตอน</span>
                </div>

                {filteredSteps.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-[#0d0d0d]/20 bg-[#fffffe] p-6 text-center text-xs text-[#2a2a2a]/60">
                    ไม่พบขั้นตอนที่ตรงกับ "{query}"
                  </div>
                ) : (
                  <div className="relative space-y-4">
                    {/* Vertical timeline line */}
                    {filteredSteps.length > 1 && (
                      <div className="absolute top-6 bottom-6 left-4.5 w-0.5 bg-[#0d0d0d]/10" aria-hidden />
                    )}

                    {filteredSteps.map((step, idx) => (
                      <div key={step.title} className="relative flex gap-4">
                        {/* Step Number Node */}
                        <div className="relative z-10 flex size-9 shrink-0 items-center justify-center rounded-full border-2 border-[#0d0d0d] bg-[#ff8e3c] text-xs font-extrabold text-[#0d0d0d] shadow-[2px_2px_0_#0d0d0d]">
                          {idx + 1}
                        </div>

                        {/* Step Card */}
                        <div className="flex-1 rounded-2xl border border-[#0d0d0d]/10 bg-[#fffffe] p-4 shadow-xs transition hover:border-[#0d0d0d]/25">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <h4 className="flex items-center gap-2 text-sm font-bold text-[#0d0d0d]">
                              <Icon name={step.icon} className="size-4 text-[#d9376e]" />
                              {step.title}
                            </h4>
                            <span className="rounded-md bg-[#eff0f3] px-2 py-0.5 text-[11px] font-medium text-[#2a2a2a]/80">
                              {step.where}
                            </span>
                          </div>

                          <p className="mt-2 text-[13px] leading-relaxed text-[#2a2a2a]/85">{step.desc}</p>

                          {step.tip && (
                            <div className="mt-3 flex items-start gap-2 rounded-xl bg-[#ff8e3c]/12 px-3 py-2 text-xs leading-relaxed text-[#7a3706]">
                              <Icon name="info" className="mt-0.5 size-3.5 shrink-0 text-[#d9376e]" />
                              <span>
                                <strong className="font-semibold">แนะนำ:</strong> {step.tip}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </>
          )}

          {/* TAB 2: STATUS & LEGEND (or Search Results) */}
          {(section === 'legend' || isSearching) && (
            <div className="space-y-6">
              {/* Status Legend */}
              <section>
                <h3 className="mb-3 text-sm font-bold text-[#0d0d0d]">ความหมายของสถานะคำขอ</h3>
                {filteredStatuses.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-[#0d0d0d]/20 bg-[#fffffe] p-5 text-center text-xs text-[#2a2a2a]/60">
                    ไม่พบสถานะที่ตรงกับ "{query}"
                  </div>
                ) : (
                  <div className="grid gap-2.5 xl:grid-cols-2">
                    {filteredStatuses.map((item) => (
                      <div
                        key={item.status}
                        className={`flex items-center justify-between gap-4 rounded-xl border border-[#0d0d0d]/10 border-l-4 ${item.accent} bg-[#fffffe] px-4 py-3 shadow-xs`}
                      >
                        <StatusBadge status={item.status} />
                        <p className="flex-1 text-xs leading-relaxed text-[#2a2a2a]/85 sm:text-[13px]">{item.actionHint}</p>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* Location Types */}
              {!isSearching && (
                <section>
                  <h3 className="mb-3 text-sm font-bold text-[#0d0d0d]">รูปแบบสถานที่เข้าพบ</h3>
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {LOCATION_ITEMS.map((loc) => (
                      <div
                        key={loc.type}
                        className="flex items-start gap-3 rounded-xl border border-[#0d0d0d]/10 bg-[#fffffe] p-3.5 shadow-xs"
                      >
                        <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#eff0f3] text-[#0d0d0d]">
                          <Icon name={loc.icon} className="size-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#0d0d0d]">{LOCATION_LABEL[loc.type]}</div>
                          <div className="mt-0.5 text-[11px] leading-snug text-[#2a2a2a]/70">{loc.hint}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Notification & Privacy Callout */}
              {!isSearching && (
                <section className="rounded-2xl bg-[#0d0d0d] p-5 text-[#fffffe]">
                  <div className="flex items-center gap-2 text-sm font-bold text-[#ff8e3c]">
                    <Icon name="bell" className="size-4" />
                    <span>การแจ้งเตือนและความเป็นส่วนตัว</span>
                  </div>
                  <ul className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-[#fffffe]/85">
                    <li>• ทุกความเคลื่อนไหวของคำขอจะแจ้งเตือนที่ไอคอนกระดิ่งมุมขวาบน กดเพื่อเปิดดูรายการได้ทันที</li>
                    <li>• รายการที่ตั้งค่าเป็นความลับ ระบบจะแสดงให้พนักงานเห็นเพียงสถานะ "ไม่ว่าง" เพื่อความปลอดภัยของข้อมูล</li>
                  </ul>
                </section>
              )}
            </div>
          )}

          {/* TAB 3: FAQ (or Search Results) */}
          {(section === 'faq' || isSearching) && (
            <section>
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#0d0d0d]">คำถามที่พบบ่อย ({ROLE_LABEL[role]})</h3>
                <span className="text-xs text-[#2a2a2a]/55">{filteredFaqs.length} ข้อ</span>
              </div>

              {filteredFaqs.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#0d0d0d]/20 bg-[#fffffe] p-6 text-center text-xs text-[#2a2a2a]/60">
                  ไม่พบคำถามที่ตรงกับ "{query}"
                </div>
              ) : (
                <div className="space-y-2.5">
                  {filteredFaqs.map((faq, idx) => {
                    const isOpen = openFaq === idx
                    return (
                      <div
                        key={faq.q}
                        className={`overflow-hidden rounded-2xl border bg-[#fffffe] transition ${
                          isOpen ? 'border-[#0d0d0d]/30 shadow-xs' : 'border-[#0d0d0d]/10'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setOpenFaq(isOpen ? null : idx)}
                          className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left text-[13px] font-bold text-[#0d0d0d] transition hover:bg-[#f7f7f9]"
                          aria-expanded={isOpen}
                        >
                          <span>{faq.q}</span>
                          <span
                            className={`flex size-6 shrink-0 items-center justify-center rounded-full transition ${
                              isOpen ? 'bg-[#ff8e3c] text-[#0d0d0d]' : 'bg-[#eff0f3] text-[#2a2a2a]/65'
                            }`}
                          >
                            <Icon
                              name="right"
                              className={`size-3.5 transition-transform duration-200 ${isOpen ? 'rotate-90' : ''}`}
                            />
                          </span>
                        </button>
                        {isOpen && (
                          <div className="border-t border-[#0d0d0d]/8 bg-[#f7f7f9]/80 px-4 py-3.5 text-[13px] leading-relaxed text-[#2a2a2a]/85">
                            {faq.a}
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
            </section>
          )}
          </div>
        </div>

        {/* Footer */}
        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[#0d0d0d]/10 bg-[#fffffe] px-4 py-3 sm:px-6 sm:py-3.5">
          <div className="flex items-center gap-2 text-xs text-[#2a2a2a]/70">
            <Icon name="mail" className="size-4 text-[#d9376e]" />
            <span>
              ติดต่อผู้ดูแลระบบ: <strong className="font-semibold text-[#0d0d0d]">support@sp-psu.ac.th</strong>
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[#0d0d0d] bg-[#ff8e3c] px-4 py-2 text-xs font-bold text-[#0d0d0d] shadow-[2px_2px_0_#0d0d0d] transition hover:bg-[#ff7e21]"
          >
            เข้าใจแล้ว ปิดคู่มือ
          </button>
        </footer>
      </section>
    </div>
  )
}
