import fs from 'fs/promises'
import path from 'path'
import { fileURLToPath } from 'url'
import { v4 as uuidv4 } from 'uuid'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DATA_DIR = path.join(__dirname, '../../data')
const DB_PATH = path.join(DATA_DIR, 'db.json')

const EMPTY_DB = {
  users: [],
  user_settings: [],
  user_subscriptions: [],
  qr_codes: [],
  qr_scans: [],
  short_links: [],
  qr_redirects: [],
  teams: [],
  team_members: [],
  plans: [],
  billing_events: [],
  support_tickets: [],
  ticket_messages: [],
  refresh_tokens: [],
}

let cache = null
let writeQueue = Promise.resolve()

async function ensureDataDir() {
  await fs.mkdir(DATA_DIR, { recursive: true })
}

export async function initDb() {
  await ensureDataDir()
  try {
    const raw = await fs.readFile(DB_PATH, 'utf-8')
    cache = JSON.parse(raw)
    for (const key of Object.keys(EMPTY_DB)) {
      if (!Array.isArray(cache[key])) cache[key] = []
    }
  } catch (err) {
    if (err.code === 'ENOENT') {
      cache = structuredClone(EMPTY_DB)
      await saveDb()
    } else {
      throw err
    }
  }
  return cache
}

export function getDb() {
  if (!cache) throw new Error('Database not initialized. Call initDb() first.')
  return { data: cache }
}

export async function saveDb() {
  if (!cache) return
  writeQueue = writeQueue.then(async () => {
    await ensureDataDir()
    await fs.writeFile(DB_PATH, JSON.stringify(cache, null, 2), 'utf-8')
  })
  return writeQueue
}

export async function findAll(collection) {
  return [...(cache[collection] || [])]
}

export async function findById(collection, id) {
  return (cache[collection] || []).find(row => row.id === id) || null
}

export async function findOne(collection, predicate) {
  return (cache[collection] || []).find(predicate) || null
}

export async function findWhere(collection, predicate) {
  return (cache[collection] || []).filter(predicate)
}

export async function insertOne(collection, data) {
  const now = new Date().toISOString()
  const row = {
    id: data.id || uuidv4(),
    ...data,
    created_at: data.created_at || now,
    updated_at: data.updated_at || now,
  }
  if (!cache[collection]) cache[collection] = []
  cache[collection].push(row)
  await saveDb()
  return row
}

export async function updateOne(collection, id, updates) {
  const rows = cache[collection] || []
  const idx = rows.findIndex(row => row.id === id)
  if (idx === -1) return null
  rows[idx] = {
    ...rows[idx],
    ...updates,
    updated_at: new Date().toISOString(),
  }
  await saveDb()
  return rows[idx]
}

export async function deleteOne(collection, id) {
  const rows = cache[collection] || []
  const idx = rows.findIndex(row => row.id === id)
  if (idx === -1) return false
  rows.splice(idx, 1)
  await saveDb()
  return true
}

export async function countWhere(collection, predicate) {
  return (cache[collection] || []).filter(predicate).length
}

export { DB_PATH, DATA_DIR }
