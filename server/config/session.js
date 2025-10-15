import session from 'express-session'
import { RedisStore } from 'connect-redis'
import { createClient as createRedisClient } from 'redis'

async function createRedisStore(redisUrl) {
  if (!redisUrl) return null
  try {
    const client = createRedisClient({
      url: redisUrl,
      socket: { reconnectStrategy: () => null }
    })
    client.on('error', (err) => {
      console.error('Redis error:', err)
    })
    await client.connect()
    return new RedisStore({ client, prefix: 'rehab:sess:' })
  } catch (err) {
    console.warn('Falha ao ligar ao Redis, a usar sessão em memória.', err)
    return null
  }
}

export async function createSessionMiddleware({ redisUrl, sessionSecret, isProd }) {
  let store = await createRedisStore(redisUrl)
  if (!store) {
    store = new session.MemoryStore()
  }

  return session({
    name: 'rehab.sid',
    secret: sessionSecret,
    resave: false,
    saveUninitialized: false,
    rolling: true,
    store,
    cookie: {
      httpOnly: true,
      sameSite: isProd ? 'strict' : 'lax',
      secure: isProd,
      maxAge: 1000 * 60 * 60 * 24 * 7
    }
  })
}
