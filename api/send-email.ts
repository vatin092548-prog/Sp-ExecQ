import type { VercelRequest, VercelResponse } from '@vercel/node'
import nodemailer from 'nodemailer'

interface EmailPayload {
  to: string
  subject: string
  body: string
  recipientName?: string
}

function escapeHtml(str: string) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function renderHtml(subject: string, body: string, recipientName?: string) {
  const safeSubject = escapeHtml(subject)
  const safeBody = escapeHtml(body).replace(/\n/g, '<br />')
  const greeting = recipientName ? `เรียน ${escapeHtml(recipientName)},` : 'เรียน ผู้ใช้งาน,'

  return `
    <div style="background:#f7f7f9;padding:24px 12px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Noto Sans Thai',sans-serif;color:#0d0d0d;">
      <div style="max-width:560px;margin:0 auto;background:#fffffe;border:2px solid #0d0d0d;border-radius:16px;overflow:hidden;">
        <div style="background:#ff8e3c;padding:16px 24px;border-bottom:2px solid #0d0d0d;">
          <div style="font-size:11px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#0d0d0d;">SP-ExecQ · Executive Queue</div>
          <div style="font-size:18px;font-weight:800;color:#0d0d0d;margin-top:2px;">${safeSubject}</div>
        </div>
        <div style="padding:24px;font-size:14px;line-height:1.7;color:#2a2a2a;">
          <p style="margin:0 0 12px 0;font-weight:600;color:#0d0d0d;">${greeting}</p>
          <p style="margin:0 0 20px 0;">${safeBody}</p>
          <div style="padding-top:14px;border-top:1px solid #e5e7eb;font-size:12px;color:#6b7280;">
            ข้อความนี้ส่งอัตโนมัติจากระบบบริหารจัดการคิวผู้บริหาร (SP-ExecQ) อุทยานวิทยาศาสตร์ มหาวิทยาลัยสงขลานครินทร์
          </div>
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

  const fromName = process.env.SMTP_FROM_NAME || 'SP-ExecQ ระบบนัดหมายผู้บริหาร'

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  })

  const results = await Promise.allSettled(
    valid.map((m) =>
      transporter.sendMail({
        from: `"${fromName}" <${user}>`,
        to: m.to.trim(),
        subject: `[SP-ExecQ] ${m.subject}`,
        text: `${m.recipientName ? `เรียน ${m.recipientName}\n\n` : ''}${m.body}\n\n--\nระบบบริหารจัดการคิวผู้บริหาร (SP-ExecQ)`,
        html: renderHtml(m.subject, m.body, m.recipientName),
      }),
    ),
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
