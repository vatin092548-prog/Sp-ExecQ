import type { VercelRequest, VercelResponse } from '@vercel/node'
import nodemailer from 'nodemailer'

interface EmailPayload {
  to: string
  subject: string
  body: string
  recipientName?: string
  appUrl?: string
}

function escapeHtml(str: string) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function getStatusBadge(subject: string): { label: string; bg: string; fg: string; accent: string } {
  if (subject.includes('ปฏิเสธ') || subject.includes('ไม่อนุมัติ') || subject.includes('ยกเลิก')) {
    return { label: 'แจ้งยกเลิก / ไม่อนุมัติ', bg: '#ffe4e6', fg: '#9f1239', accent: '#e11d48' }
  }
  if (subject.includes('อนุมัติ') || subject.includes('ยืนยัน')) {
    return { label: 'อนุมัติ / ยืนยันแล้ว', bg: '#dcfce7', fg: '#166534', accent: '#16a34a' }
  }
  if (subject.includes('เลื่อน') || subject.includes('เสนอ')) {
    return { label: 'ขอเลื่อนนัด / เสนอเวลาใหม่', bg: '#fef3c7', fg: '#92400e', accent: '#d97706' }
  }
  if (subject.includes('คำขอใหม่')) {
    return { label: 'คำขอเข้าพบใหม่', bg: '#dbeafe', fg: '#1e40af', accent: '#2563eb' }
  }
  return { label: 'การแจ้งเตือนระบบ', bg: '#f1f5f9', fg: '#334155', accent: '#0f294a' }
}

function formatGreeting(name?: string) {
  if (!name) return 'เรียน ผู้ใช้งานระบบ,'
  const hasTitle = /^(ดร\.|ผศ\.|รศ\.|ศ\.|คุณ|นาย|นาง|นางสาว)/.test(name.trim())
  return `เรียน ${hasTitle ? '' : 'คุณ'}${escapeHtml(name.trim())},`
}

function formatThaiTimestamp() {
  return new Date().toLocaleString('th-TH', {
    timeZone: 'Asia/Bangkok',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function renderHtml(subject: string, body: string, recipientName?: string, appUrl = 'https://sp-execq.vercel.app/') {
  const safeSubject = escapeHtml(subject)
  const safeBody = escapeHtml(body).replace(/\n/g, '<br />')
  const safeUrl = escapeHtml(appUrl)
  const badge = getStatusBadge(subject)
  const sentAt = formatThaiTimestamp()

  return `
    <div style="background:#eef2f6;padding:32px 14px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Noto Sans Thai',sans-serif;color:#0f172a;">
      <div style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #dbe2ea;border-radius:14px;overflow:hidden;box-shadow:0 8px 24px rgba(15,23,42,0.06);">
        <!-- Official Institutional Header -->
        <div style="background:linear-gradient(135deg,#0f294a 0%,#163b6b 100%);padding:22px 28px;border-bottom:4px solid #f59e0b;">
          <table role="presentation" cellpadding="0" cellspacing="0" width="100%">
            <tr>
              <td style="vertical-align:middle;">
                <div style="font-size:11px;font-weight:700;letter-spacing:0.06em;color:#fcd34d;">
                  อุทยานวิทยาศาสตร์ มหาวิทยาลัยสงขลานครินทร์
                </div>
                <div style="font-size:17px;font-weight:700;color:#ffffff;margin-top:4px;letter-spacing:-0.01em;">
                  ระบบบริหารจัดการตารางนัดหมายผู้บริหาร (SP-ExecQ)
                </div>
              </td>
              <td style="vertical-align:middle;text-align:right;">
                <span style="display:inline-block;background:rgba(255,255,255,0.12);border:1px solid rgba(255,255,255,0.22);color:#ffffff;font-size:11px;font-weight:800;letter-spacing:0.08em;padding:6px 10px;border-radius:8px;">
                  PSU · RSP
                </span>
              </td>
            </tr>
          </table>
        </div>

        <!-- Body -->
        <div style="padding:28px 28px 24px 28px;">
          <!-- Status Badge & Timestamp Row -->
          <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="margin-bottom:14px;">
            <tr>
              <td style="vertical-align:middle;">
                <span style="display:inline-block;background:${badge.bg};color:${badge.fg};font-size:11px;font-weight:700;padding:5px 12px;border-radius:999px;">
                  ● ${badge.label}
                </span>
              </td>
              <td style="vertical-align:middle;text-align:right;font-size:11px;color:#64748b;">
                ${sentAt} น.
              </td>
            </tr>
          </table>

          <h1 style="margin:0 0 18px 0;font-size:21px;line-height:1.4;font-weight:700;color:#0f172a;">
            ${safeSubject}
          </h1>

          <p style="margin:0 0 16px 0;font-size:14px;font-weight:600;color:#1e293b;">
            ${formatGreeting(recipientName)}
          </p>

          <!-- Clean Summary Card -->
          <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;margin-bottom:26px;">
            <div style="height:3px;background:${badge.accent};"></div>
            <div style="padding:16px 20px;">
              <div style="font-size:11px;font-weight:700;color:#64748b;letter-spacing:0.05em;margin-bottom:6px;">
                รายละเอียดการแจ้งเตือน
              </div>
              <div style="font-size:15px;line-height:1.75;color:#0f172a;font-weight:500;">
                ${safeBody}
              </div>
            </div>
          </div>

          <!-- Primary CTA Button -->
          <div style="text-align:center;margin:24px 0 14px 0;">
            <a href="${safeUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;background:#0f294a;color:#ffffff;text-decoration:none;font-size:14px;font-weight:700;padding:13px 32px;border-radius:10px;box-shadow:0 4px 12px rgba(15,41,74,0.2);">
              เข้าสู่ระบบเพื่อดูรายละเอียด / ดำเนินการ →
            </a>
          </div>

          <p style="margin:0;text-align:center;font-size:12px;color:#64748b;line-height:1.6;">
            หรือเปิดลิงก์โดยตรง: <a href="${safeUrl}" target="_blank" rel="noopener noreferrer" style="color:#0f294a;font-weight:600;text-decoration:underline;">${safeUrl}</a>
          </p>
        </div>

        <!-- Official Footer -->
        <div style="background:#f8fafc;padding:16px 28px;border-top:1px solid #e2e8f0;font-size:11px;line-height:1.65;color:#64748b;text-align:center;">
          อีเมลฉบับนี้เป็นการแจ้งเตือนอัตโนมัติจาก <strong>ระบบ SP-ExecQ</strong> · อุทยานวิทยาศาสตร์ มหาวิทยาลัยสงขลานครินทร์<br />
          กรุณาอย่าตอบกลับอีเมลฉบับนี้ · ติดต่อผู้ดูแลระบบ: <a href="mailto:support@sp-psu.ac.th" style="color:#0f294a;text-decoration:none;font-weight:600;">support@sp-psu.ac.th</a>
        </div>
      </div>
    </div>
  `
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const user = process.env.SMTP_USER?.trim()
  const pass = process.env.SMTP_PASS?.replace(/\s+/g, '')
  const host = process.env.SMTP_HOST || 'smtp.gmail.com'
  const port = Number(process.env.SMTP_PORT || '465')

  if (req.method === 'GET') {
    const masked = user ? `${user.slice(0, 3)}***@${user.split('@')[1] || ''}` : null
    return res.status(200).json({
      configured: Boolean(user && pass),
      host,
      port,
      user: masked,
    })
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  if (!user || !pass) {
    console.warn('[send-email] Skipped: SMTP_USER or SMTP_PASS is missing')
    return res.status(200).json({ ok: true, skipped: true, reason: 'SMTP_USER or SMTP_PASS is not configured' })
  }

  const messages = (req.body?.messages as EmailPayload[] | undefined) || []
  const valid = messages.filter((m) => m && typeof m.to === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m.to.trim()))
  if (!valid.length) {
    return res.status(200).json({ ok: true, sent: 0, failed: 0 })
  }

  const fromName = process.env.SMTP_FROM_NAME || 'SP-ExecQ อุทยานวิทยาศาสตร์ ม.อ.'

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  })

  const results = await Promise.allSettled(
    valid.map((m) => {
      const link = m.appUrl || 'https://sp-execq.vercel.app/'
      return transporter.sendMail({
        from: `"${fromName}" <${user}>`,
        to: m.to.trim(),
        subject: `[SP-ExecQ] ${m.subject}`,
        text: `${m.recipientName ? `เรียน ${m.recipientName}\n\n` : ''}${m.body}\n\nเข้าสู่ระบบเพื่อดูรายละเอียด: ${link}\n\n--\nระบบบริหารจัดการตารางนัดหมายผู้บริหาร (SP-ExecQ)\nอุทยานวิทยาศาสตร์ มหาวิทยาลัยสงขลานครินทร์`,
        html: renderHtml(m.subject, m.body, m.recipientName, link),
      })
    }),
  )

  const errors = results
    .filter((r): r is PromiseRejectedResult => r.status === 'rejected')
    .map((r) => (r.reason instanceof Error ? r.reason.message : String(r.reason)))

  if (errors.length) {
    console.error('[send-email] Failed:', errors)
  }

  const sent = results.length - errors.length
  return res.status(200).json({ ok: errors.length === 0, sent, failed: errors.length, errors })
}
