import Database from 'better-sqlite3'
import { app } from 'electron'
import { join } from 'path'
import { existsSync, mkdirSync } from 'fs'
import type { BenchmarkSession, ModelResponse } from '../types'

let _db: Database.Database | null = null

export function getDb(): Database.Database {
  if (_db) return _db

  const userDataPath = app.getPath('userData')
  if (!existsSync(userDataPath)) {
    mkdirSync(userDataPath, { recursive: true })
  }

  const dbPath = join(userDataPath, 'gridbench.db')
  _db = new Database(dbPath)
  _db.pragma('journal_mode = WAL')
  _db.pragma('foreign_keys = ON')

  initSchema(_db)
  return _db
}

function initSchema(db: Database.Database): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS sessions (
      id          TEXT PRIMARY KEY,
      created_at  INTEGER NOT NULL,
      prompt      TEXT NOT NULL,
      system_prompt TEXT,
      models      TEXT NOT NULL,
      status      TEXT NOT NULL DEFAULT 'running'
    );

    CREATE TABLE IF NOT EXISTS responses (
      id            TEXT PRIMARY KEY,
      session_id    TEXT NOT NULL,
      model         TEXT NOT NULL,
      provider      TEXT NOT NULL,
      output        TEXT,
      latency_ms    INTEGER,
      input_tokens  INTEGER,
      output_tokens INTEGER,
      error         TEXT,
      created_at    INTEGER NOT NULL,
      FOREIGN KEY (session_id) REFERENCES sessions(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS settings (
      key   TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_responses_session ON responses(session_id);
    CREATE INDEX IF NOT EXISTS idx_sessions_created  ON sessions(created_at DESC);
  `)
}

// ─── Sessions ────────────────────────────────────────────────────────────────

export function saveSession(session: BenchmarkSession, responses: ModelResponse[]): void {
  const db = getDb()

  const upsertSession = db.prepare(`
    INSERT INTO sessions (id, created_at, prompt, system_prompt, models, status)
    VALUES (@id, @createdAt, @prompt, @systemPrompt, @models, @status)
    ON CONFLICT(id) DO UPDATE SET status = @status
  `)

  const insertResponse = db.prepare(`
    INSERT OR IGNORE INTO responses
      (id, session_id, model, provider, output, latency_ms, input_tokens, output_tokens, error, created_at)
    VALUES
      (@id, @sessionId, @model, @provider, @output, @latencyMs, @inputTokens, @outputTokens, @error, @createdAt)
  `)

  const tx = db.transaction(() => {
    upsertSession.run({
      id: session.id,
      createdAt: session.createdAt,
      prompt: session.prompt,
      systemPrompt: session.systemPrompt ?? null,
      models: JSON.stringify(session.models),
      status: session.status,
    })

    for (const r of responses) {
      insertResponse.run({
        id: r.id,
        sessionId: r.sessionId,
        model: r.model,
        provider: r.provider,
        output: r.output,
        latencyMs: r.latencyMs,
        inputTokens: r.inputTokens,
        outputTokens: r.outputTokens,
        error: r.error,
        createdAt: r.createdAt,
      })
    }
  })

  tx()
}

interface DbSession {
  id: string
  created_at: number
  prompt: string
  system_prompt: string | null
  models: string
  status: string
}

interface DbSessionRow {
  id: string
  created_at: number
  prompt: string
  system_prompt: string | null
  models: string
  status: string
  responseCount: number
}

export function getSessions(search?: string): (BenchmarkSession & { responseCount: number })[] {
  const db = getDb()

  let rows: DbSessionRow[]
  if (search && search.trim()) {
    const like = `%${search.trim()}%`
    rows = db
      .prepare(
        `SELECT s.*, COUNT(r.id) as responseCount
         FROM sessions s
         LEFT JOIN responses r ON r.session_id = s.id
         WHERE s.prompt LIKE ?
         GROUP BY s.id
         ORDER BY s.created_at DESC
         LIMIT 100`
      )
      .all(like) as DbSessionRow[]
  } else {
    rows = db
      .prepare(
        `SELECT s.*, COUNT(r.id) as responseCount
         FROM sessions s
         LEFT JOIN responses r ON r.session_id = s.id
         GROUP BY s.id
         ORDER BY s.created_at DESC
         LIMIT 100`
      )
      .all() as DbSessionRow[]
  }

  return rows.map(mapDbSession)
}

export function getSession(id: string): { session: BenchmarkSession; responses: ModelResponse[] } | null {
  const db = getDb()

  const sessionRow = db
    .prepare('SELECT * FROM sessions WHERE id = ?')
    .get(id) as DbSession | undefined

  if (!sessionRow) return null

  const responseRows = db
    .prepare('SELECT * FROM responses WHERE session_id = ? ORDER BY created_at ASC')
    .all(id) as DbResponseRow[]

  return {
    session: mapDbSession(sessionRow as unknown as DbSessionRow),
    responses: responseRows.map(mapDbResponse),
  }
}

export function deleteSession(id: string): void {
  const db = getDb()
  db.prepare('DELETE FROM sessions WHERE id = ?').run(id)
}

// ─── Settings ────────────────────────────────────────────────────────────────

export function getSetting(key: string): string | null {
  const db = getDb()
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key) as
    | { value: string }
    | undefined
  return row?.value ?? null
}

export function setSetting(key: string, value: string): void {
  const db = getDb()
  db.prepare(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = ?'
  ).run(key, value, value)
}

// ─── Mappers ─────────────────────────────────────────────────────────────────

function mapDbSession(row: DbSessionRow): BenchmarkSession & { responseCount: number } {
  let models: string[] = []
  try {
    const parsed = JSON.parse(row.models)
    if (Array.isArray(parsed)) models = parsed as string[]
  } catch {
    // Corrupt row — return empty models list rather than crashing main process
  }
  return {
    id: row.id,
    createdAt: row.created_at,
    prompt: row.prompt,
    systemPrompt: row.system_prompt ?? '',
    models,
    status: row.status as BenchmarkSession['status'],
    responseCount: row.responseCount,
  }
}

// Raw row shape returned by better-sqlite3 (snake_case columns)
interface DbResponseRow {
  id: string
  session_id: string
  model: string
  provider: string
  output: string | null
  latency_ms: number | null
  input_tokens: number | null
  output_tokens: number | null
  error: string | null
  created_at: number
}

function mapDbResponse(row: DbResponseRow): ModelResponse {
  return {
    id: row.id,
    sessionId: row.session_id,
    model: row.model,
    provider: row.provider as ModelResponse['provider'],
    output: row.output ?? '',
    latencyMs: row.latency_ms ?? 0,
    inputTokens: row.input_tokens ?? 0,
    outputTokens: row.output_tokens ?? 0,
    error: row.error,
    createdAt: row.created_at,
  }
}
