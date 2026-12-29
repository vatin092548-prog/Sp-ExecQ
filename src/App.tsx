import { useEffect, useState } from 'react'
import logoSouth from './assets/logo_south.png'
import AppointmentDetail from './components/AppointmentDetail'
import Inbox from './components/Inbox'
import { Icon } from './components/ui'
import UserManualDrawer from './components/UserManualDrawer'
import { ROLE_LABEL, type Role } from './data'
import Login from './pages/Login'
import Structure from './pages/admin/Structure'
import Users from './pages/admin/Users'
import ExecHome from './pages/executive/ExecHome'
import Reports from './pages/secretary/Reports'
import Requests from './pages/secretary/Requests'
import SecCalendar from './pages/secretary/SecCalendar'
import BookingForm from './pages/staff/BookingForm'
import MyAppointments from './pages/staff/MyAppointments'
import StaffCalendar from './pages/staff/StaffCalendar'
import { StoreProvider, useStore } from './store'

type Nav = { id: string; label: string; icon: string; badge?: number }

const THEME_KEY = 'sp-execq-theme'

function Shell() {
  const { me, logout, deptById, emails, appointments, toast } = useStore()
  const [page, setPage] = useState('')
  const [inbox, setInbox] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [bookDrawer, setBookDrawer] = useState(false)
  const [manualOpen, setManualOpen] = useState(false)
  const [notiApptId, setNotiApptId] = useState<string | null>(null)
  const [welcome, setWelcome] = useState<string | null>(null)
  const [eyeCare, setEyeCare] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem(THEME_KEY)
      return saved ? saved === 'eyecare' : true
    } catch {
      return true
    }
  })

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', eyeCare ? 'eyecare' : 'default')
    try {
      window.localStorage.setItem(THEME_KEY, eyeCare ? 'eyecare' : 'default')
    } catch {
      // ignore storage errors
    }
  }, [eyeCare])

  const navs: Record<Role, Nav[]> = {
    STAFF: [
      { id: 'calendar', label: 'ปฏิทินผู้บริหาร', icon: 'calendar' },
      {
        id: 'mine',
        label: 'คำขอของฉัน',
        icon: 'list',
        badge: appointments.filter((a) => a.requesterId === me?.id && a.status === 'RESCHEDULE').length,
      },
    ],
    SECRETARY: [
      {
        id: 'requests',
        label: 'คำขอจองคิว',
        icon: 'inbox',
        badge: appointments.filter((a) => a.kind === 'REQUEST' && (a.status === 'PENDING' || a.execReschedule)).length,
      },
      { id: 'calendar', label: 'ปฏิทินผู้บริหาร', icon: 'calendar' },
      { id: 'reports', label: 'รายงาน', icon: 'chart' },
    ],
    EXECUTIVE: [{ id: 'home', label: 'ตารางของฉัน', icon: 'calendar' }],
    ADMIN: [
      { id: 'users', label: 'บัญชีผู้ใช้งาน', icon: 'users' },
      { id: 'structure', label: 'โครงสร้างระบบ', icon: 'settings' },
    ],
  }

  useEffect(() => {
    if (me) {
      setPage(navs[me.role][0].id)
      setBookDrawer(false)
      setManualOpen(false)
      setProfileOpen(false)
      setInbox(false)
      setWelcome(`ยินดีต้อนรับเข้าสู่ระบบ, ${me.name}`)
      const timer = setTimeout(() => setWelcome(null), 3200)
      return () => clearTimeout(timer)
    } else {
      setWelcome(null)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [me?.id])

  if (!me) return <Login />
  const items = navs[me.role]
  const unread = emails.filter((e) => e.to === me.id && !e.read).length
  const todayLabel = new Intl.DateTimeFormat('th-TH', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).format(new Date())

  const content = () => {
    if (me.role === 'STAFF') return page === 'mine' ? <MyAppointments /> : <StaffCalendar />
    if (me.role === 'SECRETARY') return page === 'calendar' ? <SecCalendar /> : page === 'reports' ? <Reports /> : <Requests />
    if (me.role === 'EXECUTIVE') return <ExecHome />
    return page === 'structure' ? <Structure /> : <Users />
  }

  return (
    <div className="min-h-screen animate-[shell-enter_0.38s_cubic-bezier(0.16,1,0.3,1)] bg-[#eff0f3] text-[#0d0d0d]">
      {/* Lightweight Top Utility Strip (Logo + Bell + Profile) */}
      <header className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-4 pt-4 pb-2 sm:px-6 lg:px-8">
        {/* Left: Brand Logo (logo_south.png) + Role */}
        <div className="flex min-w-0 items-center gap-3 sm:gap-4">
          <div className="flex shrink-0 items-center rounded-xl border border-black/10 bg-[#0d0d0d] px-3 py-1.5 shadow-sm">
            <img src={logoSouth} alt="อุทยานวิทยาศาสตร์ ม.อ." className="h-7 w-auto sm:h-8" />
          </div>
          <span className="hidden h-9 w-px shrink-0 bg-[#0d0d0d]/15 sm:block" />
          <div className="min-w-0 leading-tight">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ff8e3c]/15 px-2.5 py-1 text-[10px] font-bold tracking-wide text-[#8b3f08]">
              <span className="size-1.5 rounded-full bg-[#ff8e3c]" />
              {ROLE_LABEL[me.role]}
            </span>
            <div className="mt-1 hidden max-w-[260px] truncate text-[11px] font-medium text-[#2a2a2a]/70 sm:block">
              อุทยานวิทยาศาสตร์ มหาวิทยาลัยสงขลานครินทร์
            </div>
          </div>
        </div>

        {/* Right: Date Chip + Bell + Profile Pill */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          <div className="hidden items-center gap-2 rounded-full bg-[#fffffe] px-3 py-1.5 text-xs font-medium text-[#2a2a2a] ring-1 ring-[#0d0d0d]/20 md:inline-flex">
            <span
              className="size-2 rounded-full"
              style={{ background: deptById(me.deptId)?.color || '#ff8e3c' }}
            />
            <span className="max-w-[140px] truncate">{deptById(me.deptId)?.name}</span>
            <span className="text-[#0d0d0d]/20">|</span>
            <span className="font-semibold text-[#0d0d0d]">{todayLabel}</span>
          </div>

          {/* Eye-Care Mode Toggle */}
          <button
            type="button"
            onClick={() => setEyeCare((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold ring-1 transition sm:px-3.5 ${
              eyeCare
                ? 'bg-[#e7dfc8] text-[#2c2a25] ring-[#6b6356]/35 hover:bg-[#ddd3b8]'
                : 'bg-[#fffffe] text-[#2a2a2a] ring-[#0d0d0d]/20 hover:bg-[#ff8e3c]/15'
            }`}
            aria-label={eyeCare ? 'ปิดโหมดถนอมสายตา' : 'เปิดโหมดถนอมสายตา'}
            title={eyeCare ? 'กำลังใช้งานโหมดถนอมสายตา (คลิกเพื่อสลับ)' : 'สลับเป็นโหมดถนอมสายตา'}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="size-4 shrink-0" aria-hidden>
              {eyeCare ? (
                <>
                  <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
                  <circle cx="12" cy="12" r="3" />
                </>
              ) : (
                <>
                  <circle cx="12" cy="12" r="4" />
                  <path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32 1.41-1.41" />
                </>
              )}
            </svg>
            <span className="hidden md:inline">{eyeCare ? 'ถนอมสายตา' : 'โหมดปกติ'}</span>
          </button>

          {/* User Manual Trigger */}
          <button
            type="button"
            onClick={() => {
              setManualOpen(true)
              setInbox(false)
              setProfileOpen(false)
            }}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#ff8e3c] px-3 py-2 text-xs font-bold text-[#0d0d0d] ring-1 ring-[#0d0d0d] shadow-[2px_2px_0_#0d0d0d] transition hover:-translate-y-0.5 hover:bg-[#ff7e21] active:translate-y-0 sm:px-3.5"
            aria-label="คู่มือการใช้งาน"
            title="คู่มือการใช้งานระบบ"
          >
            <Icon name="book" className="size-4 shrink-0" />
            <span className="hidden sm:inline">คู่มือใช้งาน</span>
          </button>

          {/* Notification Bell */}
          <div className="relative">
            <button
              onClick={() => {
                setInbox((v) => !v)
                setProfileOpen(false)
              }}
              className="relative rounded-full bg-[#fffffe] p-2.5 text-[#0d0d0d] ring-1 ring-[#0d0d0d]/20 transition hover:bg-[#ff8e3c]/15"
              aria-label="การแจ้งเตือน"
            >
              <Icon name="bell" className="size-4 sm:size-5" />
              {unread > 0 && (
                <span className="absolute top-1 right-1 flex size-4 items-center justify-center rounded-full bg-[#d9376e] text-[10px] font-bold text-white">
                  <span className="absolute inset-0 animate-ping rounded-full bg-[#d9376e] opacity-75" aria-hidden />
                  <span className="relative">{unread}</span>
                </span>
              )}
            </button>
            {inbox && (
              <Inbox
                onClose={() => setInbox(false)}
                onOpenAppt={(id) => setNotiApptId(id)}
                onNavigate={(p) => setPage(p)}
              />
            )}
          </div>

          {/* Profile Dropdown Pill */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setProfileOpen((v) => !v)
                setInbox(false)
              }}
              className="flex items-center gap-2 rounded-full border border-[#0d0d0d]/20 bg-[#fffffe] py-1 pr-3 pl-1 text-left transition hover:border-[#0d0d0d]"
            >
              <div
                className="flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold text-white"
                style={{ background: deptById(me.deptId)?.color }}
              >
                {me.name.replace('ดร.', '').charAt(0)}
              </div>
              <div className="hidden leading-tight sm:block">
                <div className="max-w-[140px] truncate text-xs font-semibold text-[#0d0d0d]">{me.name}</div>
                <div className="max-w-[140px] truncate text-[10px] text-[#2a2a2a]/70">
                  {me.title || deptById(me.deptId)?.name}
                </div>
              </div>
              <Icon
                name="right"
                className={`size-3.5 text-[#2a2a2a]/60 transition-transform duration-200 ${profileOpen ? 'rotate-90' : ''}`}
              />
            </button>

            {profileOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setProfileOpen(false)} />
                <div className="animate-[popover-in_0.2s_ease-out] origin-top-right absolute right-0 z-50 mt-2 w-64 overflow-hidden rounded-xl border border-[#0d0d0d] bg-[#fffffe] p-2 text-[#0d0d0d] shadow-[4px_4px_0_#0d0d0d]">
                  <div className="rounded-lg bg-[#eff0f3] px-3 py-2.5">
                    <div className="text-sm font-bold text-[#0d0d0d]">{me.name}</div>
                    <div className="mt-0.5 text-xs text-[#2a2a2a]/80">
                      {ROLE_LABEL[me.role]} · {deptById(me.deptId)?.name}
                    </div>
                    <div className="mt-2 inline-flex items-center gap-1.5 text-[11px] font-medium text-[#d9376e]">
                      <span className="size-1.5 rounded-full bg-[#ff8e3c]" />
                      <span>{todayLabel}</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false)
                      logout()
                    }}
                    className="mt-1.5 flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-semibold text-[#d9376e] transition hover:bg-[#d9376e]/10"
                  >
                    <Icon name="logout" className="size-4" />
                    <span>ออกจากระบบ</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Main Workspace Content (extra bottom padding for Floating Dock) */}
      <main
        key={page}
        className="mx-auto max-w-[1440px] animate-[page-enter_0.32s_cubic-bezier(0.16,1,0.3,1)] px-4 pt-3 pb-28 sm:px-6 lg:px-8"
      >
        {content()}
      </main>

      {/* Floating Bottom Dock (macOS/visionOS-style frosted glass centered at bottom) */}
      <div className="pointer-events-none fixed inset-x-0 bottom-5 z-40 flex justify-center px-4">
        <nav
          aria-label="เมนูหลัก"
          className="pointer-events-auto flex max-w-full items-center gap-1.5 overflow-x-auto rounded-2xl border-2 border-[#0d0d0d] bg-[#fffffe]/88 p-1.5 text-[#0d0d0d] shadow-[0_18px_42px_rgba(13,13,13,0.18)] backdrop-blur-2xl"
        >
          {items.map((n) => {
            const active = page === n.id
            return (
              <button
                key={n.id}
                onClick={() => setPage(n.id)}
                className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold whitespace-nowrap transition-all duration-300 ease-[cubic-bezier(.34,1.56,.64,1)] sm:text-sm ${
                  active
                    ? 'scale-[1.02] bg-[#ff8e3c] text-[#0d0d0d] ring-1 ring-[#0d0d0d] shadow-[2px_2px_0_#0d0d0d]'
                    : 'text-[#2a2a2a] hover:-translate-y-0.5 hover:bg-[#eff0f3] hover:text-[#0d0d0d]'
                }`}
              >
                <Icon name={n.icon} className="size-4" />
                <span>{n.label}</span>
                {!!n.badge && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[11px] font-bold leading-none ${
                      active ? 'bg-[#0d0d0d] text-[#fffffe]' : 'bg-[#d9376e] text-white'
                    }`}
                  >
                    {n.badge}
                  </span>
                )}
              </button>
            )
          })}

          {me.role === 'STAFF' && (
            <>
              <span className="mx-1 h-7 w-px shrink-0 bg-[#0d0d0d]/15" aria-hidden />
              <button
                type="button"
                onClick={() => setBookDrawer(true)}
                className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#0d0d0d] px-4 py-2.5 text-xs font-semibold text-[#fffffe] whitespace-nowrap transition hover:-translate-y-0.5 hover:bg-[#2a2a2a] active:scale-[0.98] sm:text-sm"
              >
                <Icon name="plus" className="size-4 text-[#ff8e3c]" />
                <span>จองคิว</span>
              </button>
            </>
          )}
        </nav>
      </div>

      {/* Slide-Over Booking Drawer */}
      {bookDrawer && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-[#0d0d0d]/45 backdrop-blur-xs transition-opacity"
            onClick={() => setBookDrawer(false)}
          />
          <aside className="relative z-10 flex h-full w-full max-w-xl animate-[drawer-in_0.32s_cubic-bezier(0.16,1,0.3,1)] flex-col border-l-2 border-[#0d0d0d] bg-[#fffffe] text-[#0d0d0d] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#0d0d0d]/15 bg-[#eff0f3] px-6 py-4">
              <div>
                <div className="text-[11px] font-bold tracking-wider text-[#d9376e] uppercase">คำขอจองคิว</div>
                <h2 className="text-lg font-bold text-[#0d0d0d]">ส่งคำขอเข้าพบผู้บริหาร</h2>
              </div>
              <button
                type="button"
                onClick={() => setBookDrawer(false)}
                className="rounded-lg p-2 text-[#2a2a2a] transition hover:bg-[#0d0d0d]/10"
                aria-label="ปิดหน้าต่างจองคิว"
              >
                <Icon name="x" className="size-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6">
              <BookingForm
                onDone={() => {
                  setBookDrawer(false)
                  setPage('mine')
                }}
              />
            </div>
          </aside>
        </div>
      )}

      {/* Animated Toast (positioned above Floating Dock) */}
      {(toast || welcome) && (
        <div className="fixed bottom-24 left-1/2 z-[60] flex -translate-x-1/2 animate-[toast-up_0.28s_cubic-bezier(0.16,1,0.3,1)] items-center gap-2 rounded-xl border border-[#0d0d0d] bg-[#0d0d0d] px-4 py-3 text-sm text-[#fffffe] shadow-[3px_3px_0_#ff8e3c]">
          <Icon name="check" className="size-4 text-[#ff8e3c]" /> {toast || welcome}
        </div>
      )}

      <AppointmentDetail appt={appointments.find((a) => a.id === notiApptId) || null} onClose={() => setNotiApptId(null)} />
      <UserManualDrawer open={manualOpen} onClose={() => setManualOpen(false)} initialRole={me.role} isLoggedIn />
    </div>
  )
}

export default function App() {
  return (
    <StoreProvider>
      <Shell />
    </StoreProvider>
  )
}
