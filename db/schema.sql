-- SP-ExecQ PostgreSQL Schema (Neon)
-- Note: The API automatically creates these tables and seeds initial data on first request.

CREATE TABLE IF NOT EXISTS departments (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  color TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL
);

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
);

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
);

CREATE TABLE IF NOT EXISTS emails (
  id TEXT PRIMARY KEY,
  recipient_id TEXT NOT NULL,
  subject TEXT NOT NULL,
  body TEXT NOT NULL,
  at TEXT NOT NULL,
  read BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS routines (
  id TEXT PRIMARY KEY,
  exec_id TEXT NOT NULL,
  weekday INTEGER NOT NULL,
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  title TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS work_hours (
  exec_id TEXT PRIMARY KEY,
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL
);
