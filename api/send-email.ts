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

function getStatusBadge(subject: string): { label: string; bg: string; fg: string } {
  if (subject.includes('อนุมัติแล้ว') || subject.includes('ยืนยัน')) {
    return { label: 'อนุมัติ / ยืนยันแล้ว', bg: '#dcfce7', fg: '#166534' }
  }
  if (subject.includes('ปฏิเสธ') || subject.includes('ยกเลิก')) {
    return { label: 'แจ้งยกเลิก / ไม่อนุมัติ', bg: '#ffe4e6', fg: '#9f1239' }
  }
  if (subject.includes('เลื่อน') || subject.includes('เสนอ')) {
    return { label: 'ขอเลื่อนนัด / เสนอเวลาใหม่', bg: '#fef3c7', fg: '#92400e' }
  }
  if (subject.includes('คำขอใหม่')) {
    return { label: 'คำขอเข้าพบใหม่', bg: '#dbeafe', fg: '#1e40af' }
  }
  return { label: 'การแจ้งเตือนระบบ', bg: '#f1f5f9', fg: '#334155' }
}

function formatGreeting(name?: string) {
  if (!name) return 'เรียน ผู้ใช้งานระบบ,'
  const hasTitle = /^(ดร\.|ผศ\.|รศ\.|ศ\.|คุณ|นาย|นาง|นางสาว)/.test(name.trim())
  return `เรียน ${hasTitle ? '' : 'คุณ'}${escapeHtml(name.trim())},`
}

function renderHtml(subject: string, body: string, recipientName?: string, appUrl = 'https://sp-execq.vercel.app/') {
  const safeSubject = escapeHtml(subject)
  const safeBody = escapeHtml(body).replace(/\n/g, '<br />')
  const safeUrl = escapeHtml(appUrl)
  const badge = getStatusBadge(subject)

  return `
    <div style="background:#f1f5f9;padding:28px 12px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Noto Sans Thai',sans-serif;color:#0f172a;">
      <div style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #cbd5e1;border-radius:12px;overflow:hidden;box-shadow:0 4px 14px rgba(15,23,42,0.06);">
        <!-- Official Institutional Header -->
        <div style="background:#0f294a;padding:20px 28px;border-bottom:4px solid #f59e0b;">
          <div style="font-size:11px;font-weight:700;letter-spacing:0.08em;color:#fcd34d;text-transform:uppercase;">
            อุทยานวิทยาศาสตร์ มหาวิทยาลัยสงขลานครินทร์
          </div>
          <div style="font-size:17px;font-weight:700;color:#ffffff;margin-top:4px;">
            ระบบบริหารจัดการตารางนัดหมายผู้บริหาร (SP-ExecQ)
          </div>
        </div>

        <!-- Body -->
        <div style="padding:28px;">
          <div style="margin-bottom:14px;">
            <span style="display:inline-block;background:${badge.bg};color:${badge.fg};font-size:11px;font-weight:700;padding:4px 10px;border-radius:999px;">
              ${badge.label}
            </span>
          </div>

          <h1 style="margin:0 0 18px 0;font-size:20px;line-height:1.4;font-weight:700;color:#0f172a;">
            ${safeSubject}
          </h1>

          <p style="margin:0 0 16px 0;font-size:14px;font-weight:600;color:#1e293b;">
            ${formatGreeting(recipientName)}
          </p>

          <!-- Structured Summary Table -->
          <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background:#f8fafc;border:1px solid #e2e8f0;border-left:4px solid #0f294a;border-radius:8px;margin-bottom:24px;">
            <tr>
              <td style="padding:16px 18px;">
                <div style="font-size:11px;font-weight:700;color:#64748b;text-transform:uppercase;letter-spacing:0.05em;margin-bottom:6px;">
                  รายละเอียดการแจ้งเตือน
                </div>
                <div style="font-size:14px;line-height:1.75;color:#1e293b;">
                  ${safeBody}
                </div>
              </td>
            </tr>
          </table>

          <!-- Action Button -->
          <div style="text-align:center;margin:24px 0 20px 0;">
            <a href="${safeUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;background:#0f294a;color:#ffffff;text-decoration:none;font-size:14px;font-weight:700;padding:12px 26px;border-radius:8px;">
              เข้าสู่ระบบเพื่อดูรายละเอียด / ดำเนินการ →
            </a>
          </div>

          <div style="background:#f8fafc;border-radius:8px;padding:12px 14px;font-size:12px;color:#475569;line-height:1.6;">
            หากปุ่มด้านบนใช้งานไม่ได้ กรุณาเปิดลิงก์นี้ในเบราว์เซอร์เพื่อเข้าสู่ระบบ:<br />
            <a href="${safeUrl}" target="_blank" rel="noopener noreferrer" style="color:#0f294a;font-weight:600;word-break:break-all;">${safeUrl}</a>
          </div>
        </div>

        <!-- Official Footer -->
        <div style="background:#f8fafc;padding:16px 28px;border-top:1px solid #e2e8f0;font-size:11px;line-height:1.6;color:#64748b;">
          อีเมลฉบับนี้เป็นการแจ้งเตือนอัตโนมัติจาก <strong>ระบบ SP-ExecQ</strong> อุทยานวิทยาศาสตร์ มหาวิทยาลัยสงขลานครินทร์<br />
          กรุณาอย่าตอบกลับอีเมลฉบับนี้ · หากพบปัญหาการใช้งานติดต่อ support@sp-psu.ac.th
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
