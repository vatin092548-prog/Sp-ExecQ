import { neon } from '@neondatabase/serverless'
import {
  seedAppointments,
  seedCategories,
  seedDepartments,
  seedEmails,
  seedRoutines,
  seedUsers,
  type Appointment,
  type Category,
  type Department,
  type Email,
  type Routine,
  type User,
  type WorkHours,
} from '../src/data.js'

export function getSql() {
  const url = process.env.DATABASE_URL
  if (!url) throw new Error('DATABASE_URL is not configured')
  return neon(url)
}

let initialized = false

export async function ensureDb() {
  const sql = getSql()
  if (!initialized) {
    await sql`
      CREATE TABLE IF NOT EXISTS departments (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        color TEXT NOT NULL
      )`
    await sql`
      CREATE TABLE IF NOT EXISTS categories (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL
      )`
    await sql`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        username TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        name TEXT NOT NULL,
        role TEXT NOT NULL,
        dept_id TEXT NOT NULL,
        status TEXT NOT NULL,
        email TEXT NOT NULL,
        title TEXT
      )`
    await sql`
      CREATE TABLE IF NOT EXISTS appointments (
        id TEXT PRIMARY KEY,
        exec_id TEXT NOT NULL,
        date TEXT NOT NULL,
        start_time TEXT NOT NULL,
        end_time TEXT NOT NULL,
        title TEXT NOT NULL,
        detail TEXT NOT NULL DEFAULT '',
        category_id TEXT NOT NULL,
        category_detail TEXT,
        urgency TEXT NOT NULL DEFAULT 'NORMAL',
        location_type TEXT NOT NULL DEFAULT 'OFFICE',
        location_detail TEXT,
        attendee_count INTEGER NOT NULL DEFAULT 1,
        files JSONB NOT NULL DEFAULT '[]'::jsonb,
        external JSONB,
        requester_id TEXT NOT NULL,
        dept_id TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'PENDING',
        kind TEXT NOT NULL DEFAULT 'REQUEST',
        confidential BOOLEAN NOT NULL DEFAULT FALSE,
        proposal JSONB,
        exec_reschedule JSONB,
        reason TEXT,
        notes JSONB NOT NULL DEFAULT '[]'::jsonb,
        history JSONB NOT NULL DEFAULT '[]'::jsonb,
        created_at TEXT NOT NULL
      )`
    await sql`
      CREATE TABLE IF NOT EXISTS emails (
        id TEXT PRIMARY KEY,
        recipient_id TEXT NOT NULL,
        subject TEXT NOT NULL,
        body TEXT NOT NULL,
        at TEXT NOT NULL,
        read BOOLEAN NOT NULL DEFAULT FALSE
      )`
    await sql`
      CREATE TABLE IF NOT EXISTS routines (
        id TEXT PRIMARY KEY,
        exec_id TEXT NOT NULL,
        weekday INTEGER NOT NULL,
        start_time TEXT NOT NULL,
        end_time TEXT NOT NULL,
        title TEXT NOT NULL
      )`
    await sql`
      CREATE TABLE IF NOT EXISTS work_hours (
        exec_id TEXT PRIMARY KEY,
        start_time TEXT NOT NULL,
        end_time TEXT NOT NULL
      )`
    initialized = true
  }

  const [{ count }] = (await sql`SELECT COUNT(*)::int AS count FROM users`) as [{ count: number }]
  if (count === 0) {
    for (const d of seedDepartments) {
      await sql`INSERT INTO departments (id, name, color) VALUES (${d.id}, ${d.name}, ${d.color}) ON CONFLICT (id) DO NOTHING`
    }
    for (const c of seedCategories) {
      await sql`INSERT INTO categories (id, name) VALUES (${c.id}, ${c.name}) ON CONFLICT (id) DO NOTHING`
    }
    for (const u of seedUsers) {
      await sql`
        INSERT INTO users (id, username, password, name, role, dept_id, status, email, title)
        VALUES (${u.id}, ${u.username}, ${u.password}, ${u.name}, ${u.role}, ${u.deptId}, ${u.status}, ${u.email}, ${u.title ?? null})
        ON CONFLICT (id) DO NOTHING`
    }
    for (const r of seedRoutines) {
      await sql`
        INSERT INTO routines (id, exec_id, weekday, start_time, end_time, title)
        VALUES (${r.id}, ${r.execId}, ${r.weekday}, ${r.start}, ${r.end}, ${r.title})
        ON CONFLICT (id) DO NOTHING`
    }
    await sql`INSERT INTO work_hours (exec_id, start_time, end_time) VALUES ('u4', '08:30', '16:30') ON CONFLICT (exec_id) DO NOTHING`
    await sql`INSERT INTO work_hours (exec_id, start_time, end_time) VALUES ('u5', '08:30', '16:30') ON CONFLICT (exec_id) DO NOTHING`
    for (const a of seedAppointments()) {
      await upsertAppointment(a)
    }
    for (const e of seedEmails()) {
      await sql`
        INSERT INTO emails (id, recipient_id, subject, body, at, read)
        VALUES (${e.id}, ${e.to}, ${e.subject}, ${e.body}, ${e.at}, ${e.read})
        ON CONFLICT (id) DO NOTHING`
    }
  }
  return sql
}

export async function upsertAppointment(a: Appointment) {
  const sql = getSql()
  await sql`
    INSERT INTO appointments (
      id, exec_id, date, start_time, end_time, title, detail, category_id, category_detail,
      urgency, location_type, location_detail, attendee_count, files, external,
      requester_id, dept_id, status, kind, confidential, proposal, exec_reschedule, reason,
      notes, history, created_at
    ) VALUES (
      ${a.id}, ${a.execId}, ${a.date}, ${a.start}, ${a.end}, ${a.title}, ${a.detail}, ${a.categoryId}, ${a.categoryDetail ?? null},
      ${a.urgency}, ${a.locationType}, ${a.locationDetail ?? null}, ${a.attendeeCount ?? 1},
      ${JSON.stringify(a.files)}::jsonb, ${a.external ? JSON.stringify(a.external) : null}::jsonb,
      ${a.requesterId}, ${a.deptId}, ${a.status}, ${a.kind}, ${a.confidential},
      ${a.proposal ? JSON.stringify(a.proposal) : null}::jsonb,
      ${a.execReschedule ? JSON.stringify(a.execReschedule) : null}::jsonb,
      ${a.reason ?? null},
      ${JSON.stringify(a.notes)}::jsonb,
      ${JSON.stringify(a.history)}::jsonb,
      ${a.createdAt}
    )
    ON CONFLICT (id) DO UPDATE SET
      exec_id = EXCLUDED.exec_id,
      date = EXCLUDED.date,
      start_time = EXCLUDED.start_time,
      end_time = EXCLUDED.end_time,
      title = EXCLUDED.title,
      detail = EXCLUDED.detail,
      category_id = EXCLUDED.category_id,
      category_detail = EXCLUDED.category_detail,
      urgency = EXCLUDED.urgency,
      location_type = EXCLUDED.location_type,
      location_detail = EXCLUDED.location_detail,
      attendee_count = EXCLUDED.attendee_count,
      files = EXCLUDED.files,
      external = EXCLUDED.external,
      requester_id = EXCLUDED.requester_id,
      dept_id = EXCLUDED.dept_id,
      status = EXCLUDED.status,
      kind = EXCLUDED.kind,
      confidential = EXCLUDED.confidential,
      proposal = EXCLUDED.proposal,
      exec_reschedule = EXCLUDED.exec_reschedule,
      reason = EXCLUDED.reason,
      notes = EXCLUDED.notes,
      history = EXCLUDED.history`
}

export function mapUser(r: Record<string, unknown>): User {
  return {
    id: String(r.id),
    username: String(r.username),
    password: String(r.password),
    name: String(r.name),
    role: r.role as User['role'],
    deptId: String(r.dept_id),
    status: r.status as User['status'],
    email: String(r.email),
    title: r.title ? String(r.title) : undefined,
  }
}

export function mapDepartment(r: Record<string, unknown>): Department {
  return { id: String(r.id), name: String(r.name), color: String(r.color) }
}

export function mapCategory(r: Record<string, unknown>): Category {
  return { id: String(r.id), name: String(r.name) }
}

export function mapRoutine(r: Record<string, unknown>): Routine {
  return {
    id: String(r.id),
    execId: String(r.exec_id),
    weekday: Number(r.weekday),
    start: String(r.start_time),
    end: String(r.end_time),
    title: String(r.title),
  }
}

export function mapEmail(r: Record<string, unknown>): Email {
  return {
    id: String(r.id),
    to: String(r.recipient_id),
    subject: String(r.subject),
    body: String(r.body),
    at: String(r.at),
    read: Boolean(r.read),
  }
}

export function mapWorkHours(rows: Record<string, unknown>[]): Record<string, WorkHours> {
  const out: Record<string, WorkHours> = {}
  for (const r of rows) {
    out[String(r.exec_id)] = { start: String(r.start_time), end: String(r.end_time) }
  }
  return out
}

export function mapAppointment(r: Record<string, unknown>): Appointment {
  return {
    id: String(r.id),
    execId: String(r.exec_id),
    date: String(r.date),
    start: String(r.start_time),
    end: String(r.end_time),
    title: String(r.title),
    detail: String(r.detail ?? ''),
    categoryId: String(r.category_id),
    categoryDetail: r.category_detail ? String(r.category_detail) : undefined,
    urgency: r.urgency as Appointment['urgency'],
    locationType: r.location_type as Appointment['locationType'],
    locationDetail: r.location_detail ? String(r.location_detail) : undefined,
    attendeeCount: Number(r.attendee_count ?? 1),
    files: (r.files as string[]) ?? [],
    external: (r.external as Appointment['external']) ?? undefined,
    requesterId: String(r.requester_id),
    deptId: String(r.dept_id),
    status: r.status as Appointment['status'],
    kind: r.kind as Appointment['kind'],
    confidential: Boolean(r.confidential),
    proposal: (r.proposal as Appointment['proposal']) ?? undefined,
    execReschedule: (r.exec_reschedule as Appointment['execReschedule']) ?? undefined,
    reason: r.reason ? String(r.reason) : undefined,
    notes: (r.notes as Appointment['notes']) ?? [],
    history: (r.history as Appointment['history']) ?? [],
    createdAt: String(r.created_at),
  }
}
