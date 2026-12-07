// ─────────────────────────────────────────────────────────────
//  Vipin Tatad website — gallery API (Node.js + Express + MySQL)
//
//  Photos, short videos and YouTube links uploaded from /#admin.
//  Runs on GoDaddy cPanel → "Setup Node.js App" (startup file: app.js).
//  All settings come from environment variables — see .env.example.
// ─────────────────────────────────────────────────────────────
const crypto = require('node:crypto')
const fs = require('node:fs')
const path = require('node:path')
const express = require('express')
const multer = require('multer')
const mysql = require('mysql2/promise')

/* ───────────────── config ───────────────── */
const env = (k, d) => (process.env[k] ?? '').trim() || d
const ADMIN_USER = env('ADMIN_USER', '').toLowerCase()
const ADMIN_PASSWORD = env('ADMIN_PASSWORD', '')
const SECRET = env('TOKEN_SECRET', '')
const UPLOAD_DIR = path.resolve(__dirname, env('UPLOAD_DIR', 'uploads'))
const MAX_IMAGE_MB = Number(env('MAX_IMAGE_MB', '10'))
const MAX_VIDEO_MB = Number(env('MAX_VIDEO_MB', '100'))
const TOKEN_DAYS = 7

const missing = ['ADMIN_USER', 'ADMIN_PASSWORD', 'TOKEN_SECRET', 'DB_USER', 'DB_NAME'].filter((k) => !env(k, ''))
if (missing.length) console.error(`⚠ Missing environment variables: ${missing.join(', ')}`)
if (SECRET && SECRET.length < 32) console.error('⚠ TOKEN_SECRET should be at least 32 characters long')

fs.mkdirSync(UPLOAD_DIR, { recursive: true })

const pool = mysql.createPool({
  host: env('DB_HOST', 'localhost'),
  port: Number(env('DB_PORT', '3306')),
  user: env('DB_USER', ''),
  password: env('DB_PASSWORD', ''),
  database: env('DB_NAME', ''),
  charset: 'utf8mb4',
  connectionLimit: 5,
})

// Same as setup.sql — creates the table on first start, so running the SQL by hand is optional.
const ready = pool
  .query(
    `CREATE TABLE IF NOT EXISTS gallery_media (
      id          INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      type        ENUM('image','video','youtube') NOT NULL,
      file        VARCHAR(255) NULL,
      poster      VARCHAR(255) NULL,
      youtube_id  VARCHAR(20)  NULL,
      caption     VARCHAR(200) NOT NULL DEFAULT '',
      width       INT UNSIGNED NULL,
      height      INT UNSIGNED NULL,
      created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      INDEX gallery_media_created_idx (created_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
  )
  .then(() => true)
  .catch((e) => {
    console.error('⚠ Database not reachable:', e.message)
    return false
  })

/* ───────────────── auth (signed token, no extra packages) ───────────────── */
const b64 = (s) => Buffer.from(s).toString('base64url')
const sign = (data) => crypto.createHmac('sha256', SECRET).update(data).digest('base64url')
const same = (a, b) => {
  const x = crypto.createHash('sha256').update(String(a)).digest()
  const y = crypto.createHash('sha256').update(String(b)).digest()
  return crypto.timingSafeEqual(x, y)
}

function makeToken(user) {
  const body = b64(JSON.stringify({ user, exp: Date.now() + TOKEN_DAYS * 864e5 }))
  return `${body}.${sign(body)}`
}

function readToken(token) {
  if (!SECRET || !token) return null
  const [body, sig] = token.split('.')
  if (!body || !sig || !same(sig, sign(body))) return null
  try {
    const data = JSON.parse(Buffer.from(body, 'base64url').toString())
    return data.exp > Date.now() && data.user === ADMIN_USER ? data : null
  } catch {
    return null
  }
}

function requireAdmin(req, res, next) {
  const token = (req.get('authorization') || '').replace(/^Bearer\s+/i, '')
  if (!readToken(token)) return res.status(401).json({ error: 'Please log in again.' })
  next()
}

// Slow down password guessing: max 8 failed logins per IP per 15 minutes.
const fails = new Map()
function tooManyFails(ip) {
  const f = fails.get(ip)
  if (!f || f.until < Date.now()) return false
  return f.count >= 8
}
function noteFail(ip) {
  const f = fails.get(ip)
  if (!f || f.until < Date.now()) fails.set(ip, { count: 1, until: Date.now() + 15 * 60e3 })
  else f.count++
}

/* ───────────────── uploads ───────────────── */
const TYPES = {
  'image/jpeg': ['image', '.jpg'],
  'image/png': ['image', '.png'],
  'image/webp': ['image', '.webp'],
  'video/mp4': ['video', '.mp4'],
  'video/webm': ['video', '.webm'],
  'video/quicktime': ['video', '.mov'],
}

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => {
      const dir = path.join(UPLOAD_DIR, new Date().toISOString().slice(0, 7)) // e.g. uploads/2026-11
      fs.mkdir(dir, { recursive: true }, (err) => cb(err, dir))
    },
    // file names are always generated here — never taken from the user
    filename: (_req, file, cb) => cb(null, `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${TYPES[file.mimetype][1]}`),
  }),
  limits: { fileSize: Math.max(MAX_IMAGE_MB, MAX_VIDEO_MB) * 1024 * 1024, files: 2 },
  fileFilter: (_req, file, cb) => {
    const t = TYPES[file.mimetype]
    if (!t) return cb(new HttpError(400, 'Only JPG, PNG, WEBP, MP4, WEBM or MOV files are allowed.'))
    if (file.fieldname === 'poster' && t[0] !== 'image') return cb(new HttpError(400, 'Poster must be an image.'))
    cb(null, true)
  },
})

class HttpError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

const rel = (abs) => path.relative(UPLOAD_DIR, abs).split(path.sep).join('/')
const removeFile = (p) => p && fs.promises.unlink(path.join(UPLOAD_DIR, p)).catch(() => {})
const cleanCaption = (c) => String(c ?? '').trim().slice(0, 200)
const intOrNull = (n) => (Number.isFinite(Number(n)) && Number(n) > 0 ? Math.round(Number(n)) : null)

function youtubeId(url) {
  const s = String(url || '').trim()
  if (/^[\w-]{11}$/.test(s)) return s
  const m = s.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})/)
  return m ? m[1] : null
}

/* ───────────────── routes ───────────────── */
const api = express.Router()
api.use(express.json({ limit: '20kb' }))

const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next)

// Public URL prefix of uploaded files as the browser sees it.
const MEDIA_URL = env('MEDIA_URL', '/api/media').replace(/\/+$/, '')

function toItem(r) {
  const base = MEDIA_URL
  const item = { id: r.id, type: r.type, caption: r.caption, width: r.width, height: r.height, created_at: r.created_at }
  if (r.type === 'youtube') {
    item.youtube_id = r.youtube_id
    item.src = `https://i.ytimg.com/vi/${r.youtube_id}/hqdefault.jpg`
  } else if (r.type === 'video') {
    item.video = `${base}/${r.file}`
    item.src = r.poster ? `${base}/${r.poster}` : null
  } else {
    item.src = `${base}/${r.file}`
  }
  return item
}

api.get(
  '/health',
  wrap(async (_req, res) => {
    let db = await ready
    if (db) db = await pool.query('SELECT 1').then(() => true, () => false)
    res.json({ ok: true, db, configured: !missing.length, maxImageMB: MAX_IMAGE_MB, maxVideoMB: MAX_VIDEO_MB })
  }),
)

api.get(
  '/items',
  wrap(async (req, res) => {
    const [rows] = await pool.query('SELECT * FROM gallery_media ORDER BY created_at DESC, id DESC')
    res.set('Cache-Control', 'no-cache')
    res.json(rows.map((r) => toItem(r)))
  }),
)

api.post(
  '/login',
  wrap(async (req, res) => {
    const ip = req.ip
    if (tooManyFails(ip)) throw new HttpError(429, 'Too many attempts. Try again in 15 minutes.')
    if (missing.length) throw new HttpError(503, 'Server is not configured yet (missing environment variables).')
    const user = String(req.body?.username || '').trim().toLowerCase()
    const password = String(req.body?.password || '')
    if (!same(user, ADMIN_USER) || !same(password, ADMIN_PASSWORD)) {
      noteFail(ip)
      throw new HttpError(401, 'Wrong username or password.')
    }
    fails.delete(ip)
    res.json({ token: makeToken(ADMIN_USER), username: ADMIN_USER })
  }),
)

api.get('/me', requireAdmin, (_req, res) => res.json({ username: ADMIN_USER }))

// multipart: file (image or video), poster (optional image, for videos), caption, width, height
api.post(
  '/items',
  requireAdmin,
  upload.fields([{ name: 'file', maxCount: 1 }, { name: 'poster', maxCount: 1 }]),
  wrap(async (req, res) => {
    const file = req.files?.file?.[0]
    const poster = req.files?.poster?.[0]
    const cleanup = () => Promise.all([file, poster].map((f) => f && fs.promises.unlink(f.path).catch(() => {})))
    try {
      if (!file) throw new HttpError(400, 'No file received.')
      const type = TYPES[file.mimetype][0]
      const max = (type === 'image' ? MAX_IMAGE_MB : MAX_VIDEO_MB) * 1024 * 1024
      if (file.size > max) throw new HttpError(413, `File too big — max ${type === 'image' ? MAX_IMAGE_MB : MAX_VIDEO_MB} MB.`)
      if (poster && type !== 'video') await fs.promises.unlink(poster.path)

      const [r] = await pool.query(
        'INSERT INTO gallery_media (type, file, poster, caption, width, height) VALUES (?, ?, ?, ?, ?, ?)',
        [type, rel(file.path), type === 'video' && poster ? rel(poster.path) : null, cleanCaption(req.body.caption), intOrNull(req.body.width), intOrNull(req.body.height)],
      )
      const [[row]] = await pool.query('SELECT * FROM gallery_media WHERE id = ?', [r.insertId])
      res.status(201).json(toItem(row))
    } catch (e) {
      await cleanup()
      throw e
    }
  }),
)

api.post(
  '/items/youtube',
  requireAdmin,
  wrap(async (req, res) => {
    const id = youtubeId(req.body?.url)
    if (!id) throw new HttpError(400, 'That does not look like a YouTube link.')
    const [r] = await pool.query('INSERT INTO gallery_media (type, youtube_id, caption) VALUES (?, ?, ?)', ['youtube', id, cleanCaption(req.body.caption)])
    const [[row]] = await pool.query('SELECT * FROM gallery_media WHERE id = ?', [r.insertId])
    res.status(201).json(toItem(row))
  }),
)

api.patch(
  '/items/:id',
  requireAdmin,
  wrap(async (req, res) => {
    const [r] = await pool.query('UPDATE gallery_media SET caption = ? WHERE id = ?', [cleanCaption(req.body?.caption), Number(req.params.id)])
    if (!r.affectedRows) throw new HttpError(404, 'Not found.')
    res.json({ ok: true })
  }),
)

api.delete(
  '/items/:id',
  requireAdmin,
  wrap(async (req, res) => {
    const [[row]] = await pool.query('SELECT * FROM gallery_media WHERE id = ?', [Number(req.params.id)])
    if (!row) throw new HttpError(404, 'Not found.')
    await pool.query('DELETE FROM gallery_media WHERE id = ?', [row.id])
    await Promise.all([removeFile(row.file), removeFile(row.poster)])
    res.json({ ok: true })
  }),
)

// Uploaded files (supports video seeking via Range requests). Only generated names exist in this folder.
api.use('/media', express.static(UPLOAD_DIR, { maxAge: '365d', immutable: true, dotfiles: 'deny', index: false }))

api.use((_req, res) => res.status(404).json({ error: 'Not found.' }))

// eslint-disable-next-line no-unused-vars
api.use((err, _req, res, _next) => {
  if (err instanceof multer.MulterError) {
    const msg = err.code === 'LIMIT_FILE_SIZE' ? `File too big — max ${MAX_VIDEO_MB} MB for videos, ${MAX_IMAGE_MB} MB for photos.` : err.message
    return res.status(400).json({ error: msg })
  }
  if (err.status) return res.status(err.status).json({ error: err.message })
  console.error(err)
  res.status(500).json({ error: 'Server error. Please try again.' })
})

/* ───────────────── app ───────────────── */
const app = express()
app.disable('x-powered-by')
app.set('trust proxy', 1)

// Website on another domain (e.g. Vercel at vipin.globalmediastar.com) may call this API.
// ALLOWED_ORIGINS = comma-separated list of site addresses; empty = same-domain only.
const ORIGINS = env('ALLOWED_ORIGINS', '')
  .split(',')
  .map((o) => o.trim().replace(/\/+$/, ''))
  .filter(Boolean)
app.use((req, res, next) => {
  const origin = req.get('origin')
  if (origin && ORIGINS.includes(origin)) {
    res.set({
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Authorization, Content-Type',
      'Access-Control-Max-Age': '86400',
      Vary: 'Origin',
    })
  }
  if (req.method === 'OPTIONS') return res.sendStatus(204)
  next()
})

// cPanel/Passenger may pass the path with or without the app's URL prefix — accept both.
const PREFIX = '/' + env('API_PREFIX', 'api').replace(/^\/+|\/+$/g, '')
app.get([PREFIX, `${PREFIX}/`], (_req, res) => res.json({ ok: true, service: 'vipin-gallery-api' }))
app.use(PREFIX, api)

// The website itself (built React app) when it is bundled in ./public — one app serves site + API.
const SITE = path.join(__dirname, 'public')
if (fs.existsSync(path.join(SITE, 'index.html'))) {
  app.use(
    express.static(SITE, {
      index: 'index.html',
      setHeaders: (res, file) => {
        // hashed build files never change; index.html must always be fresh
        if (file.includes(`${path.sep}assets${path.sep}`)) res.set('Cache-Control', 'public, max-age=31536000, immutable')
        else if (file.endsWith('.html')) res.set('Cache-Control', 'no-cache')
      },
    }),
  )
  app.get('*', (req, res, next) => (req.accepts('html') ? res.sendFile(path.join(SITE, 'index.html')) : next()))
  app.use((_req, res) => res.status(404).send('Not found'))
} else {
  // API only (e.g. behind cPanel at /api) — also accept paths without the prefix; root answers health checks.
  app.get('/', (_req, res) => res.json({ ok: true, service: 'vipin-gallery-api' }))
  app.use('/', api)
}

const port = process.env.PORT || 3001
app.listen(port, '0.0.0.0', async () => {
  console.log(`Gallery API listening on ${port}`)
  const c = pool.pool.config.connectionConfig
  console.log(`Database: ${c.user}@${c.host}:${c.port}/${c.database}`)
  console.log((await ready) ? 'Database connected ✓' : '⚠ Database NOT connected — check DB_HOST / DB_USER / DB_PASSWORD / DB_NAME')
})
