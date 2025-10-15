import { promises as fs } from 'fs'

export async function loadEnvFile(filePath) {
  try {
    const raw = await fs.readFile(filePath, 'utf8')
    raw.split(/\r?\n/).forEach((line) => {
      if (!line || line.trim().startsWith('#')) return
      const idx = line.indexOf('=')
      if (idx === -1) return
      const key = line.slice(0, idx).trim()
      if (!key) return
      let value = line.slice(idx + 1).trim()
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1)
      }
      if (process.env[key] === undefined) {
        process.env[key] = value
      }
    })
  } catch (err) {
    if (err?.code !== 'ENOENT') {
      console.warn('Falha ao carregar .env:', err)
    }
  }
}
