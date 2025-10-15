import { mkdtempSync } from 'fs'
import { tmpdir } from 'os'
import path from 'path'
import { IncomingMessage, ServerResponse } from 'http'
import { PassThrough } from 'stream'

let app
describe('API public endpoints', () => {
  beforeAll(async () => {
    const tmpRoot = mkdtempSync(path.join(tmpdir(), 'rehab-test-'))
    process.env.REHAB_DATA_DIR = path.join(tmpRoot, 'data')
    process.env.REHAB_LEGACY_DB_DIR = path.join(tmpRoot, 'legacy')

    const { createApp } = await import('./app.js')
    const { createAppConfig } = await import('./config/appConfig.js')

    const baseConfig = createAppConfig()
    app = await createApp({
      ...baseConfig,
      port: 0,
      sessionSecret: 'test-secret',
      redisUrl: null,
      isProd: false,
      exposeDemoUsers: true,
      frontOrigin: 'http://localhost:5173'
    })
  })

  afterAll(() => {
    delete process.env.REHAB_DATA_DIR
    delete process.env.REHAB_LEGACY_DB_DIR
  })

  it('deve expor os planos partilhados', async () => {
    const res = await performRequest(app, { method: 'GET', url: '/api/plans' })
    expect(res.status).toBe(200)
    expect(Array.isArray(res.json)).toBe(true)
    expect(res.json[0]).toMatchObject({ id: 'starter', name: 'Starter' })
  })

  it('deve devolver contas de demonstração em modo dev', async () => {
    const res = await performRequest(app, { method: 'GET', url: '/api/demo-users' })
    expect(res.status).toBe(200)
    expect(Array.isArray(res.json)).toBe(true)
    expect(res.json.length).toBeGreaterThan(0)
    expect(res.json[0]).toHaveProperty('email')
    expect(res.json[0]).toHaveProperty('password')
  })
})

function performRequest(app, { method = 'GET', url, body }) {
  return new Promise((resolve, reject) => {
    const reqStream = new PassThrough()
    reqStream.remoteAddress = '127.0.0.1'
    const resStream = new PassThrough()
    const req = new IncomingMessage(reqStream)
    req.method = method
    req.url = url
    req.headers = {}
    req.ip = '127.0.0.1'
    req.socket.remoteAddress = '127.0.0.1'
    req.connection = req.connection || req.socket
    req.connection.remoteAddress = '127.0.0.1'
    req.headers['x-forwarded-for'] = '127.0.0.1'
    if (body) {
      const payload = typeof body === 'string' ? body : JSON.stringify(body)
      req.headers['content-type'] = 'application/json'
      reqStream.write(payload)
    }
    reqStream.end()

    const res = new ServerResponse(req)
    res.assignSocket(resStream)

    const chunks = []
    const captureChunk = (chunk, enc) => {
      if (!chunk) return
      if (Buffer.isBuffer(chunk)) {
        chunks.push(chunk)
      } else {
        chunks.push(Buffer.from(chunk, enc))
      }
    }

    const originalWrite = res.write.bind(res)
    res.write = (chunk, encoding, callback) => {
      captureChunk(chunk, encoding)
      return originalWrite(chunk, encoding, callback)
    }

    const originalEnd = res.end.bind(res)
    res.end = (chunk, encoding, callback) => {
      captureChunk(chunk, encoding)
      return originalEnd(chunk, encoding, callback)
    }

    res.on('finish', () => {
      const text = Buffer.concat(chunks).toString('utf8')
      let json = null
      try {
        json = text ? JSON.parse(text) : null
      } catch (err) {
        // ignore json parse errors for non-json responses
      }
      resolve({ status: res.statusCode, text, json })
    })

    res.on('error', reject)

    app.handle(req, res)
  })
}
