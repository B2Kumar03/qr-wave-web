import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import compression from 'compression'
import morgan from 'morgan'
import rateLimit from 'express-rate-limit'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

import { env } from './config/env.js'
import { initDb } from './config/database.js'
import routes from './routes/index.js'
import { errorHandler, notFound } from './middleware/errorHandler.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const UPLOADS_DIR = path.join(__dirname, '../uploads')
const DATA_DIR = path.join(__dirname, '../data')

// Ensure directories exist
fs.mkdirSync(UPLOADS_DIR, { recursive: true })
fs.mkdirSync(DATA_DIR, { recursive: true })

const app = express()

// 1. Security headers
app.use(helmet())

// 2. Compression
app.use(compression())

// 3. CORS
app.use(cors({
  origin: env.corsOrigins,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}))

// 4. Body parsers
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true }))

// 5. Logging
if (env.nodeEnv === 'development') {
  app.use(morgan('dev'))
}

// 6. Rate limiting
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many requests, please try again later' },
})

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many auth attempts, please try again later' },
})

app.use(globalLimiter)

// 7. Static uploads
app.use('/uploads', express.static(UPLOADS_DIR))

// 8. Routes
app.use('/api/auth', authLimiter)
app.use('/api', routes)

// 9. 404
app.use(notFound)

// 10. Error handler
app.use(errorHandler)

async function start() {
  await initDb()
  app.listen(env.port, () => {
    console.log('')
    console.log('  ╔══════════════════════════════════════╗')
    console.log('  ║         QR Wave API Server           ║')
    console.log('  ╠══════════════════════════════════════╣')
    console.log(`  ║  URL:  http://localhost:${env.port}          ║`)
    console.log(`  ║  Env:  ${env.nodeEnv.padEnd(28)}║`)
    console.log('  ║  Docs: GET /api/health               ║')
    console.log('  ╚══════════════════════════════════════╝')
    console.log('')
  })
}

start().catch(err => {
  console.error('Failed to start server:', err)
  process.exit(1)
})
