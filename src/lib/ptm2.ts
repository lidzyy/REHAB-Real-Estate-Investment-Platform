// src/lib/ptm2.ts
export type Ptm2Record = {
  slug: string
  cidade: string
  buy: number | null   // €/m² comprar
  rent: number | null  // €/m² arrendar
}

export type Ptm2HistoryPoint = {
  date: string          // YYYY-MM-DD
  buy: number | null
  rent: number | null
}

export const DISTRICTS: Record<string, string> = {
  lisboa: 'Lisboa',
  porto: 'Porto',
  faro: 'Faro',
  santarem: 'Santarém',
  evora: 'Évora',
  viseu: 'Viseu',
}

const SLUGS = Object.keys(DISTRICTS)

// ------- Cache local (24h) -------
type CacheMap = Record<string, { buy: number | null; rent: number | null; ts: number }>
const CACHE_KEY = 'rehab_ptm2_cache_v1'
const TTL_MS = 24 * 60 * 60 * 1000

function loadCache(): CacheMap {
  if (typeof window === 'undefined') return {}
  try {
    const raw = window.localStorage.getItem(CACHE_KEY)
    if (!raw) return {}
    const obj = JSON.parse(raw) as CacheMap
    const now = Date.now()
    // expira itens antigos
    Object.keys(obj).forEach(k => {
      if (!obj[k] || now - obj[k].ts > TTL_MS) delete obj[k]
    })
    return obj
  } catch {
    return {}
  }
}
function saveCache(map: CacheMap) {
  if (typeof window === 'undefined') return
  try { window.localStorage.setItem(CACHE_KEY, JSON.stringify(map)) } catch {}
}
function mergeWithCache(rows: Ptm2Record[]): Ptm2Record[] {
  const cache = loadCache()
  const out = rows.map(r => {
    const c = cache[r.slug]
    const buy = r.buy ?? c?.buy ?? null
    const rent = r.rent ?? c?.rent ?? null
    // só guarda se veio algo novo
    if (!c || r.buy != null || r.rent != null) {
      cache[r.slug] = {
        buy, rent, ts: Date.now(),
      }
    }
    return { ...r, buy, rent }
  })
  saveCache(cache)
  return out
}

// ------- Helpers -------
const toNumberPT = (s: string) =>
  Number(s.replace(/\u00A0/g, '').replace(/\./g, '').replace(',', '.').trim())

const labelOf = (s: string) => DISTRICTS[s] ?? s

async function retry<T>(fn: () => Promise<T>, attempts = 2): Promise<T> {
  let lastErr: any
  for (let i = 0; i < attempts; i++) {
    try { return await fn() } catch (e) { lastErr = e }
    await new Promise(r => setTimeout(r, 180 + i * 120))
  }
  throw lastErr
}

/* ------------------- Valores atuais ------------------- */
// 1) Endpoint próprio (opcional): VITE_PTM2_ENDPOINT
async function fetchViaWorker(slugs: string[]): Promise<Ptm2Record[] | null> {
  const endpoint = import.meta.env.VITE_PTM2_ENDPOINT as string | undefined
  if (!endpoint) return null
  try {
    const url = `${endpoint}?distritos=${slugs.join(',')}`
    const r = await fetch(url, { cache: 'no-store' })
    const j = await r.json()
    if (!j?.ok || !Array.isArray(j.data)) return null
    return j.data.map((d: any) => ({
      slug: d.slug,
      cidade: labelOf(d.slug),
      buy: typeof d.buy === 'number' ? d.buy : null,
      rent: typeof d.rent === 'number' ? d.rent : null,
    }))
  } catch {
    return null
  }
}

// 2) Fallback sem backend: Jina Reader (CORS) a ler HTML do PropriedadesPT
async function fetchViaJina(slugs: string[]): Promise<Ptm2Record[]> {
  const bases = [
    'https://r.jina.ai/http://propriedadespt.com/distrito/',
    'https://r.jina.ai/https://propriedadespt.com/distrito/',
  ]
  // dois padrões: com/sem “por m²”
  const regexBuyA  = /pre[cç]o m[eé]dio (?:por )?m[²2]\s*para\s*comprar:\s*([0-9.\s,\u00A0]+)\s*€/i
  const regexRentA = /pre[cç]o m[eé]dio (?:por )?m[²2]\s*para\s*arrendar:\s*([0-9.\s,\u00A0]+)\s*€/i
  const regexBuyB  = /comprar:\s*([0-9.\s,\u00A0]+)\s*€\s*\/\s*m[²2]/i
  const regexRentB = /arrendar:\s*([0-9.\s,\u00A0]+)\s*€\s*\/\s*m[²2]/i

  const tasks = slugs.map(async (slug) => {
    try {
      const txt = await retry(async () => {
        const b = bases[Math.floor(Math.random() * bases.length)]
        const r = await fetch(b + slug, { cache: 'no-store' })
        return await r.text()
      }, 2)

      const buyStr  = txt.match(regexBuyA)?.[1]  ?? txt.match(regexBuyB)?.[1]
      const rentStr = txt.match(regexRentA)?.[1] ?? txt.match(regexRentB)?.[1]
      const buy = buyStr ? toNumberPT(buyStr) : null
      const rent = rentStr ? toNumberPT(rentStr) : null

      return { slug, cidade: labelOf(slug), buy, rent } as Ptm2Record
    } catch {
      return { slug, cidade: labelOf(slug), buy: null, rent: null } as Ptm2Record
    }
  })
  return Promise.all(tasks)
}

export async function getPtm2(slugs: string[] = SLUGS): Promise<Ptm2Record[]> {
  // 1) tenta endpoint próprio
  const viaWorker = await fetchViaWorker(slugs)
  if (viaWorker && viaWorker.length) return mergeWithCache(viaWorker)

  // 2) tenta Jina Reader
  const viaJina = await fetchViaJina(slugs)
  const merged = mergeWithCache(viaJina)

  // 3) se todos nulos e havia cache vazio, define um fallback mínimo (estável)
  const anyValue = merged.some(r => r.buy != null || r.rent != null)
  if (!anyValue) {
    const basic: Ptm2Record[] = slugs.map(s => ({
      slug: s, cidade: labelOf(s), buy: null, rent: null
    }))
    return mergeWithCache(basic)
  }
  return merged
}

/* ------------------- Histórico (opcional) ------------------- */
async function fetchHistoryViaWorker(slug: string, days = 60): Promise<Ptm2HistoryPoint[] | null> {
  const endpoint = import.meta.env.VITE_PTM2_ENDPOINT as string | undefined
  if (!endpoint) return null
  try {
    const r = await fetch(`${endpoint}/history?slug=${slug}&days=${days}`, { cache: 'no-store' })
    const j = await r.json()
    if (!j?.ok || !Array.isArray(j.history)) return null
    return j.history.map((h: any) => ({
      date: String(h.date),
      buy: h.buy == null ? null : Number(h.buy),
      rent: h.rent == null ? null : Number(h.rent),
    }))
  } catch {
    return null
  }
}

export async function getPtm2History(slug: string, days = 60): Promise<Ptm2HistoryPoint[] | null> {
  return await fetchHistoryViaWorker(slug, days) // se não existir endpoint, volta null
}
