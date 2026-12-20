import { app } from './app.js'
import { env, isDatabaseConfigured, isGeminiConfigured } from './config/env.js'

app.listen(env.PORT, () => {
  console.log(`ELVYN API server running on http://localhost:${env.PORT}`)
  console.log(
    `[CONFIG] Database URL: ${isDatabaseConfigured ? 'set' : 'MISSING (set DATABASE_URL in server/.env)'}`,
  )
  console.log(
    `[CONFIG] Gemini API key: ${isGeminiConfigured ? 'set' : 'MISSING (set GEMINI_API_KEY in server/.env)'}`,
  )
})

