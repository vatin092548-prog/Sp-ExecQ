import { useEffect, useRef, useState } from 'react'
import parkHero1 from '../assets/49de1292-dd4b-4aa2-adc3-7259c275428b.png'
import parkHero2 from '../assets/7cf4aa05-4066-41f8-bea6-59239020c951.png'
import parkHero3 from '../assets/8dedc1e10b3cff34e4dac04d388413b7.jpg'
import loginThumb3 from '../assets/979240fe-0640-4983-82d2-113e5f39a399.png'
import logoPsu from '../assets/psu1.webp'
import logoSouth from '../assets/logo_south.png'
import { Icon } from '../components/ui'
import { ROLE_LABEL } from '../data'
import { useStore } from '../store'

const REMEMBER_KEY = 'sp-execq-username'
const CLOUD_IMG =
  'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261115_005635_6590354a-216c-40a2-9f84-93abe97dc7b1.png&w=2400&q=85'

const demos = [
  { u: 'staff', role: 'STAFF' as const },
  { u: 'secretary', role: 'SECRETARY' as const },
  { u: 'director', role: 'EXECUTIVE' as const },
  { u: 'admin', role: 'ADMIN' as const },
]

interface Slide {
  id: number
  photo: string
  pos: string
  titleLines: string[]
  captionTitle: string
  captionDesc: string
  thumb: string
  thumbLabel: string
}

const SLIDES: Slide[] = [
  {
    id: 0,
    photo: parkHero1,
    pos: 'center 58%',
    titleLines: ['EXECUTIVE', 'QUEUE'],
    captionTitle: 'ศูนย์ประสานงานผู้บริหาร',
    captionDesc: 'ระบบจองคิวและบริหารจัดการตารางเวลาผู้บริหาร อุทยานวิทยาศาสตร์ ม.อ.',
    thumb: parkHero1,
    thumbLabel: 'อาคารอำนวยการ',
  },
  {
    id: 1,
    photo: parkHero2,
    pos: 'center 52%',
    titleLines: ['SEAMLESS', 'SCHEDULE'],
    captionTitle: 'จัดการตารางอย่างเป็นระบบ',
    captionDesc: 'ตรวจสอบเวลาว่าง ส่งคำขอเข้าพบ และประสานงานเลขานุการได้ในที่เดียว',
    thumb: parkHero2,
    thumbLabel: 'พื้นที่นวัตกรรม',
  },
  {
    id: 2,
    photo: loginThumb3,
    pos: 'center 45%',
    titleLines: ['SCIENCE', 'PARK PSU'],
    captionTitle: 'อุทยานวิทยาศาสตร์ ม.อ.',
    captionDesc: 'ขับเคลื่อนนวัตกรรมและการบริหารงานสู่ความยั่งยืนอย่างมีประสิทธิภาพ',
    thumb: loginThumb3,
    thumbLabel: 'วิสัยทัศน์อนาคต',
  },
]

const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

export default function Login() {
  const { login } = useStore()
  const [u, setU] = useState(() => localStorage.getItem(REMEMBER_KEY) || '')
  const [p, setP] = useState('')
  const [remember, setRemember] = useState(() => !!localStorage.getItem(REMEMBER_KEY))
  const [show, setShow] = useState(false)
  const [caps, setCaps] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const [phase, setPhase] = useState<'idle' | 'loading' | 'success' | 'portal'>('idle')
  const [help, setHelp] = useState<'forgot' | 'new' | null>(null)

  // Cinematic 3-slide misty wipe state
  const [active, setActive] = useState(0)
  const [prev, setPrev] = useState<number | null>(null)
  const [wipe, setWipe] = useState(1) // 0..1 during transition
  const [captionShown, setCaptionShown] = useState(false)
  const [pointer, setPointer] = useState({ x: 0, y: 0 })
  const rafRef = useRef<number | null>(null)
  const activeRef = useRef(0)

  const goTo = (nextIdx: number) => {
    if (nextIdx === activeRef.current) return
    if (rafRef.current) cancelAnimationFrame(rafRef.current)

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      activeRef.current = nextIdx
      setPrev(null)
      setActive(nextIdx)
      setWipe(1)
      setCaptionShown(true)
      return
    }

    const oldIdx = activeRef.current
    activeRef.current = nextIdx
    setPrev(oldIdx)
    setActive(nextIdx)
    setWipe(0)
    setCaptionShown(false)

    const duration = 1250
    const start = performance.now()
    const tick = (now: number) => {
      const raw = Math.min(1, (now - start) / duration)
      const eased = easeInOutCubic(raw)
      setWipe(eased)
      if (raw < 1) {
        rafRef.current = requestAnimationFrame(tick)
      } else {
        setPrev(null)
        setWipe(1)
      }
    }
    rafRef.current = requestAnimationFrame(tick)
    setTimeout(() => setCaptionShown(true), 650)
  }

  useEffect(() => {
    const introTimer = setTimeout(() => setCaptionShown(true), 700)
    const autoTimer = setInterval(() => {
      goTo((activeRef.current + 1) % SLIDES.length)
    }, 6200)
    return () => {
      clearTimeout(introTimer)
      clearInterval(autoTimer)
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (phase !== 'idle') return
    setErr(null)
    setPhase('loading')
    setTimeout(() => {
      const error = login(u, p)
      if (error) {
        setErr(error)
        setPhase('idle')
        return
      }
      if (remember) localStorage.setItem(REMEMBER_KEY, u.trim())
      else localStorage.removeItem(REMEMBER_KEY)
      setPhase('success')
      setTimeout(() => {
        setPhase('portal')
        setTimeout(() => login(u, p), 320)
      }, 420)
    }, 360)
  }

  const currentSlide = SLIDES[active]
  const isWiping = prev !== null && wipe < 1
  const mistOpacity = isWiping ? Math.sin(Math.PI * wipe) * 0.92 : 0
  const mistLeftPct = 100 - wipe * 135

  // Right-rail concentric ring positioning based on active index (0=top, 1=mid, 2=bottom)
  const thumbStep = 74
  const activeCenterY = active * thumbStep + 44

  return (
    <div
      onMouseMove={(e) => {
        const nx = (e.clientX / window.innerWidth - 0.5) * 2
        const ny = (e.clientY / window.innerHeight - 0.5) * 2
        setPointer({ x: nx, y: ny })
      }}
      className="relative min-h-screen w-full overflow-hidden bg-[#f7d9c6] text-[#1d1a1c] antialiased select-none"
      style={{ fontFamily: "'Urbanist', 'IBM Plex Sans Thai', sans-serif" }}
    >
      {/* 1. Stacked Full-Bleed Slides with Misty Right-to-Left Wipe */}
      <div className="absolute inset-0 overflow-hidden">
        {SLIDES.map((s, idx) => {
          const isIncoming = idx === active
          const isOutgoing = idx === prev
          if (!isIncoming && !isOutgoing) return null

          const zIndex = isIncoming ? 2 : 1
          const maskStopA = Math.max(0, wipe * 135 - 35)
          const maskStopMid = Math.max(0, wipe * 135 - 17.5)
          const maskStopB = Math.max(0, wipe * 135)
          const maskCss =
            isIncoming && isWiping
              ? `linear-gradient(to left, rgba(0,0,0,1) 0%, rgba(0,0,0,1) ${maskStopA}%, rgba(0,0,0,0.6) ${maskStopMid}%, rgba(0,0,0,0) ${maskStopB}%)`
              : undefined

          const scale = isIncoming && isWiping ? 1.12 - wipe * 0.08 : isOutgoing ? 1.04 + wipe * 0.05 : 1.04
          const shiftX = isIncoming && isWiping ? (1 - wipe) * 2 : isOutgoing ? -wipe * 2 : 0

          return (
            <div
              key={s.id}
              className="absolute inset-[-3%]"
              style={{
                zIndex,
                WebkitMaskImage: maskCss,
                maskImage: maskCss,
              }}
            >
              {/* Photo layer with pointer parallax */}
              <div
                className="h-full w-full bg-cover transition-transform duration-300 ease-out"
                style={{
                  backgroundImage: `url(${s.photo})`,
                  backgroundPosition: s.pos,
                  transform: `scale(${scale}) translate3d(${shiftX + pointer.x * -0.6}%, ${pointer.y * -0.5}%, 0)`,
                }}
              />

              {/* Mauve top tint behind navigation */}
              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(84,64,74,0.52) 0%, rgba(84,64,74,0.18) 28%, rgba(84,64,74,0.06) 55%, transparent 78%)',
                }}
              />
            </div>
          )
        })}

        {/* Moving Soft Mist Band on Wipe Edge */}
        {isWiping && (
          <div
            className="pointer-events-none absolute inset-y-0 z-10 w-[34vw] blur-[10px]"
            style={{
              left: `${mistLeftPct}%`,
              opacity: mistOpacity,
              background: 'radial-gradient(closest-side, rgba(255,236,226,0.78), rgba(255,236,226,0))',
            }}
          />
        )}

        {/* Volumetric Drifting Clouds (screen-blended, edge-masked) */}
        <div
          className="pointer-events-none absolute right-[-4%] bottom-[-6%] left-[-4%] z-[6] h-[72vh] overflow-hidden"
          style={{
            WebkitMaskImage: 'linear-gradient(to bottom, rgba(0,0,0,0) 0%, rgba(0,0,0,1) 40%)',
            maskImage: 'linear-gradient(to bottom, rgba(0,0,0,0) 0%, rgba(0,0,0,1) 40%)',
          }}
        >
          <div
            className="absolute inset-y-0 -right-[22%] -left-[22%] bg-cover bg-bottom opacity-65 mix-blend-screen"
            style={{
              backgroundImage: `url(${CLOUD_IMG})`,
              animation: 'cloud-drift 26s ease-in-out infinite alternate',
              WebkitMaskImage: 'linear-gradient(to right, transparent 0%, black 18%, black 82%, transparent 100%)',
              maskImage: 'linear-gradient(to right, transparent 0%, black 18%, black 82%, transparent 100%)',
            }}
          />
          <div
            className="absolute inset-y-0 -right-[22%] -left-[22%] -scale-x-100 bg-cover bg-bottom opacity-50 mix-blend-screen"
            style={{
              backgroundImage: `url(${CLOUD_IMG})`,
              animation: 'cloud-drift 34s ease-in-out infinite alternate-reverse',
              WebkitMaskImage: 'linear-gradient(to right, transparent 0%, black 18%, black 82%, transparent 100%)',
              maskImage: 'linear-gradient(to right, transparent 0%, black 18%, black 82%, transparent 100%)',
            }}
          />
        </div>

        {/* Sunset Peach Bottom Fade */}
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 z-[7] h-[46vh]"
          style={{
            background:
              'linear-gradient(to bottom, rgba(247,217,198,0) 0%, rgba(247,217,198,0.46) 45%, rgba(247,217,198,0.92) 82%, #f7d9c6 100%)',
          }}
        />
      </div>

      {/* 2. Top Navigation Bar (74px, transparent over hero with 1px hairline) */}
      <header className="relative z-20 flex h-[74px] w-full items-center justify-between border-b border-white/25 px-5 sm:px-[clamp(24px,6vw,96px)]">
        <div className="flex items-center">
          <img src={logoPsu} alt="มหาวิทยาลัยสงขลานครินทร์" className="h-14 w-auto rounded-lg bg-white/20 p-1.5 drop-shadow-sm backdrop-blur-sm sm:h-16" />
          <span className="mx-4 hidden h-9 w-px bg-white/40 sm:inline-block" />
          <span className="hidden text-xs font-medium tracking-wider text-white/85 sm:inline-block">
            อุทยานวิทยาศาสตร์ มหาวิทยาลัยสงขลานครินทร์
          </span>
        </div>

        <div className="flex items-center gap-3">
          <span className="hidden rounded-full border border-white/30 bg-white/10 px-3 py-1 text-xs font-medium text-white/90 backdrop-blur-sm md:inline-flex">
            ระบบจองคิวผู้บริหาร
          </span>
          <button
            type="button"
            onClick={() => setHelp(help ? null : 'new')}
            className="inline-flex items-center gap-2 rounded-[9px] border border-white/45 bg-white/10 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-sm transition hover:bg-white/20"
          >
            <Icon name="help" className="size-4" />
            <span>ช่วยเหลือ</span>
          </button>
        </div>
      </header>

      {/* 3. Main Content Layer: Top-Left Logo + Login Card & Top-Right Concentric Rail */}
      <main className="relative z-20 mx-auto flex min-h-[calc(100vh-74px)] w-full max-w-[1440px] flex-col justify-center px-5 py-5 sm:px-[clamp(24px,6vw,96px)] lg:flex-row lg:items-start lg:justify-between lg:pt-6">
        {/* Login Card (White rounded Sunset Peach style) */}
        <section className="mx-auto w-full max-w-[430px] lg:mx-0">
          <div className="mb-3.5 flex items-center justify-center px-1">
            <img
              src={logoSouth}
              alt="อุทยานวิทยาศาสตร์ ม.อ."
              className="h-16 w-auto drop-shadow-[0_4px_14px_rgba(29,26,28,0.45)] sm:h-20"
            />
          </div>
          <div className="overflow-hidden rounded-[26px] bg-white/94 p-6 shadow-[0_24px_64px_rgba(100,56,48,0.22)] ring-1 ring-white/80 backdrop-blur-xl sm:p-7">
            {help ? (
              /* Help / Forgot Password View */
              <div className="space-y-5">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f7d9c6]/70 px-2.5 py-0.5 text-[11px] font-semibold text-[#5c5156]">
                    SUPPORT & ASSISTANCE
                  </span>
                  <h2 className="mt-2 text-2xl font-bold text-[#1d1a1c]">
                    {help === 'forgot' ? 'ลืมรหัสผ่าน?' : 'สำหรับผู้ใช้งานครั้งแรก'}
                  </h2>
                  <p className="mt-1 text-xs text-[#5c5156]">ศูนย์ประสานงานผู้ดูแลระบบ SP-ExecQ อุทยานวิทยาศาสตร์ ม.อ.</p>
                </div>

                <div className="space-y-3 rounded-2xl bg-[#fdf0e7] p-4 text-xs leading-relaxed text-[#5c5156] ring-1 ring-[#f7d9c6]">
                  {help === 'forgot' ? (
                    <p>
                      หากท่านลืมรหัสผ่านหรือต้องการรีเซ็ตบัญชี กรุณาติดต่อผู้ดูแลระบบพร้อมแจ้ง{' '}
                      <b className="text-[#1d1a1c]">ชื่อผู้ใช้ (Username)</b> และหน่วยงานของท่าน
                    </p>
                  ) : (
                    <p>
                      บุคลากรใหม่ที่ยังไม่มีบัญชีเข้าใช้งาน กรุณาติดต่อผู้ดูแลระบบเพื่อขอรับ{' '}
                      <b className="text-[#1d1a1c]">Username และรหัสผ่านเริ่มต้น</b> โดยระบุชื่อ-นามสกุลและสังกัดหน่วยงาน
                    </p>
                  )}
                  <div className="flex items-center gap-2.5 rounded-xl bg-white px-3.5 py-2.5 ring-1 ring-[#f7d9c6]">
                    <Icon name="mail" className="size-4 shrink-0 text-[#f39419]" />
                    <div>
                      <div className="text-[10px] text-[#8a7f83]">อีเมลผู้ดูแลระบบ</div>
                      <div className="font-semibold text-[#1d1a1c]">support@sp-psu.ac.th</div>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setHelp(null)}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1d1a1c] py-2.5 text-sm font-semibold text-white transition hover:bg-[#332d30]"
                >
                  <Icon name="left" className="size-4" />
                  <span>กลับไปหน้าเข้าสู่ระบบ</span>
                </button>
              </div>
            ) : (
              /* Main Login Form */
              <>
                <div className="mb-5 flex items-start justify-between gap-3">
                  <div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f7d9c6]/80 px-2.5 py-0.5 text-[11px] font-semibold text-[#5c5156]">
                      SIGN IN
                    </span>
                    <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-[#1d1a1c]">เข้าสู่ระบบ SP-ExecQ</h1>
                    <p className="mt-0.5 text-xs text-[#5c5156]">ลงชื่อเข้าใช้งานระบบจองคิวผู้บริหาร</p>
                  </div>
                </div>

                <form onSubmit={submit} className="space-y-3.5">
                  <label className="block">
                    <span className="mb-1 block text-xs font-semibold text-[#5c5156]">ชื่อผู้ใช้ (Username)</span>
                    <span className="relative block">
                      <Icon name="user" className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[#8a7f83]" />
                      <input
                        value={u}
                        onChange={(e) => setU(e.target.value)}
                        autoComplete="username"
                        placeholder="กรอกชื่อผู้ใช้ของคุณ"
                        className="w-full rounded-xl border border-[#e6d5cb] bg-[#fdfaf8] py-2.5 pr-3.5 pl-10 text-sm text-[#1d1a1c] placeholder:text-[#8a7f83] focus:border-[#f39419] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#f39419]/20"
                      />
                    </span>
                  </label>

                  <label className="block">
                    <span className="mb-1 block text-xs font-semibold text-[#5c5156]">รหัสผ่าน</span>
                    <span className="relative block">
                      <Icon name="lock" className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[#8a7f83]" />
                      <input
                        type={show ? 'text' : 'password'}
                        value={p}
                        onChange={(e) => setP(e.target.value)}
                        onKeyDown={(e) => setCaps(e.getModifierState('CapsLock'))}
                        onKeyUp={(e) => setCaps(e.getModifierState('CapsLock'))}
                        onBlur={() => setCaps(false)}
                        autoComplete="current-password"
                        placeholder="กรอกรหัสผ่าน"
                        className="w-full rounded-xl border border-[#e6d5cb] bg-[#fdfaf8] py-2.5 pr-10 pl-10 text-sm text-[#1d1a1c] placeholder:text-[#8a7f83] focus:border-[#f39419] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#f39419]/20"
                      />
                      <button
                        type="button"
                        onClick={() => setShow((v) => !v)}
                        className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-lg p-1 text-[#8a7f83] transition hover:bg-[#f7d9c6]/50 hover:text-[#1d1a1c]"
                        aria-label={show ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'}
                      >
                        <Icon name={show ? 'eye' : 'eyeOff'} className="size-4" />
                      </button>
                    </span>
                    {caps && (
                      <span className="mt-1 flex items-center gap-1 text-xs font-medium text-amber-700">
                        <Icon name="alert" className="size-3.5" /> เปิด Caps Lock อยู่
                      </span>
                    )}
                  </label>

                  <div className="flex items-center justify-between text-xs">
                    <label className="flex cursor-pointer items-center gap-2 text-[#5c5156] select-none">
                      <input
                        type="checkbox"
                        checked={remember}
                        onChange={(e) => setRemember(e.target.checked)}
                        className="size-3.5 rounded border-[#e6d5cb] accent-[#f39419]"
                      />
                      จำชื่อผู้ใช้
                    </label>
                    <button
                      type="button"
                      onClick={() => setHelp('forgot')}
                      className="font-semibold text-[#5c5156] hover:text-[#f39419] hover:underline"
                    >
                      ลืมรหัสผ่าน?
                    </button>
                  </div>

                  {err && (
                    <p role="alert" className="flex items-center gap-2 rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700 ring-1 ring-rose-200">
                      <Icon name="alert" className="size-4 shrink-0" /> {err}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={phase !== 'idle'}
                    className={`flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold text-white shadow-lg transition-all duration-300 active:scale-[0.99] disabled:cursor-default ${
                      phase === 'success' || phase === 'portal'
                        ? 'bg-emerald-600 shadow-emerald-600/25'
                        : 'bg-[#f39419] shadow-[#f39419]/30 hover:bg-[#e0820a]'
                    }`}
                  >
                    {phase === 'loading' ? (
                      <>
                        <span className="size-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                        <span>กำลังตรวจสอบ...</span>
                      </>
                    ) : phase === 'success' || phase === 'portal' ? (
                      <>
                        <Icon name="check" className="size-4" />
                        <span>เข้าสู่ระบบสำเร็จ</span>
                      </>
                    ) : (
                      <>
                        <span>เข้าสู่ระบบ</span>
                        <Icon name="arrowRight" className="size-4" />
                      </>
                    )}
                  </button>
                </form>

                {/* Demo Accounts */}
                <details className="mt-4 rounded-xl border border-dashed border-[#e6d5cb] bg-[#fdfaf8] p-2.5">
                  <summary className="cursor-pointer list-none text-center text-[11px] font-medium text-[#5c5156] hover:text-[#1d1a1c]">
                    บัญชีทดลองสำหรับการสาธิต (รหัสผ่าน 1234)
                  </summary>
                  <div className="mt-2 grid grid-cols-2 gap-1.5">
                    {demos.map((d) => (
                      <button
                        key={d.u}
                        type="button"
                        onClick={() => {
                          setU(d.u)
                          setP('1234')
                          setErr(null)
                        }}
                        className="rounded-lg border border-[#ead9cf] bg-white px-2.5 py-1.5 text-left transition hover:border-[#f39419] hover:bg-[#fdf0e7]"
                      >
                        <div className="text-[11px] font-semibold text-[#1d1a1c]">{ROLE_LABEL[d.role]}</div>
                        <div className="text-[10px] text-[#8a7f83]">{d.u}</div>
                      </button>
                    ))}
                  </div>
                </details>
              </>
            )}
          </div>
        </section>

        {/* Right Rail: Caption + Connector + Round Thumbnails on Concentric Rings (Top-Right under header) */}
        <aside className="hidden items-center justify-end gap-5 lg:mt-2 lg:flex lg:self-start">
          {/* Caption Block */}
          <div
            className="flex max-w-[270px] items-start gap-4 text-right text-white transition-all duration-700"
            style={{
              opacity: captionShown ? 1 : 0,
              transform: captionShown ? 'translateX(0)' : 'translateX(14px)',
            }}
          >
            <div className="space-y-1.5 drop-shadow-[0_2px_12px_rgba(40,20,20,0.45)]">
              <h2 className="text-2xl font-light tracking-wide">{currentSlide.captionTitle}</h2>
              <p className="text-xs leading-relaxed text-white/90">{currentSlide.captionDesc}</p>
            </div>
            <span className="h-20 w-[3px] shrink-0 rounded-full bg-white/90 shadow-sm" />
          </div>

          {/* Horizontal Connector Bar */}
          <span
            className="h-[3px] w-12 rounded-full bg-white/85 transition-transform duration-500"
            style={{ transform: captionShown ? 'scaleX(1)' : 'scaleX(0)', transformOrigin: 'right' }}
          />

          {/* Concentric Rings + Vertical Thumbnails Column */}
          <div className="relative flex flex-col items-center gap-3.5 py-2" style={{ width: 120 }}>
            {/* Inner & Outer Concentric Rings centered on active thumbnail */}
            <div
              className="pointer-events-none absolute left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-[1.5px] border-white/50 transition-all duration-700"
              style={{
                top: activeCenterY,
                width: 148,
                height: 148,
              }}
            />
            <div
              className="pointer-events-none absolute left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-[1.5px] border-white/35 transition-all duration-700"
              style={{
                top: activeCenterY,
                width: 224,
                height: 224,
              }}
            />

            {SLIDES.map((s, idx) => {
              const isAct = idx === active
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => goTo(idx)}
                  title={s.thumbLabel}
                  className={`relative z-10 overflow-hidden rounded-full border-[3px] border-white/95 bg-cover bg-center shadow-[0_10px_26px_rgba(60,30,30,0.3)] transition-all duration-700 hover:scale-105 ${
                    isAct ? 'size-[88px] ring-4 ring-white/45' : 'size-[52px] opacity-85 hover:opacity-100'
                  }`}
                  style={{ backgroundImage: `url(${s.thumb})` }}
                  aria-label={`สไลด์ ${idx + 1}: ${s.thumbLabel}`}
                />
              )
            })}
          </div>
        </aside>
      </main>

      {/* Portal Dissolve into Workspace */}
      <div
        className={`pointer-events-none fixed inset-0 z-50 bg-[#f7d9c6] transition-opacity duration-300 ease-out ${
          phase === 'portal' ? 'opacity-100' : 'opacity-0'
        }`}
        aria-hidden
      />

      <style>{`
        @keyframes title-rise {
          from {
            opacity: 0;
            transform: translateY(105%);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </div>
  )
}
