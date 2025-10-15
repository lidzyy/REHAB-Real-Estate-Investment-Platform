import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const ROOT_OVERRIDE = process.env.REHAB_SERVER_ROOT
export const SERVER_ROOT = ROOT_OVERRIDE ? path.resolve(ROOT_OVERRIDE) : path.join(__dirname, '..')

const DATA_OVERRIDE = process.env.REHAB_DATA_DIR
export const DATA_DIR = DATA_OVERRIDE ? path.resolve(DATA_OVERRIDE) : path.join(SERVER_ROOT, 'data')

const LEGACY_OVERRIDE = process.env.REHAB_LEGACY_DB_DIR
export const LEGACY_DB_DIR = LEGACY_OVERRIDE ? path.resolve(LEGACY_OVERRIDE) : path.join(SERVER_ROOT, 'db')

export const USERS_FILE = path.join(DATA_DIR, 'users.json')
export const LEGACY_USERS_FILE = path.join(LEGACY_DB_DIR, 'users.json')
export const SUPPORT_LOG_FILE = path.join(DATA_DIR, 'support_logs.jsonl')
export const UPGRADE_REQUESTS_FILE = path.join(DATA_DIR, 'upgrade_requests.jsonl')
export const OBRAS_FILE = path.join(DATA_DIR, 'obras.json')
