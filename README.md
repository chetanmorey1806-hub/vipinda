# Vipin Tatad — website

React + Vite + Framer Motion. English / हिंदी / मराठी, dark & light mode.

```bash
npm install
npm run dev      # local + phone on same Wi-Fi
npm run build    # production build → dist/
```

## Upload photos & videos from the website (no code)

Vipin can add or remove gallery photos, short videos and YouTube links from any phone or computer:
open **`https://vipin.globalmediastar.com/#admin`** (or click "🔒 Manage photos" in the footer),
log in, choose files, add an optional caption, tap **Upload**. They appear in the gallery instantly.

- Photos (JPG / PNG / WEBP) are shrunk in the browser before upload.
- Videos (MP4 / WEBM / MOV) up to 100 MB are uploaded as they are; a preview frame is made automatically.
- Longer videos: upload to YouTube and paste the link in the admin page.

Uploads are handled by the Node.js + MySQL API in **`server/`**, which runs on the same
GoDaddy cPanel hosting under `/api`. Setup steps: **[server/README.md](server/README.md)**.

Local testing: run the API (`cd server && npm install && npm run dev`, needs `server/.env` and a MySQL
database) and the site (`npm run dev`) — Vite forwards `/api` to `localhost:3001`.

## Add built-in photos (developer way)

1. Copy the photo(s) into **`src/gallery/`** (`.jpg`, `.jpeg`, `.png`, `.webp`).
2. Name them with a number first so they sort in order, e.g. `11-pune-concert-2025.jpg`.
3. Run **`npm run photos`** — shrinks big camera photos so the site stays fast.
4. Deploy (`npm run build` and upload `dist/` again). The photo appears in the gallery strip,
   the grid and the full-screen viewer automatically.

**Caption:** the file name becomes the caption (`11-pune-concert-2025.jpg` → "Pune Concert 2025").
For a translated caption, add the name without the number to `gallery.caps` in
`src/strings.js` for each language, e.g. `'pune-concert-2025': 'Live in Pune, 2025'`.

To remove a photo, delete the file from `src/gallery/`.

## Where things live

| What | File |
| --- | --- |
| All page text (EN / HI / MR), WhatsApp message templates | `src/strings.js` |
| Email, social links, WhatsApp number, hero & about slider photos, press | `src/data.js` |
| Hero slider speed (`SLIDE_TIME`) | `src/components/Hero.jsx` |
| Colours, fonts, layout | `src/index.css` |
