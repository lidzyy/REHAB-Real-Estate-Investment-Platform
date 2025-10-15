import path from 'path'
import { fileURLToPath } from 'url'
import { loadEnvFile } from './config/env.js'
import { createAppConfig } from './config/appConfig.js'
import { createApp } from './app.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

await loadEnvFile(path.join(__dirname, '..', '.env'))

const config = createAppConfig()
const app = await createApp(config)

app.listen(config.port, () => {
  console.log(`API DEV: http://localhost:${config.port} (CORS: ${config.frontOrigin})`)
})
