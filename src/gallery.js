// ─────────────────────────────────────────────────────────────
//  GALLERY — reads every image in src/gallery/ automatically.
//
//  To add a photo: drop a .jpg / .jpeg / .png / .webp file into
//  src/gallery/, then run `npm run photos` (resizes big photos)
//  and redeploy. No code changes needed.
//
//  • Order   — files are sorted by name, so prefix with a number:
//              11-pune-concert.jpg comes after 10-...
//  • Caption — taken from src/strings.js (gallery.caps) when the
//              name (without the number) has an entry there;
//              otherwise the file name becomes the caption:
//              "11-pune-concert-2025.jpg" → "Pune Concert 2025"
// ─────────────────────────────────────────────────────────────
const files = import.meta.glob('./gallery/*.{jpg,jpeg,png,webp,avif,JPG,JPEG,PNG,WEBP}', {
  eager: true,
  query: '?url',
  import: 'default',
})

export const GALLERY = Object.entries(files)
  .sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true }))
  .map(([path, src]) => {
    const file = path.split('/').pop().replace(/\.[^.]+$/, '')
    const key = file.replace(/^\d+[-_ ]*/, '')
    const fallback = key.replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
    return { src, key, fallback }
  })

export const caption = (t, g) => t.gallery.caps[g.key] || g.fallback

// ─────────────────────────────────────────────────────────────
//  Photos / videos / YouTube links uploaded from the website (/#admin)
//  come from the Node.js API (server/). useGallery() = uploaded items
//  (newest first) + built-in photos.
// ─────────────────────────────────────────────────────────────
import { useEffect, useState } from 'react'
import { api } from './api'

const listeners = new Set()
let uploaded = []
let loaded = false

export async function refreshUploaded() {
  try {
    uploaded = await api('/items')
    loaded = true
    listeners.forEach((fn) => fn(uploaded))
  } catch (e) {
    console.warn('Gallery: could not load uploaded items —', e.message)
  }
  return uploaded
}

export function useUploaded() {
  const [list, setList] = useState(uploaded)
  useEffect(() => {
    listeners.add(setList)
    if (!loaded) refreshUploaded()
    return () => listeners.delete(setList)
  }, [])
  return list
}

const YT_THUMB = (id) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`

/**
 * Gallery items for display:
 * { src (image or preview), alt, type: 'image' | 'video' | 'youtube', video?, youtube?, uploaded }
 */
export function useGallery(t) {
  const up = useUploaded()
  return [
    ...up
      .filter((p) => p.src || p.type === 'video')
      .map((p) => ({
        src: p.src || (p.type === 'youtube' ? YT_THUMB(p.youtube_id) : '/favicon.svg'),
        alt: p.caption || 'Vipin Tatad',
        type: p.type,
        video: p.video,
        youtube: p.youtube_id,
        uploaded: true,
      })),
    ...GALLERY.map((g) => ({ src: g.src, alt: caption(t, g), type: 'image', uploaded: false })),
  ]
}
