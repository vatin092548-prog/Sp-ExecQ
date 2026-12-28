import type { VercelRequest, VercelResponse } from '@vercel/node'
import { ensureDb, mapAppointment, mapCategory, mapDepartment, mapEmail, mapRoutine, mapUser, mapWorkHours } from './_db.js'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' })
  }
  try {
    const sql = await ensureDb()
    const [users, departments, categories, appointments, emails, routines, workHours] = await Promise.all([
      sql`SELECT * FROM users ORDER BY id`,
      sql`SELECT * FROM departments ORDER BY id`,
      sql`SELECT * FROM categories ORDER BY id`,
      sql`SELECT * FROM appointments ORDER BY created_at`,
      sql`SELECT * FROM emails ORDER BY at DESC`,
      sql`SELECT * FROM routines ORDER BY weekday, start_time`,
      sql`SELECT * FROM work_hours`,
    ])

    return res.status(200).json({
      users: users.map(mapUser),
      departments: departments.map(mapDepartment),
      categories: categories.map(mapCategory),
      appointments: appointments.map(mapAppointment),
      emails: emails.map(mapEmail),
      routines: routines.map(mapRoutine),
      workHours: mapWorkHours(workHours),
    })
  } catch (err) {
    console.error('GET /api/state error:', err)
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Database error' })
  }
}
