import { useEffect, useMemo, useState } from 'react'
import { LOCATION_LABEL, ROLE_LABEL, type LocationType, type Role, type Status } from '../data'
import { Icon, StatusBadge } from './ui'

interface GuideStep {
  title: string
  desc: string
  icon: string
  tip?: string
}

interface FaqItem {
  q: string
  a: string
}

interface RoleGuide {
  summary: string
  dockMenus: { label: string; icon: string; desc: string }[]
  steps: GuideStep[]
  faqs: FaqItem[]
}

const ROLE_ORDER: Role[] = ['STAFF', 'SECRETARY', 'EXECUTIVE', 'ADMIN']

const ROLE_GUIDES: Record<Role, RoleGuide> = {
  STAFF: {
    summary: 'ตรวจสอบตารางเวลาว่างของผู้บริหาร ส่งคำขอเข้าพบ และติดตามสถานะการอนุมัติหรือขอเลื่อนนัดได้ในที่เดียว',
    dockMenus: [
      { label: 'ปฏิทินผู้บริหาร', icon: 'calendar', desc: 'ดูช่วงเวลาว่างและตารางนัดหมายผู้บริหารแบบรายวัน สัปดาห์ และเดือน' },
      { label: 'คำขอของฉัน', icon: 'list', desc: 'ติดตามสถานะคำขอทั้งหมด ตอบรับเวลาใหม่ หรือยกเลิกคำขอ' },
      { label: 'จองคิว', icon: 'plus', desc: 'ปุ่มด่วนสำหรับเปิดฟอร์มส่งคำขอเข้าพบผู้บริหารได้จากทุกหน้า' },
    ],
    steps: [
      {
        title: 'ตรวจสอบเวลาว่างบนปฏิทิน',
        desc: 'เปิดเมนู "ปฏิทินผู้บริหาร" เพื่อดูช่วงเวลาที่ว่างอยู่ หากเป็นช่วงที่ผู้บริหารติดภารกิจส่วนตัว ระบบจะแสดงเป็น "ไม่ว่าง" เพื่อรักษาความเป็นส่วนตัว',
        icon: 'calendar',
        tip: 'คลิกที่ช่องเวลาว่างบนปฏิทินเพื่อดูรายละเอียดช่วงเวลาได้ทันที',
      },
      {
        title: 'กรอกฟอร์มส่งคำขอจองคิว',
        desc: 'กดปุ่ม "+ จองคิว" ที่แถบเมนูล่าง เลือกวันที่ ช่วงเวลา สถานที่เข้าพบ หัวข้อ รายละเอียด และระดับความเร่งด่วน (ปกติ / ด่วน) พร้อมแนบไฟล์ประกอบถ้ามี',
        icon: 'plus',
        tip: 'หากมีบุคคลภายนอกร่วมเข้าพบ สามารถกรอกชื่อ-นามสกุลและหน่วยงานในช่องผู้เข้าร่วมภายนอกได้',
      },
      {
        title: 'ติดตามผลและตอบรับนัดหมาย',
        desc: 'ตรวจสอบสถานะได้ที่เมนู "คำขอของฉัน" หรือดูจากไอคอนกระดิ่งมุมขวาบน หากเลขานุการเสนอเวลาใหม่ (ขอเลื่อนนัด) ท่านสามารถกดยืนยันเวลาใหม่หรือขอปรับแก้ได้',
        icon: 'bell',
      },
    ],
    faqs: [
      {
        q: 'ทำไมบางช่วงเวลาในปฏิทินถึงแสดงว่า "ไม่ว่าง" โดยไม่เห็นหัวข้อ?',
        a: 'รายการที่เป็นภารกิจลับหรือเวลาส่วนตัวของผู้บริหาร ระบบจะซ่อนชื่อเรื่องและรายละเอียดไว้ โดยแสดงเฉพาะสถานะไม่ว่างเพื่อให้เจ้าหน้าที่เลือกเวลาอื่นแทน',
      },
      {
        q: 'หากต้องการยกเลิกหรือแก้ไขคำขอที่ส่งไปแล้ว ทำอย่างไร?',
        a: 'ไปที่เมนู "คำขอของฉัน" เลือกรายการที่ต้องการ แล้วกดปุ่มยกเลิกคำขอ พร้อมระบุเหตุผล ระบบจะแจ้งเตือนไปยังเลขานุการทันที',
      },
      {
        q: 'ถ้าเลขานุการกด "ขอเลื่อนนัด" ต้องทำอย่างไรต่อ?',
        a: 'คำขอจะมีป้ายสีฟ้า "ขอเลื่อนนัด" พร้อมแจ้งเตือนที่รูปกระดิ่ง ท่านสามารถเปิดดูวัน-เวลาที่เสนอใหม่ แล้วกดยืนยันเพื่ออนุมัติ หรือส่งข้อความโต้ตอบได้',
      },
    ],
  },
  SECRETARY: {
    summary: 'ศูนย์กลางบริหารจัดการคิวผู้บริหาร ตรวจสอบและอนุมัติคำขอ จัดการปฏิทินประจำสัปดาห์ และดูรายงานสรุปผล',
    dockMenus: [
      { label: 'คำขอจองคิว', icon: 'inbox', desc: 'จัดการคำขอที่รออนุมัติ และคำขอที่ผู้บริหารแจ้งขอเลื่อนเวลา' },
      { label: 'ปฏิทินผู้บริหาร', icon: 'calendar', desc: 'ลงนัดหมาย ภารกิจ หรือบล็อกเวลาส่วนตัวในตารางผู้บริหาร' },
      { label: 'รายงาน', icon: 'chart', desc: 'สรุปสถิติการนัดหมายแยกตามสถานะและหน่วยงาน' },
    ],
    steps: [
      {
        title: 'กลั่นกรองคำขอจองคิว',
        desc: 'เปิดเมนู "คำขอจองคิว" เพื่อดูรายการใหม่ (มีตัวเลขแจ้งเตือนสีชมพู) ตรวจสอบความเร่งด่วน เอกสารแนบ และความพร้อมของช่วงเวลา',
        icon: 'inbox',
        tip: 'สามารถคลิกดูรายละเอียดทั้งหมดและประวัติการดำเนินการของแต่ละคำขอได้',
      },
      {
        title: 'อนุมัติ เสนอเวลาใหม่ หรือปฏิเสธ',
        desc: 'เลือก "อนุมัติ" เมื่อเวลาเหมาะสม, เลือก "ขอเลื่อนนัด" เพื่อเสนอวัน-เวลา-สถานที่ใหม่ให้ผู้ขอพิจารณา หรือ "ปฏิเสธ" พร้อมระบุเหตุผล',
        icon: 'check',
      },
      {
        title: 'ลงตารางภารกิจและดูรายงาน',
        desc: 'ในหน้า "ปฏิทินผู้บริหาร" สามารถเพิ่มภารกิจ (Mission) หรือบล็อกเวลา (Block) รวมถึงตั้งตารางประจำสัปดาห์ได้ และดูภาพรวมสถิติได้ที่เมนู "รายงาน"',
        icon: 'chart',
      },
    ],
    faqs: [
      {
        q: 'เมื่อผู้บริหารกดขอเลื่อนนัดจากหน้าตาราง เลขานุการต้องทำอย่างไร?',
        a: 'รายการนั้นจะเด้งขึ้นมาในเมนู "คำขอจองคิว" พร้อมป้ายแจ้งเตือน เพื่อให้เลขานุการช่วยประสานงานเสนอเวลาใหม่ให้ผู้ขอจองคิวต่อไป',
      },
      {
        q: 'ความแตกต่างระหว่าง "ภารกิจ (Mission)" กับ "บล็อกเวลา (Block)" คืออะไร?',
        a: 'ภารกิจใช้สำหรับงานประชุมหรืองานนอกสถานที่ของผู้บริหาร ส่วนบล็อกเวลาใช้สำหรับกันเวลาส่วนตัวหรือเวลาเตรียมงาน โดยสามารถตั้งค่าเป็นความลับได้ทั้งคู่',
      },
    ],
  },
  EXECUTIVE: {
    summary: 'ดูตารางนัดหมายและภารกิจทั้งหมดแบบครบถ้วน พร้อมระบบขอเลื่อนนัดและบันทึกข้อความส่วนตัวในคลิกเดียว',
    dockMenus: [
      { label: 'ตารางของฉัน', icon: 'calendar', desc: 'หน้าหลักสำหรับดูคิวเข้าพบและภารกิจประจำวันของผู้บริหาร' },
    ],
    steps: [
      {
        title: 'ตรวจสอบตารางประจำวัน / สัปดาห์',
        desc: 'เข้าสู่ระบบแล้วจะพบหน้า "ตารางของฉัน" ทันที แสดงรายการนัดหมายที่อนุมัติแล้ว ภารกิจ และตารางประจำสัปดาห์อย่างเป็นระเบียบ',
        icon: 'calendar',
      },
      {
        title: 'เปิดดูรายละเอียดและไฟล์แนบ',
        desc: 'คลิกที่รายการนัดหมายใดก็ได้เพื่ออ่านรายละเอียดหัวข้อ ผู้ขอเข้าพบ หน่วยงาน สถานที่ และดาวน์โหลดเอกสารประกอบการประชุม',
        icon: 'file',
      },
      {
        title: 'ขอเลื่อนนัดหรือเพิ่มบันทึกข้อความ',
        desc: 'หากติดภารกิจด่วน สามารถกด "ขอเลื่อนนัด" พร้อมระบุเหตุผลสั้นๆ เพื่อส่งเรื่องให้เลขานุการช่วยจัดตารางใหม่ให้โดยอัตโนมัติ',
        icon: 'message',
        tip: 'สามารถพิมพ์บันทึกข้อความ (Note) เพิ่มเติมในรายการนัดหมายเพื่อสื่อสารกับเลขานุการและผู้ขอได้',
      },
    ],
    faqs: [
      {
        q: 'หากไม่สะดวกในเวลาที่อนุมัติไปแล้ว ต้องแจ้งใคร?',
        a: 'กดที่รายการนัดหมายนั้นแล้วเลือก "ขอเลื่อนนัด" ระบบจะส่งเรื่องไปยังเลขานุการทันทีโดยไม่ต้องโทรหรือส่งข้อความแยก',
      },
      {
        q: 'รายการที่ตั้งค่าเป็นความลับ ผู้ใช้งานอื่นจะเห็นหรือไม่?',
        a: 'พนักงานทั่วไปจะเห็นเพียงว่า "ไม่ว่าง" เท่านั้น มีเพียงผู้บริหารและเลขานุการที่เห็นรายละเอียดเต็ม',
      },
    ],
  },
  ADMIN: {
    summary: 'บริหารจัดการบัญชีผู้ใช้งาน สิทธิ์การเข้าถึง และโครงสร้างพื้นฐานของระบบ (หน่วยงาน หมวดหมู่ และเวลาทำการ)',
    dockMenus: [
      { label: 'บัญชีผู้ใช้งาน', icon: 'users', desc: 'เพิ่ม แก้ไข ระงับบัญชีผู้ใช้ และกำหนดบทบาท (Role)' },
      { label: 'โครงสร้างระบบ', icon: 'settings', desc: 'จัดการรายชื่อหน่วยงาน สีประจำหน่วยงาน หมวดหมู่ และเวลาทำการ' },
    ],
    steps: [
      {
        title: 'จัดการบัญชีผู้ใช้งาน',
        desc: 'ที่เมนู "บัญชีผู้ใช้งาน" สามารถสร้างบัญชีใหม่ กำหนด Username/รหัสผ่านเริ่มต้น เลือกบทบาท (พนักงาน, เลขานุการ, ผู้บริหาร, ผู้ดูแลระบบ) และสังกัดหน่วยงาน',
        icon: 'users',
      },
      {
        title: 'ระงับหรือเปิดใช้งานบัญชี',
        desc: 'กรณีบุคลากรย้ายหน่วยงานหรือลาออก สามารถสลับสถานะบัญชีเป็นระงับการใช้งานได้โดยไม่กระทบประวัติการนัดหมายเดิม',
        icon: 'shield',
      },
      {
        title: 'ตั้งค่าโครงสร้างระบบ',
        desc: 'ที่เมนู "โครงสร้างระบบ" สามารถเพิ่ม/แก้ไขหน่วยงานและสีประจำหน่วยงาน หมวดหมู่เรื่องที่ขอเข้าพบ รวมถึงกำหนดเวลาทำการเริ่มต้น-สิ้นสุดขององค์กร',
        icon: 'settings',
      },
    ],
    faqs: [
      {
        q: 'เมื่อผู้ใช้งานลืมรหัสผ่าน ต้องดำเนินการอย่างไร?',
        a: 'ผู้ดูแลระบบสามารถเข้าไปแก้ไขรหัสผ่านใหม่ให้ผู้ใช้งานได้ที่เมนู "บัญชีผู้ใช้งาน" แล้วแจ้งรหัสผ่านชั่วคราวกลับไปทางอีเมล',
      },
      {
        q: 'การเปลี่ยนสีประจำหน่วยงานมีผลกับส่วนไหนบ้าง?',
        a: 'สีประจำหน่วยงานจะถูกนำไปแสดงเป็นจุดสีในโปรไฟล์ ปฏิทิน และรายการคำขอจองคิว เพื่อให้แยกแยะหน่วยงานได้ชัดเจน',
      },
    ],
  },
}

const STATUS_DESCRIPTIONS: { status: Status; desc: string }[] = [
  { status: 'PENDING', desc: 'ส่งคำขอแล้ว อยู่ระหว่างรอเลขานุการตรวจสอบและพิจารณา' },
  { status: 'APPROVED', desc: 'ได้รับการยืนยันนัดหมายเรียบร้อยแล้ว ตามวัน-เวลาที่ระบุ' },
  { status: 'RESCHEDULE', desc: 'มีการเสนอวัน-เวลาใหม่ กรุณาเปิดดูรายละเอียดเพื่อตอบรับ' },
  { status: 'REJECTED', desc: 'คำขอไม่ได้รับการอนุมัติ (ดูเหตุผลเพิ่มเติมได้ในรายละเอียด)' },
  { status: 'CANCELLED', desc: 'รายการถูกยกเลิกโดยผู้ขอหรือผู้ดูแลตาราง' },
]

const LOCATION_ITEMS: { type: LocationType; icon: string }[] = [
  { type: 'OFFICE', icon: 'home' },
  { type: 'MEETING_ROOM', icon: 'users' },
  { type: 'OFFSITE', icon: 'pin' },
  { type: 'ONLINE', icon: 'laptop' },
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
  const [query, setQuery] = useState('')
  const [openFaq, setOpenFaq] = useState<number | null>(0)

  useEffect(() => {
    if (open) {
      setRole(initialRole)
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

  const filteredSteps = useMemo(
    () =>
      q
        ? guide.steps.filter(
            (s) =>
              s.title.toLowerCase().includes(q) ||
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
        ? STATUS_DESCRIPTIONS.filter((s) => s.desc.toLowerCase().includes(q) || s.status.toLowerCase().includes(q))
        : STATUS_DESCRIPTIONS,
    [q],
  )

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="คู่มือการใช้งานระบบ">
      <div
        className="fixed inset-0 bg-[#0d0d0d]/45 backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />

      <aside className="relative z-10 flex h-full w-full max-w-2xl animate-[drawer-in_0.32s_cubic-bezier(0.16,1,0.3,1)] flex-col border-l-2 border-[#0d0d0d] bg-[#eff0f3] text-[#0d0d0d] shadow-2xl">
        {/* Top Drawer Header */}
        <div className="border-b-2 border-[#0d0d0d]/15 bg-[#fffffe] px-5 pt-5 pb-4 sm:px-6">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-[#0d0d0d] bg-[#ff8e3c] text-[#0d0d0d] shadow-[2px_2px_0_#0d0d0d]">
                <Icon name="book" className="size-5" />
              </div>
              <div>
                <div className="text-[11px] font-bold tracking-[0.14em] text-[#d9376e] uppercase">
                  SP-EXECQ · USER GUIDE
                </div>
                <h2 className="text-lg font-bold text-[#0d0d0d] sm:text-xl">คู่มือการใช้งานระบบ</h2>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#0d0d0d]/15 bg-[#eff0f3] p-2 text-[#2a2a2a] transition hover:border-[#0d0d0d] hover:bg-[#ff8e3c]/20"
              aria-label="ปิดคู่มือการใช้งาน"
            >
              <Icon name="x" className="size-5" />
            </button>
          </div>

          {/* Search Input */}
          <div className="relative mt-4">
            <Icon name="search" className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[#2a2a2a]/50" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ค้นหาหัวข้อ เช่น จองคิว, เลื่อนนัด, สถานะ, ความลับ..."
              className="w-full rounded-xl border border-[#0d0d0d]/25 bg-[#eff0f3]/70 py-2.5 pr-9 pl-10 text-sm text-[#0d0d0d] placeholder:text-[#2a2a2a]/50 focus:border-[#0d0d0d] focus:bg-[#fffffe] focus:outline-none focus:ring-2 focus:ring-[#ff8e3c]/40"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-1 text-[#2a2a2a]/60 hover:bg-[#0d0d0d]/10 hover:text-[#0d0d0d]"
                aria-label="ล้างคำค้นหา"
              >
                <Icon name="x" className="size-3.5" />
              </button>
            )}
          </div>

          {/* Role Tabs */}
          <div className="mt-3.5 flex flex-wrap gap-1.5" role="tablist" aria-label="เลือกบทบาทผู้ใช้งาน">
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
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? 'border border-[#0d0d0d] bg-[#ff8e3c] text-[#0d0d0d] shadow-[2px_2px_0_#0d0d0d]'
                      : 'border border-[#0d0d0d]/15 bg-[#eff0f3] text-[#2a2a2a]/80 hover:border-[#0d0d0d]/40 hover:text-[#0d0d0d]'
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
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 space-y-6 overflow-y-auto p-5 sm:p-6">
          {/* Role Overview Card */}
          <div className="rounded-2xl border border-[#0d0d0d]/20 bg-[#fffffe] p-4 shadow-[0_2px_0_rgba(13,13,13,0.06)]">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ff8e3c]/18 px-2.5 py-0.5 text-[11px] font-bold text-[#8b3f08]">
                <span className="size-1.5 rounded-full bg-[#ff8e3c]" />
                บทบาท: {ROLE_LABEL[role]}
              </span>
              <span className="text-[11px] font-medium text-[#2a2a2a]/60">
                เมนูหลัก {guide.dockMenus.length} รายการ
              </span>
            </div>
            <p className="mt-2.5 text-sm leading-relaxed text-[#2a2a2a]">{guide.summary}</p>

            {/* Dock Menu Map */}
            <div className="mt-3.5 grid gap-2 sm:grid-cols-2">
              {guide.dockMenus.map((m) => (
                <div
                  key={m.label}
                  className="flex items-start gap-2.5 rounded-xl border border-[#0d0d0d]/10 bg-[#eff0f3]/75 p-2.5"
                >
                  <div className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-[#0d0d0d] text-[#ff8e3c]">
                    <Icon name={m.icon} className="size-3.5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#0d0d0d]">{m.label}</div>
                    <div className="mt-0.5 text-[11px] leading-snug text-[#2a2a2a]/75">{m.desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Step-by-Step Quick Start */}
          <section>
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold tracking-wide text-[#0d0d0d]">ขั้นตอนการใช้งานหลัก</h3>
              <span className="text-[11px] font-medium text-[#2a2a2a]/60">{filteredSteps.length} ขั้นตอน</span>
            </div>

            {filteredSteps.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#0d0d0d]/25 bg-[#fffffe] p-6 text-center text-xs text-[#2a2a2a]/65">
                ไม่พบขั้นตอนที่ตรงกับคำว่า "{query}"
              </div>
            ) : (
              <div className="space-y-3">
                {filteredSteps.map((step, idx) => (
                  <div
                    key={step.title}
                    className="rounded-2xl border border-[#0d0d0d]/20 bg-[#fffffe] p-4 shadow-[0_2px_0_rgba(13,13,13,0.06)] transition hover:border-[#0d0d0d]/45"
                  >
                    <div className="flex items-start gap-3.5">
                      <div className="flex size-8 shrink-0 items-center justify-center rounded-xl border border-[#0d0d0d] bg-[#ff8e3c] text-xs font-extrabold text-[#0d0d0d] shadow-[2px_2px_0_#0d0d0d]">
                        {idx + 1}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <Icon name={step.icon} className="size-4 shrink-0 text-[#d9376e]" />
                          <h4 className="text-sm font-bold text-[#0d0d0d]">{step.title}</h4>
                        </div>
                        <p className="mt-1.5 text-xs leading-relaxed text-[#2a2a2a]/85 sm:text-[13px]">{step.desc}</p>
                        {step.tip && (
                          <div className="mt-2.5 flex items-start gap-2 rounded-lg bg-[#ff8e3c]/12 px-3 py-2 text-[11px] leading-snug text-[#7a3706]">
                            <Icon name="info" className="mt-0.5 size-3.5 shrink-0 text-[#d9376e]" />
                            <span>
                              <strong className="font-semibold">เคล็ดลับ:</strong> {step.tip}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Status Legend & Locations */}
          <section className="grid gap-4 sm:grid-cols-2">
            {/* Status Legend */}
            <div className="rounded-2xl border border-[#0d0d0d]/20 bg-[#fffffe] p-4 shadow-[0_2px_0_rgba(13,13,13,0.06)]">
              <h3 className="mb-3 text-sm font-bold text-[#0d0d0d]">ความหมายของสถานะ</h3>
              <div className="space-y-2.5">
                {filteredStatuses.map((item) => (
                  <div key={item.status} className="flex items-start gap-2.5">
                    <div className="pt-0.5">
                      <StatusBadge status={item.status} />
                    </div>
                    <p className="text-[11px] leading-snug text-[#2a2a2a]/80">{item.desc}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Locations & Notification Tip */}
            <div className="flex flex-col gap-4">
              <div className="rounded-2xl border border-[#0d0d0d]/20 bg-[#fffffe] p-4 shadow-[0_2px_0_rgba(13,13,13,0.06)]">
                <h3 className="mb-3 text-sm font-bold text-[#0d0d0d]">รูปแบบสถานที่เข้าพบ</h3>
                <div className="space-y-2">
                  {LOCATION_ITEMS.map((loc) => (
                    <div key={loc.type} className="flex items-center gap-2.5 text-xs text-[#2a2a2a]">
                      <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-[#eff0f3] text-[#0d0d0d]">
                        <Icon name={loc.icon} className="size-3.5" />
                      </span>
                      <span className="font-medium">{LOCATION_LABEL[loc.type]}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-[#0d0d0d]/20 bg-[#0d0d0d] p-4 text-[#fffffe]">
                <div className="flex items-center gap-2 text-xs font-bold text-[#ff8e3c]">
                  <Icon name="bell" className="size-4" />
                  <span>ระบบแจ้งเตือนอัตโนมัติ</span>
                </div>
                <p className="mt-1.5 text-[11px] leading-relaxed text-[#fffffe]/80">
                  ทุกความเคลื่อนไหวของคำขอ (อนุมัติ / ขอเลื่อนนัด / ปฏิเสธ) จะแจ้งเตือนที่ไอคอนกระดิ่งมุมขวาบน กดเพื่อเปิดดูรายการนั้นได้ทันที
                </p>
              </div>
            </div>
          </section>

          {/* FAQ Accordion */}
          <section>
            <h3 className="mb-3 text-sm font-bold text-[#0d0d0d]">คำถามที่พบบ่อย (FAQ)</h3>
            {filteredFaqs.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#0d0d0d]/25 bg-[#fffffe] p-5 text-center text-xs text-[#2a2a2a]/65">
                ไม่พบคำถามที่ตรงกับคำค้นหา
              </div>
            ) : (
              <div className="space-y-2">
                {filteredFaqs.map((faq, idx) => {
                  const isOpen = openFaq === idx
                  return (
                    <div
                      key={faq.q}
                      className="overflow-hidden rounded-xl border border-[#0d0d0d]/20 bg-[#fffffe] transition"
                    >
                      <button
                        type="button"
                        onClick={() => setOpenFaq(isOpen ? null : idx)}
                        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-xs font-bold text-[#0d0d0d] transition hover:bg-[#eff0f3]/60 sm:text-[13px]"
                        aria-expanded={isOpen}
                      >
                        <span>{faq.q}</span>
                        <Icon
                          name="right"
                          className={`size-4 shrink-0 text-[#2a2a2a]/60 transition-transform duration-200 ${
                            isOpen ? 'rotate-90 text-[#d9376e]' : ''
                          }`}
                        />
                      </button>
                      {isOpen && (
                        <div className="border-t border-[#0d0d0d]/10 bg-[#eff0f3]/45 px-4 py-3 text-xs leading-relaxed text-[#2a2a2a]/85">
                          {faq.a}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </section>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#0d0d0d]/15 bg-[#fffffe] px-5 py-3.5 sm:px-6">
          <div className="flex items-center gap-2 text-xs text-[#2a2a2a]/75">
            <Icon name="mail" className="size-4 text-[#d9376e]" />
            <span>
              ติดปัญหาการใช้งานติดต่อ{' '}
              <span className="font-semibold text-[#0d0d0d]">support@sp-psu.ac.th</span>
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#0d0d0d] bg-[#ff8e3c] px-4 py-1.5 text-xs font-bold text-[#0d0d0d] shadow-[2px_2px_0_#0d0d0d] transition hover:bg-[#ff7e21]"
          >
            เข้าใจแล้ว ปิดคู่มือ
          </button>
        </div>
      </aside>
    </div>
  )
}
