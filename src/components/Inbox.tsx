import { thaiDateTime } from '../data'
import { useStore } from '../store'
import { Icon } from './ui'

export default function Inbox({ onClose }: { onClose: () => void }) {
  const { emails, setEmails, me } = useStore()
  const mine = emails.filter((e) => e.to === me?.id)
  return (
    <>
      <div className="fixed inset-0 z-40" onClick={onClose} />
      <div className="animate-[popover-in_0.2s_ease-out] origin-top-right absolute top-12 right-0 z-50 w-[360px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-[#0d0d0d] bg-[#fffffe] text-[#0d0d0d] shadow-[4px_4px_0_#0d0d0d]">
        <div className="flex items-center justify-between border-b border-[#0d0d0d]/15 bg-[#eff0f3] px-4 py-3">
          <div>
            <div className="text-sm font-bold text-[#0d0d0d]">กล่อง Email แจ้งเตือน</div>
            <div className="text-xs text-[#2a2a2a]/70">ส่งถึง {me?.email}</div>
          </div>
          <button onClick={() => setEmails(emails.map((e) => (e.to === me?.id ? { ...e, read: true } : e)))} className="text-xs font-semibold text-[#d9376e] hover:underline">
            อ่านทั้งหมด
          </button>
        </div>
        <ul className="max-h-96 divide-y divide-[#0d0d0d]/10 overflow-y-auto">
          {mine.length === 0 && <li className="px-4 py-8 text-center text-sm text-[#2a2a2a]/50">ไม่มี Email</li>}
          {mine.map((e) => (
            <li key={e.id} className={`flex gap-3 px-4 py-3 ${e.read ? '' : 'bg-[#fff2e8]'}`}>
              <Icon name="inbox" className="mt-0.5 size-4 shrink-0 text-[#ff8e3c]" />
              <div className="min-w-0">
                <div className={`text-sm ${e.read ? 'text-[#2a2a2a]' : 'font-bold text-[#0d0d0d]'}`}>{e.subject}</div>
                <div className="text-xs text-[#2a2a2a]/75">{e.body}</div>
                <div className="mt-0.5 text-[11px] text-[#2a2a2a]/50">{thaiDateTime(e.at)}</div>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </>
  )
}
