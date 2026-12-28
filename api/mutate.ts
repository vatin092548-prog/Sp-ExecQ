import type { VercelRequest, VercelResponse } from '@vercel/node'
import type { Appointment, Category, Department, Email, Routine, User, WorkHours } from '../src/data.js'
import { ensureDb, upsertAppointment } from './_db.js'

type MutateBody =
  | { type: 'UPSERT_APPOINTMENT'; appointment: Appointment; emails?: Email[] }
  | { type: 'DELETE_APPOINTMENT'; id: string }
  | { type: 'ADD_EMAILS'; emails: Email[] }
  | { type: 'SYNC_EMAILS'; emails: Email[] }
  | { type: 'SYNC_USERS'; users: User[] }
  | { type: 'SYNC_DEPARTMENTS'; departments: Department[] }
  | { type: 'SYNC_CATEGORIES'; categories: Category[] }
  | { type: 'SYNC_ROUTINES'; routines: Routine[] }
  | { type: 'SYNC_WORK_HOURS'; workHours: Record<string, WorkHours> }

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }
  try {
    const sql = await ensureDb()
    const body = req.body as MutateBody

    switch (body.type) {
      case 'UPSERT_APPOINTMENT': {
        await upsertAppointment(body.appointment)
        if (body.emails?.length) {
          for (const e of body.emails) {
            await sql`
              INSERT INTO emails (id, recipient_id, subject, body, at, read)
              VALUES (${e.id}, ${e.to}, ${e.subject}, ${e.body}, ${e.at}, ${e.read})
              ON CONFLICT (id) DO NOTHING`
          }
        }
        break
      }
      case 'DELETE_APPOINTMENT': {
        await sql`DELETE FROM appointments WHERE id = ${body.id}`
        break
      }
      case 'ADD_EMAILS': {
        for (const e of body.emails) {
          await sql`
            INSERT INTO emails (id, recipient_id, subject, body, at, read)
            VALUES (${e.id}, ${e.to}, ${e.subject}, ${e.body}, ${e.at}, ${e.read})
            ON CONFLICT (id) DO NOTHING`
        }
        break
      }
      case 'SYNC_EMAILS': {
        for (const e of body.emails) {
          await sql`UPDATE emails SET read = ${e.read} WHERE id = ${e.id}`
        }
        break
      }
      case 'SYNC_USERS': {
        await sql`DELETE FROM users`
        for (const u of body.users) {
          await sql`
            INSERT INTO users (id, username, password, name, role, dept_id, status, email, title)
            VALUES (${u.id}, ${u.username}, ${u.password}, ${u.name}, ${u.role}, ${u.deptId}, ${u.status}, ${u.email}, ${u.title ?? null})`
        }
        break
      }
      case 'SYNC_DEPARTMENTS': {
        await sql`DELETE FROM departments`
        for (const d of body.departments) {
          await sql`INSERT INTO departments (id, name, color) VALUES (${d.id}, ${d.name}, ${d.color})`
        }
        break
      }
      case 'SYNC_CATEGORIES': {
        await sql`DELETE FROM categories`
        for (const c of body.categories) {
          await sql`INSERT INTO categories (id, name) VALUES (${c.id}, ${c.name})`
        }
        break
      }
      case 'SYNC_ROUTINES': {
        await sql`DELETE FROM routines`
        for (const r of body.routines) {
          await sql`
            INSERT INTO routines (id, exec_id, weekday, start_time, end_time, title)
            VALUES (${r.id}, ${r.execId}, ${r.weekday}, ${r.start}, ${r.end}, ${r.title})`
        }
        break
      }
      case 'SYNC_WORK_HOURS': {
        for (const [execId, wh] of Object.entries(body.workHours)) {
          await sql`
            INSERT INTO work_hours (exec_id, start_time, end_time)
            VALUES (${execId}, ${wh.start}, ${wh.end})
            ON CONFLICT (exec_id) DO UPDATE SET start_time = EXCLUDED.start_time, end_time = EXCLUDED.end_time`
        }
        break
      }
      default:
        return res.status(400).json({ error: 'Unknown mutation type' })
    }

    return res.status(200).json({ ok: true })
  } catch (err) {
    console.error('POST /api/mutate error:', err)
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Database error' })
  }
}
