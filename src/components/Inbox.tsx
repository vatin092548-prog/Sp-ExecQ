import { useState } from 'react'
import { thaiDateTime, type Appointment, type Email } from '../data'
import { useStore } from '../store'
import { Icon } from './ui'

export default function Inbox({
  onClose,
  onOpenAppt,
  onNavigate,
}: {
  onClose: () => void
  onOpenAppt?: (id: string) => void
  onNavigate?: (page: string) => void
}) {
  const { emails, setEmails, appointments, me } = useStore()
  const [tab, setTab] = useState<'ALL' | 'UNREAD'>('ALL')

  const mine = emails.filter((e) => e.to === me?.id)
  const unreadCount = mine.filter((e) => !e.read).length
  const list = tab === 'UNREAD' ? mine.filter((e) => !e.read) : mine

  const findAppointmentForEmail = (e: Email): Appointment | undefined => {
    const idx = e.subject.indexOf(':')
    const titlePart = idx >= 0 ? e.subject.slice(idx + 1).trim() : e.subject.trim()
    if (!titlePart) return undefined
    const matches = appointments
      .filter((a) => a.title === titlePart || e.subject.includes(a.title))
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
    return matches[0]
  }

  const handleClick = (e: Email) => {
    if (!e.read) {
      setEmails((prev) => prev.map((x) => (x.id === e.id ? { ...x, read: true } : x)))
    }
    const appt = findAppointmentForEmail(e)
    onClose()
    if (me?.role === 'STAFF') onNavigate?.('mine')
    else if (me?.role === 'SECRETARY') onNavigate?.('requests')
    else if (me?.role === 'EXECUTIVE') onNavigate?.('home')
    if (appt) onOpenAppt?.(appt.id)
  }

  const markAllRead = () => {
    if (unreadCount === 0) return
    setEmails((prev) => prev.map((e) => (e.to === me?.id ? { ...e, read: true } : e)))
  }

  return (
    <>
      <div className="fixed inset-0 z-40" onClick={onClose} />
      <div className="animate-[popover-in_0.2s_ease-out] origin-top-right absolute top-12 right-0 z-50 w-[370px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-[#0d0d0d] bg-[#fffffe] text-[#0d0d0d] shadow-[4px_4px_0_#0d0d0d]">
        <div className="flex items-center justify-between border-b border-[#0d0d0d]/15 bg-[#eff0f3] px-4 py-3">
          <div>
            <div className="flex items-center gap-2 text-sm font-bold text-[#0d0d0d]">
              <span>กล่อง Email แจ้งเตือน</span>
              {unreadCount > 0 && (
                <span className="rounded-full bg-[#d9376e] px-1.5 py-0.5 text-[10px] font-bold text-white">{unreadCount}</span>
              )}
            </div>
            <div className="text-xs text-[#2a2a2a]/70">ส่งถึง {me?.email}</div>
          </div>
          <button
            type="button"
            disabled={unreadCount === 0}
            onClick={markAllRead}
            className="text-xs font-semibold text-[#d9376e] hover:underline disabled:opacity-40 disabled:no-underline"
          >
            อ่านทั้งหมด
          </button>
        </div>

        <div className="flex gap-1 border-b border-[#0d0d0d]/10 bg-[#fffffe] px-3 py-2 text-xs">
          {[
            { id: 'ALL' as const, label: `ทั้งหมด (${mine.length})` },
            { id: 'UNREAD' as const, label: `ยังไม่อ่าน (${unreadCount})` },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                tab === t.id ? 'bg-[#0d0d0d] text-[#ff8e3c]' : 'text-[#2a2a2a]/70 hover:bg-[#eff0f3]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <ul className="max-h-96 divide-y divide-[#0d0d0d]/10 overflow-y-auto">
          {list.length === 0 && (
            <li className="px-4 py-8 text-center text-sm text-[#2a2a2a]/50">
              {tab === 'UNREAD' ? 'ไม่มีข้อความที่ยังไม่อ่าน' : 'ไม่มี Email แจ้งเตือน'}
            </li>
          )}
          {list.map((e) => {
            const matchedAppt = findAppointmentForEmail(e)
            return (
              <li key={e.id}>
                <button
                  type="button"
                  onClick={() => handleClick(e)}
                  className={`flex w-full gap-3 px-4 py-3 text-left transition hover:bg-[#fff2e8]/80 ${
                    e.read ? '' : 'bg-[#fff2e8]'
                  }`}
                >
                  <div className="relative mt-0.5 shrink-0">
                    <Icon name="inbox" className={`size-4 ${e.read ? 'text-[#2a2a2a]/45' : 'text-[#ff8e3c]'}`} />
                    {!e.read && <span className="absolute -top-0.5 -right-0.5 size-2 rounded-full bg-[#d9376e]" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className={`text-sm ${e.read ? 'text-[#2a2a2a]' : 'font-bold text-[#0d0d0d]'}`}>{e.subject}</div>
                    <div className="mt-0.5 text-xs text-[#2a2a2a]/75">{e.body}</div>
                    <div className="mt-1 flex items-center justify-between text-[11px] text-[#2a2a2a]/50">
                      <span>{thaiDateTime(e.at)}</span>
                      {matchedAppt && <span className="font-semibold text-[#d9376e]">ดูรายละเอียด →</span>}
                    </div>
                  </div>
                </button>
              </li>
            )
          })}
        </ul>
      </div>
    </>
  )
}
