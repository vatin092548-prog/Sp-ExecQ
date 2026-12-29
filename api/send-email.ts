import type { VercelRequest, VercelResponse } from '@vercel/node'
import nodemailer from 'nodemailer'

interface EmailPayload {
  to: string
  subject: string
  body: string
  recipientName?: string
  appUrl?: string
  requesterName?: string
  departmentName?: string
  executiveName?: string
  appointmentWhen?: string
  appointmentWhere?: string
}

function escapeHtml(str: string) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function getStatusBadge(subject: string): {
  label: string
  bg: string
  fg: string
  accent: string
  cardBg: string
  cardBorder: string
  circleBg: string
  symbol: string
} {
  if (subject.includes('ปฏิเสธ') || subject.includes('ไม่อนุมัติ') || subject.includes('ยกเลิก') || subject.includes('ไม่ยอมรับ')) {
    return {
      label: 'แจ้งยกเลิก / ไม่อนุมัติ',
      bg: '#ffe4e6',
      fg: '#9f1239',
      accent: '#e11d48',
      cardBg: '#fff1f2',
      cardBorder: '#fecdd3',
      circleBg: '#ffe4e6',
      symbol: '✕',
    }
  }
  if (subject.includes('อนุมัติ') || subject.includes('ยืนยัน')) {
    return {
      label: 'อนุมัติ / ยืนยันแล้ว',
      bg: '#dcfce7',
      fg: '#166534',
      accent: '#16a34a',
      cardBg: '#f6fef9',
      cardBorder: '#bbf7d0',
      circleBg: '#dcfce7',
      symbol: '✓',
    }
  }
  if (subject.includes('เลื่อน') || subject.includes('เสนอ')) {
    return {
      label: 'ขอเลื่อนนัด / เสนอเวลาใหม่',
      bg: '#fef3c7',
      fg: '#92400e',
      accent: '#d97706',
      cardBg: '#fffbeb',
      cardBorder: '#fde68a',
      circleBg: '#fef3c7',
      symbol: '↻',
    }
  }
  if (subject.includes('คำขอใหม่')) {
    return {
      label: 'คำขอเข้าพบใหม่',
      bg: '#dbeafe',
      fg: '#1e40af',
      accent: '#2563eb',
      cardBg: '#f8fafc',
      cardBorder: '#bfdbfe',
      circleBg: '#dbeafe',
      symbol: '●',
    }
  }
  return {
    label: 'การแจ้งเตือนระบบ',
    bg: '#f1f5f9',
    fg: '#334155',
    accent: '#0d3a7d',
    cardBg: '#f8fafc',
    cardBorder: '#cbd5e1',
    circleBg: '#e2e8f0',
    symbol: 'ℹ',
  }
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

function resolvePublicBaseUrl(appUrl: string) {
  const cleaned = appUrl.replace(/\/+$/, '')
  if (!cleaned || cleaned.startsWith('http://localhost') || cleaned.startsWith('http://127.0.0.1')) {
    return 'https://sp-execq.vercel.app'
  }
  return cleaned
}

function renderHtml(payload: EmailPayload, appUrl = 'https://sp-execq.vercel.app') {
  const { subject, body, recipientName, requesterName, departmentName, executiveName, appointmentWhen, appointmentWhere } = payload
  const safeSubject = escapeHtml(subject)
  const safeBody = escapeHtml(body).replace(/\n/g, '<br />')
  const safeUrl = escapeHtml(appUrl)
  const publicBase = resolvePublicBaseUrl(appUrl)
  const southLogoUrl = escapeHtml(`${publicBase}/logo_south.png`)
  const psuLogoUrl = escapeHtml(`${publicBase}/psu1.png`)
  const badge = getStatusBadge(subject)
  const sentAt = formatThaiTimestamp()

  const metaRows: string[] = []
  if (requesterName || departmentName) {
    const reqText = requesterName ? escapeHtml(requesterName) : ''
    const deptBadge = departmentName
      ? `<span style="display:inline-block;background:#e0ecff;color:#0b3b82;font-size:12px;font-weight:700;padding:2px 10px;border-radius:999px;vertical-align:middle;${reqText ? 'margin-left:6px;' : ''}">${escapeHtml(departmentName)}</span>`
      : ''
    metaRows.push(`
      <tr>
        <td style="padding:4px 0;font-size:13px;color:#475569;vertical-align:middle;width:100px;font-weight:600;">ผู้ขอเข้าพบ:</td>
        <td style="padding:4px 0;font-size:13px;color:#0f172a;font-weight:600;vertical-align:middle;">
          ${reqText}${deptBadge}
        </td>
      </tr>
    `)
  }
  if (executiveName) {
    metaRows.push(`
      <tr>
        <td style="padding:3px 0;font-size:13px;color:#475569;vertical-align:top;width:110px;font-weight:600;">ผู้บริหาร:</td>
        <td style="padding:3px 0;font-size:13px;color:#0f172a;font-weight:500;">${escapeHtml(executiveName)}</td>
      </tr>
    `)
  }
  if (appointmentWhen) {
    metaRows.push(`
      <tr>
        <td style="padding:3px 0;font-size:13px;color:#475569;vertical-align:top;width:110px;font-weight:600;">วันและเวลา:</td>
        <td style="padding:3px 0;font-size:13px;color:#0f172a;font-weight:500;">${escapeHtml(appointmentWhen)}</td>
      </tr>
    `)
  }
  if (appointmentWhere) {
    metaRows.push(`
      <tr>
        <td style="padding:3px 0;font-size:13px;color:#475569;vertical-align:top;width:110px;font-weight:600;">สถานที่:</td>
        <td style="padding:3px 0;font-size:13px;color:#0f172a;font-weight:500;">${escapeHtml(appointmentWhere)}</td>
      </tr>
    `)
  }

  const metaBlock =
    metaRows.length > 0
      ? `<table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="margin-top:10px;padding-top:10px;border-top:1px dashed ${badge.cardBorder};">${metaRows.join('')}</table>`
      : ''

  return `
    <div style="background:#edf2f7;padding:32px 14px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Noto Sans Thai',sans-serif;color:#0f172a;">
      <div style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #d8e1ec;border-radius:16px;overflow:hidden;box-shadow:0 12px 32px rgba(10,33,78,0.09);">
        <!-- Institutional Navy Header -->
        <div style="background:linear-gradient(135deg,#06214e 0%,#0b3574 60%,#1354a8 100%);padding:22px 26px;border-bottom:4px solid #f59e0b;">
          <table role="presentation" cellpadding="0" cellspacing="0" width="100%">
            <tr>
              <td style="vertical-align:middle;">
                <div style="font-size:12px;font-weight:700;letter-spacing:0.03em;color:#fcd34d;">
                  อุทยานวิทยาศาสตร์ มหาวิทยาลัยสงขลานครินทร์
                </div>
                <div style="font-size:18px;font-weight:700;color:#ffffff;margin-top:4px;letter-spacing:-0.01em;line-height:1.35;">
                  ระบบตารางนัดหมายผู้บริหาร (SP-ExecQ)
                </div>
              </td>
              <td style="vertical-align:middle;text-align:right;padding-left:14px;">
                <img src="${southLogoUrl}" alt="อุทยานวิทยาศาสตร์ มหาวิทยาลัยสงขลานครินทร์" height="38" style="display:inline-block;height:38px;width:auto;max-width:150px;object-fit:contain;" />
              </td>
            </tr>
          </table>
        </div>

        <!-- Body -->
        <div style="padding:26px 28px 24px 28px;">
          <!-- Status Pill & Timestamp -->
          <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="margin-bottom:16px;">
            <tr>
              <td style="vertical-align:middle;">
                <span style="display:inline-block;background:${badge.bg};color:${badge.fg};font-size:12px;font-weight:700;padding:5px 14px;border-radius:999px;">
                  <span style="display:inline-block;width:16px;height:16px;line-height:16px;text-align:center;border-radius:999px;background:${badge.accent};color:#ffffff;font-size:10px;margin-right:6px;vertical-align:middle;">${badge.symbol}</span><span style="vertical-align:middle;">${badge.label}</span>
                </span>
              </td>
              <td style="vertical-align:middle;text-align:right;font-size:12px;color:#64748b;">
                🕒 ${sentAt} น.
              </td>
            </tr>
          </table>

          <h1 style="margin:0 0 12px 0;font-size:21px;line-height:1.4;font-weight:700;color:#0f172a;">
            ${safeSubject}
          </h1>

          <p style="margin:0 0 18px 0;font-size:14px;font-weight:600;color:#1e293b;">
            ${formatGreeting(recipientName)}
          </p>

          <!-- Details Card -->
          <div style="background:${badge.cardBg};border:1px solid ${badge.cardBorder};border-top:3px solid ${badge.accent};border-radius:12px;padding:16px 18px;margin-bottom:24px;">
            <table role="presentation" cellpadding="0" cellspacing="0" width="100%">
              <tr>
                <td style="vertical-align:top;">
                  <div style="font-size:12px;font-weight:700;color:${badge.fg};letter-spacing:0.02em;margin-bottom:8px;">
                    📅 รายละเอียดการแจ้งเตือน
                  </div>
                  <div style="border-left:3px solid ${badge.cardBorder};padding-left:12px;font-size:15px;line-height:1.65;color:#0f172a;font-weight:500;">
                    ${safeBody}
                  </div>
                </td>
                <td style="vertical-align:middle;text-align:right;padding-left:14px;width:54px;">
                  <div style="display:inline-block;width:44px;height:44px;line-height:44px;text-align:center;border-radius:999px;background:${badge.circleBg};color:${badge.accent};font-size:20px;font-weight:700;">
                    ${badge.symbol}
                  </div>
                </td>
              </tr>
            </table>
            ${metaBlock}
          </div>

          <!-- Pill CTA Button -->
          <div style="text-align:center;margin:24px 0 14px 0;">
            <a href="${safeUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;background:linear-gradient(180deg,#0f3b7d 0%,#06214e 100%);color:#ffffff;text-decoration:none;font-size:14px;font-weight:700;padding:13px 32px;border-radius:999px;box-shadow:0 6px 16px rgba(6,33,78,0.28);border:1px solid #0a2d66;">
              📅 เข้าสู่ระบบเพื่อดูรายละเอียด / ดำเนินการ →
            </a>
          </div>

          <p style="margin:0;text-align:center;font-size:12px;color:#64748b;line-height:1.6;">
            หรือเปิดลิงก์โดยตรง: <a href="${safeUrl}" target="_blank" rel="noopener noreferrer" style="color:#0b3574;font-weight:600;text-decoration:underline;">${safeUrl}</a>
          </p>
        </div>

        <!-- Institutional Footer with PSU Logo -->
        <div style="background:#f8fafc;padding:18px 26px;border-top:1px solid #e2e8f0;">
          <table role="presentation" cellpadding="0" cellspacing="0" width="100%">
            <tr>
              <td style="vertical-align:middle;width:140px;padding-right:16px;">
                <img src="${psuLogoUrl}" alt="Prince of Songkla University" height="46" style="display:block;height:46px;width:auto;max-width:140px;object-fit:contain;" />
              </td>
              <td style="vertical-align:middle;border-left:1px solid #cbd5e1;padding-left:16px;font-size:11px;line-height:1.6;color:#64748b;">
                อีเมลฉบับนี้เป็นการแจ้งเตือนอัตโนมัติจาก <strong style="color:#334155;">ระบบ SP-ExecQ</strong> มหาวิทยาลัยสงขลานครินทร์<br />
                กรุณาอย่าตอบกลับอีเมลฉบับนี้ ติดต่อสอบถามได้ที่ <a href="mailto:support@sp-psu.ac.th" style="color:#0b3574;text-decoration:underline;font-weight:600;">support@sp-psu.ac.th</a>
              </td>
            </tr>
          </table>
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
      const extraLines = [
        m.requesterName || m.departmentName
          ? `ผู้ขอเข้าพบ: ${[m.requesterName, m.departmentName ? `(${m.departmentName})` : ''].filter(Boolean).join(' ')}`
          : '',
        m.executiveName ? `ผู้บริหาร: ${m.executiveName}` : '',
        m.appointmentWhen ? `วันและเวลา: ${m.appointmentWhen}` : '',
        m.appointmentWhere ? `สถานที่: ${m.appointmentWhere}` : '',
      ]
        .filter(Boolean)
        .join('\n')

      return transporter.sendMail({
        from: `"${fromName}" <${user}>`,
        to: m.to.trim(),
        subject: `[SP-ExecQ] ${m.subject}`,
        text: `${m.recipientName ? `เรียน ${m.recipientName}\n\n` : ''}${m.body}${extraLines ? `\n\n${extraLines}` : ''}\n\nเข้าสู่ระบบเพื่อดูรายละเอียด: ${link}\n\n--\nระบบบริหารจัดการตารางนัดหมายผู้บริหาร (SP-ExecQ)\nอุทยานวิทยาศาสตร์ มหาวิทยาลัยสงขลานครินทร์`,
        html: renderHtml(m, link),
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
