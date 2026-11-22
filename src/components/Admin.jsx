import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { api, uploadForm, getToken, setToken } from '../api'
import { refreshUploaded, useUploaded } from '../gallery'

const MAX_SIDE = 1600
const QUALITY = 0.82
const MAX_VIDEO_MB = 100

/** Shrink a phone/camera photo in the browser before uploading. */
async function compress(file) {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height))
  const w = Math.round(bitmap.width * scale)
  const h = Math.round(bitmap.height * scale)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  canvas.getContext('2d').drawImage(bitmap, 0, 0, w, h)
  bitmap.close?.()
  const blob = await new Promise((res) => canvas.toBlob(res, 'image/jpeg', QUALITY))
  return { blob, w, h }
}

/** Grab a frame from a video to use as its preview image. Resolves null if the browser can't decode it. */
function videoPoster(file) {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file)
    const v = document.createElement('video')
    let done = false
    const finish = (val) => {
      if (done) return
      done = true
      URL.revokeObjectURL(url)
      resolve(val)
    }
    v.muted = true
    v.playsInline = true
    v.preload = 'auto'
    v.onloadedmetadata = () => {
      v.currentTime = Math.min(1, (v.duration || 0) / 3)
    }
    v.onseeked = () => {
      const scale = Math.min(1, MAX_SIDE / Math.max(v.videoWidth, v.videoHeight))
      const w = Math.round(v.videoWidth * scale)
      const h = Math.round(v.videoHeight * scale)
      if (!w || !h) return finish(null)
      const c = document.createElement('canvas')
      c.width = w
      c.height = h
      c.getContext('2d').drawImage(v, 0, 0, w, h)
      c.toBlob((blob) => finish(blob ? { blob, w, h } : null), 'image/jpeg', QUALITY)
    }
    v.onerror = () => finish(null)
    setTimeout(() => finish(null), 15000)
    v.src = url
  })
}

const kb = (n) => (n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.round(n / 1024)} KB`)

/* ───────────────── open / close via #admin ───────────────── */
export function useAdminRoute() {
  const [open, setOpen] = useState(() => window.location.hash === '#admin')
  useEffect(() => {
    const on = () => setOpen(window.location.hash === '#admin')
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  const close = () => {
    history.replaceState(null, '', window.location.pathname + window.location.search)
    setOpen(false)
  }
  return [open, close]
}

export default function Admin({ onClose }) {
  const [state, setState] = useState('loading') // loading | offline | login | in
  const [user, setUser] = useState('')

  useEffect(() => {
    document.body.style.overflow = 'hidden'
    let live = true
    ;(async () => {
      try {
        await api('/health')
      } catch {
        if (live) setState('offline')
        return
      }
      if (!getToken()) return live && setState('login')
      try {
        const me = await api('/me', { auth: true })
        if (live) (setUser(me.username), setState('in'))
      } catch {
        setToken(null)
        if (live) setState('login')
      }
    })()
    return () => {
      live = false
      document.body.style.overflow = ''
    }
  }, [])

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const logout = () => {
    setToken(null)
    setState('login')
  }
  const onAuthError = (e) => {
    if (e?.status === 401) logout()
  }

  return (
    <motion.div className="admin" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <motion.div
        className="admin-card"
        initial={{ y: 40, opacity: 0, scale: 0.97 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        exit={{ y: 20, opacity: 0 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        role="dialog"
        aria-label="Gallery manager"
      >
        <header className="admin-head">
          <div>
            <span className="admin-kicker">VIPIN. · Admin{user ? ` · ${user}` : ''}</span>
            <h2>Gallery manager</h2>
          </div>
          <div className="admin-head-actions">
            {state === 'in' && (
              <button className="admin-ghost" onClick={logout}>
                Log out
              </button>
            )}
            <button className="admin-close" onClick={onClose} aria-label="Close">
              ✕
            </button>
          </div>
        </header>

        {state === 'loading' && <p className="admin-body admin-muted">Loading…</p>}
        {state === 'offline' && <Offline />}
        {state === 'login' && <Login onDone={(u) => (setUser(u), setState('in'))} />}
        {state === 'in' && <Manager onAuthError={onAuthError} />}
      </motion.div>
    </motion.div>
  )
}

/* ───────────────── API not reachable ───────────────── */
function Offline() {
  return (
    <div className="admin-body">
      <p className="admin-alert">The upload server is not reachable.</p>
      <ol className="admin-steps">
        <li>cPanel → Setup Node.js App → check the app is <b>started</b>.</li>
        <li>
          Open <code>/api/health</code> on this site — it should show <code>"ok": true</code>.
        </li>
        <li>See <code>server/README.md</code> for the full setup.</li>
      </ol>
    </div>
  )
}

/* ───────────────── login ───────────────── */
function Login({ onDone }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setErr('')
    try {
      const r = await api('/login', { method: 'POST', body: { username: username.trim(), password } })
      setToken(r.token)
      onDone(r.username)
    } catch (e) {
      setErr(e.message)
      setBusy(false)
    }
  }

  return (
    <form className="admin-body admin-login" onSubmit={submit}>
      <p className="admin-muted">Log in to add or remove gallery photos and videos.</p>
      <label>
        <span>Username</span>
        <input
          type="text"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          autoComplete="username"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          required
        />
      </label>
      <label>
        <span>Password</span>
        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
      </label>
      <AnimatePresence>
        {err && (
          <motion.p className="admin-error" initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            {err}
          </motion.p>
        )}
      </AnimatePresence>
      <button className="admin-primary" disabled={busy}>
        {busy ? 'Logging in…' : 'Log in'}
      </button>
    </form>
  )
}

/* ───────────────── YouTube link ───────────────── */
function YouTubeForm({ onAuthError }) {
  const [url, setUrl] = useState('')
  const [caption, setCaption] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState(null)

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setMsg(null)
    try {
      await api('/items/youtube', { method: 'POST', auth: true, body: { url: url.trim(), caption: caption.trim() } })
      setUrl('')
      setCaption('')
      setMsg({ ok: true, text: 'Video link added to gallery ✓' })
      refreshUploaded()
    } catch (e) {
      onAuthError(e)
      setMsg({ ok: false, text: e.message })
    }
    setBusy(false)
  }

  return (
    <form className="admin-yt" onSubmit={submit}>
      <label>
        <span>YouTube link (for long videos)</span>
        <input type="url" placeholder="https://youtu.be/…" value={url} onChange={(e) => setUrl(e.target.value)} required />
      </label>
      <input placeholder="Caption (optional)" value={caption} onChange={(e) => setCaption(e.target.value)} maxLength={120} />
      <button className="admin-primary" disabled={busy || !url.trim()}>
        {busy ? 'Adding…' : 'Add YouTube video'}
      </button>
      {msg && <small className={msg.ok ? 'admin-ok' : 'admin-error'}>{msg.text}</small>}
    </form>
  )
}

/* ───────────────── upload + manage ───────────────── */
function Manager({ onAuthError }) {
  const items = useUploaded()
  const [queue, setQueue] = useState([]) // { id, file, kind, preview, caption, status, note }
  const [drag, setDrag] = useState(false)
  const [running, setRunning] = useState(false)
  const input = useRef(null)

  useEffect(() => {
    refreshUploaded()
  }, [])

  const addFiles = useCallback((files) => {
    const picked = [...files].filter((f) => f.type.startsWith('image/') || f.type.startsWith('video/'))
    setQueue((q) => [
      ...q,
      ...picked.map((file) => {
        const kind = file.type.startsWith('video/') ? 'video' : 'image'
        const tooBig = kind === 'video' && file.size > MAX_VIDEO_MB * 1024 * 1024
        return {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          file,
          kind,
          preview: URL.createObjectURL(file),
          caption: '',
          status: tooBig ? 'error' : 'ready',
          note: tooBig ? `Too big (${kb(file.size)}) — max ${MAX_VIDEO_MB} MB. Upload it to YouTube and add the link below.` : kb(file.size),
          tooBig,
        }
      }),
    ])
  }, [])

  const patch = (id, p) => setQueue((q) => q.map((it) => (it.id === id ? { ...it, ...p } : it)))
  const remove = (id) =>
    setQueue((q) => {
      const it = q.find((x) => x.id === id)
      if (it) URL.revokeObjectURL(it.preview)
      return q.filter((x) => x.id !== id)
    })

  const uploadAll = async () => {
    setRunning(true)
    for (const it of queue.filter((x) => (x.status === 'ready' || x.status === 'error') && !x.tooBig)) {
      try {
        const form = new FormData()
        form.append('caption', it.caption.trim())
        if (it.kind === 'image') {
          patch(it.id, { status: 'working', note: 'Compressing…' })
          const { blob, w, h } = await compress(it.file)
          form.append('width', w)
          form.append('height', h)
          form.append('file', blob, 'photo.jpg')
        } else {
          patch(it.id, { status: 'working', note: 'Preparing preview…' })
          const poster = await videoPoster(it.file)
          if (poster) {
            form.append('width', poster.w)
            form.append('height', poster.h)
            form.append('poster', poster.blob, 'poster.jpg')
          }
          form.append('file', it.file, it.file.name)
        }
        await uploadForm('/items', form, (p) => patch(it.id, { note: `Uploading… ${Math.round(p * 100)}%` }))
        patch(it.id, { status: 'done', note: 'Added to gallery ✓' })
      } catch (e) {
        onAuthError(e)
        patch(it.id, { status: 'error', note: e.message || 'Upload failed' })
        if (e.status === 401) break
      }
    }
    await refreshUploaded()
    setRunning(false)
    // clear finished items after a moment
    setTimeout(() => setQueue((q) => q.filter((x) => x.status !== 'done')), 1800)
  }

  const del = async (p) => {
    if (!window.confirm('Remove this from the gallery?')) return
    try {
      await api(`/items/${p.id}`, { method: 'DELETE', auth: true })
    } catch (e) {
      onAuthError(e)
      window.alert(e.message)
    }
    refreshUploaded()
  }

  const saveCaption = async (p, caption) => {
    if (caption === p.caption) return
    try {
      await api(`/items/${p.id}`, { method: 'PATCH', auth: true, body: { caption } })
    } catch (e) {
      onAuthError(e)
      window.alert(e.message)
    }
    refreshUploaded()
  }

  const pending = queue.filter((x) => (x.status === 'ready' || x.status === 'error') && !x.tooBig).length

  return (
    <div className="admin-body">
      {/* drop zone */}
      <div
        className={`admin-drop ${drag ? 'drag' : ''}`}
        onClick={() => input.current?.click()}
        onDragOver={(e) => {
          e.preventDefault()
          setDrag(true)
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDrag(false)
          addFiles(e.dataTransfer.files)
        }}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && input.current?.click()}
      >
        <input
          ref={input}
          type="file"
          accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,video/quicktime"
          multiple
          hidden
          onChange={(e) => (addFiles(e.target.files), (e.target.value = ''))}
        />
        <motion.span className="admin-drop-icon" animate={{ y: drag ? -6 : 0 }}>
          ⬆
        </motion.span>
        <b>Tap to choose photos or videos</b>
        <small>
          or drag &amp; drop · JPG / PNG / WEBP · MP4 / WEBM / MOV up to {MAX_VIDEO_MB} MB · big photos are shrunk automatically
        </small>
      </div>

      {/* queue */}
      <AnimatePresence>
        {queue.length > 0 && (
          <motion.div className="admin-queue" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
            {queue.map((it) => (
              <motion.div key={it.id} layout className={`admin-item ${it.status}`} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }}>
                {it.kind === 'video' ? <video src={it.preview} muted playsInline preload="metadata" /> : <img src={it.preview} alt="" />}
                <div className="admin-item-main">
                  <input
                    placeholder="Caption (optional)"
                    value={it.caption}
                    onChange={(e) => patch(it.id, { caption: e.target.value })}
                    disabled={it.status === 'working' || it.status === 'done' || it.tooBig}
                    maxLength={120}
                  />
                  <small>{it.note}</small>
                </div>
                {(it.status === 'ready' || it.status === 'error') && !running && (
                  <button className="admin-x" onClick={() => remove(it.id)} aria-label="Remove">
                    ✕
                  </button>
                )}
              </motion.div>
            ))}
            <button className="admin-primary" onClick={uploadAll} disabled={running || !pending}>
              {running ? 'Uploading…' : `Upload ${pending} file${pending === 1 ? '' : 's'}`}
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <YouTubeForm onAuthError={onAuthError} />

      {/* uploaded */}
      <h3 className="admin-sub">
        Uploaded <span>{items.length}</span>
      </h3>
      {items.length === 0 ? (
        <p className="admin-muted">Nothing uploaded yet. The built-in photos are always shown in the gallery.</p>
      ) : (
        <div className="admin-grid">
          <AnimatePresence>
            {items.map((p) => (
              <motion.figure key={p.id} layout initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }}>
                <div className="admin-thumb">
                  {p.src ? <img src={p.src} alt={p.caption} loading="lazy" /> : <video src={p.video} muted preload="metadata" />}
                  {p.type !== 'image' && <span className="admin-badge">{p.type === 'youtube' ? 'YouTube' : 'Video'}</span>}
                </div>
                <input defaultValue={p.caption} placeholder="Caption" onBlur={(e) => saveCaption(p, e.target.value.trim())} maxLength={120} />
                <button className="admin-del" onClick={() => del(p)} aria-label="Delete">
                  Delete
                </button>
              </motion.figure>
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  )
}
