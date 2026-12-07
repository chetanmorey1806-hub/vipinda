import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useInView } from 'framer-motion'
import { CONTACT, VIDEOS } from '../data'
import { useLang } from '../i18n'
import { Reveal, SplitWords, SectionHead } from './Reveal'

const base = (id) => `/videos/${id}`
// Full-length videos are big — they can live on another server (VITE_VIDEO_BASE), previews/posters stay here.
const FULL = (import.meta.env.VITE_VIDEO_BASE || '/videos').replace(/\/+$/, '')
const full = (id) => `${FULL}/${id}.mp4`

const PlayIcon = (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden>
    <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z" />
  </svg>
)

/** Card: poster + muted looping preview while on screen (or hovered on desktop). */
function VideoCard({ v, i, onOpen, className }) {
  const { t } = useLang()
  const ref = useRef(null)
  const vid = useRef(null)
  const inView = useInView(ref, { amount: 0.55 })
  const [hover, setHover] = useState(false)
  const [ready, setReady] = useState(false)
  const touch = typeof window !== 'undefined' && window.matchMedia('(hover: none)').matches
  const reduce = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const playing = !reduce && (touch ? inView : hover || inView)

  useEffect(() => {
    const el = vid.current
    if (!el) return
    if (playing) el.play().catch(() => {})
    else el.pause()
  }, [playing])

  return (
    <motion.button
      ref={ref}
      type="button"
      className={`vcard ${className || ''} ${v.ratio.startsWith('9') ? 'vertical' : ''}`}
      style={{ '--ratio': v.ratio }}
      onClick={() => onOpen(i)}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      initial={{ opacity: 0, y: 60, filter: 'blur(10px)' }}
      whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 1, ease: [0.16, 1, 0.3, 1], delay: i * 0.12 }}
      aria-label={`${t.videos.play}: ${v.title}`}
    >
      <div className="vcard-media">
        <img src={`${base(v.id)}.jpg`} alt="" loading="lazy" className={ready && playing ? 'hide' : ''} />
        <video
          ref={vid}
          src={`${base(v.id)}-preview.mp4`}
          muted
          loop
          playsInline
          preload="none"
          onPlaying={() => setReady(true)}
          aria-hidden
        />
        <span className="vcard-shade" aria-hidden />
      </div>

      <span className={`vcard-tag ${v.kind}`}>
        {v.kind === 'out' && <span className="dot" />}
        {t.videos.kinds[v.kind]}
      </span>
      <span className="vcard-time">{v.duration}</span>

      <span className="vcard-play" aria-hidden>
        <span className="vcard-play-ring" />
        {PlayIcon}
      </span>

      <span className="vcard-info">
        <span className="vcard-title">{v.title}</span>
        <span className="vcard-credit">{v.credit}</span>
      </span>
    </motion.button>
  )
}

/** Full-screen cinematic player. */
function Player({ index, onClose, onGo }) {
  const { t } = useLang()
  const v = VIDEOS[index]
  const vertical = v.ratio.startsWith('9')

  useEffect(() => {
    document.body.style.overflow = 'hidden'
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight') onGo(1)
      if (e.key === 'ArrowLeft') onGo(-1)
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = ''
      window.removeEventListener('keydown', onKey)
    }
  }, [onClose, onGo])

  return (
    <motion.div className="vplayer" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.div
        className="vplayer-glow"
        style={{ backgroundImage: `url(${base(v.id)}.jpg)` }}
        key={`glow-${v.id}`}
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.55 }}
        aria-hidden
      />
      <AnimatePresence mode="wait">
        <motion.div
          key={v.id}
          className={`vplayer-frame ${vertical ? 'vertical' : ''}`}
          style={{ '--ratio': v.ratio }}
          initial={{ opacity: 0, scale: 0.92, y: 30 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          onClick={(e) => e.stopPropagation()}
        >
          <video src={full(v.id)} poster={`${base(v.id)}.jpg`} controls autoPlay playsInline />
        </motion.div>
      </AnimatePresence>
      <div className="vplayer-cap" onClick={(e) => e.stopPropagation()}>
        <span className={`vcard-tag ${v.kind}`}>{t.videos.kinds[v.kind]}</span>
        <b>{v.title}</b>
        <small>{v.credit}</small>
      </div>
      <button className="lb-btn lb-close" onClick={onClose} aria-label={t.videos.close}>
        ✕
      </button>
      {VIDEOS.length > 1 && (
        <>
          <button className="lb-btn lb-prev" onClick={(e) => (e.stopPropagation(), onGo(-1))} aria-label="Previous">
            ←
          </button>
          <button className="lb-btn lb-next" onClick={(e) => (e.stopPropagation(), onGo(1))} aria-label="Next">
            →
          </button>
        </>
      )}
    </motion.div>
  )
}

export default function Videos() {
  const { t } = useLang()
  const vt = t.videos
  const [open, setOpen] = useState(null)
  const go = useCallback((d) => setOpen((i) => (i === null ? i : (i + d + VIDEOS.length) % VIDEOS.length)), [])
  const close = useCallback(() => setOpen(null), [])
  const isVertical = (v) => v.ratio.startsWith('9')
  const main = VIDEOS.map((v, i) => [v, i]).filter(([v]) => !isVertical(v))
  const reels = VIDEOS.map((v, i) => [v, i]).filter(([v]) => isVertical(v))

  return (
    <section id="videos" className="videos">
      <div className="container">
        <div className="videos-head">
          <div>
            <SectionHead eyebrow={vt.eyebrow}>
              <SplitWords text={vt.h1} /> <span className="hl"><SplitWords text={vt.h2} delay={0.12} /></span>
            </SectionHead>
          </div>
          <Reveal delay={0.1}>
            <p className="muted">{vt.lead}</p>
            <a href={CONTACT.youtube} target="_blank" rel="noreferrer" className="btn videos-yt">
              <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                <path d="M23 7.2a3 3 0 0 0-2.1-2.1C19 4.6 12 4.6 12 4.6s-7 0-8.9.5A3 3 0 0 0 1 7.2 31 31 0 0 0 .5 12a31 31 0 0 0 .5 4.8 3 3 0 0 0 2.1 2.1c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 0 0 2.1-2.1 31 31 0 0 0 .5-4.8 31 31 0 0 0-.5-4.8ZM9.7 15.1V8.9l5.8 3.1-5.8 3.1Z" />
              </svg>
              {vt.youtube} <span className="arr">↗</span>
            </a>
          </Reveal>
        </div>

        <div className="videos-grid">
          {main.map(([v, i], k) => (
            <VideoCard key={v.id} v={v} i={i} onOpen={setOpen} className={k === 0 ? 'feat' : `wide ${(main.length - 1) % 2 ? 'w3' : ''}`} />
          ))}
        </div>

        {reels.length > 0 && (
          <>
            <Reveal>
              <h3 className="reels-title">
                <span className="reels-ic" aria-hidden>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="3" width="18" height="18" rx="5" />
                    <path d="M3 8.5h18M8.5 3l2.5 5.5M14 3l2.5 5.5" />
                    <path d="m10 12 4.5 2.5L10 17z" fill="currentColor" />
                  </svg>
                </span>
                {vt.reels} <span className="reels-count">{reels.length}</span>
              </h3>
            </Reveal>
            <div className="reels-row">
              {reels.map(([v, i], k) => (
                <VideoCard key={v.id} v={v} i={k} onOpen={() => setOpen(i)} className="reel" />
              ))}
            </div>
          </>
        )}
      </div>

      <AnimatePresence>{open !== null && <Player index={open} onClose={close} onGo={go} />}</AnimatePresence>
    </section>
  )
}
