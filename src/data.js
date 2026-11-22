// ─────────────────────────────────────────────────────────────
//  Links, photos and other non-translated content.
//  All page text (English / हिंदी / मराठी) lives in src/strings.js.
// ─────────────────────────────────────────────────────────────
// WhatsApp number with country code (91 = India), digits only
export const WHATSAPP = '917030714046'
// shown on the page, e.g. "+91 70307 14046"
export const WHATSAPP_DISPLAY = `+${WHATSAPP.slice(0, 2)} ${WHATSAPP.slice(2, 7)} ${WHATSAPP.slice(7)}`

export const CONTACT = {
  email: 'vipintatad7@gmail.com',
  instagram: 'https://www.instagram.com/vipintatad_vip',
  facebook: 'https://www.facebook.com/share/1E9UVthhK1/',
  youtube: 'https://youtube.com/@vipintatad-d5t',
  spotify: 'https://open.spotify.com/artist/5sfLrbbZqY4qsqcXIETguR',
  spotifyEmbed: 'https://open.spotify.com/embed/artist/5sfLrbbZqY4qsqcXIETguR?utm_source=generator&theme=0',
}

// section ids — labels come from strings.js (nav.*)
export const NAV = ['about', 'music', 'videos', 'credits', 'press', 'gallery', 'philosophy', 'contact']

export const LANGUAGES = [
  { word: 'मराठी', label: 'Marathi' },
  { word: 'हिंदी', label: 'Hindi' },
  { word: 'English', label: 'English' },
]

export const BEYOND_ICONS = ['✎', '◉', '✂', '▣', '◆', '▶']

// press headlines stay in their original language
export const PRESS = [
  {
    outlet: 'Mumbai Mirror',
    title: "'Swachh Bharat for whom?' Student Vipin Tatad's rap video calls attention to problems faced by slum dwellers",
    url: 'https://mumbaimirror.indiatimes.com/mumbai/other/swachh-bharat-for-whom-student-vipin-tatads-rap-video-calls-attention-to-problems-faced-by-slum-dwellers/articleshow/66045890.cms',
  },
  {
    outlet: 'Round Table India',
    title: 'A Dissent to Clean India & Smart Cities — Meri Galli Ki Samasya, by Ambedkarite rapper Vipin Tatad (VIP)',
    url: 'https://roundtableindia.co.in/index.php?option=com_content&view=article&id=9477:a-dissent-to-clean-india-smart-cities-meri-galli-ki-samasya-the-problem-of-my-locality-galli-by-ambedkarite-rapper-vipin-tatad&catid=129&Itemid=195',
  },
  {
    outlet: 'Open Magazine',
    title: 'Rebel Rap — by Dipti Nagpaul',
    url: 'https://openthemagazine.com/feature/rebel-rap/',
  },
  {
    outlet: 'Indian Cultural Forum',
    title: 'The Republic Speaks — a round-up of the voices and issues raised against the CAA',
    url: 'https://archive.indianculturalforum.in/2020/01/29/the-republic-speaks/',
  },
  {
    outlet: 'लोकजागर · Lokjagar',
    title: 'विपिनच्या प्रतिभेची JNU मध्ये दखल',
    url: 'http://www.lokjagar.in/west-vidarbh/amravati-student-vipin-tatad-talent-appreciated-in-jnu-delhi-1910',
    deva: true,
  },
  {
    outlet: 'TISS, Mumbai',
    title: 'Dr. Ambedkar Memorial Lecture — performance',
    url: 'http://www.findglocal.com/IN/Mumbai/923997297683666/Dr.-Ambedkar-Memorial-Lecture---TISS%2C-Mumbai/videos/2933979933293727',
  },
  {
    outlet: 'E-Paper',
    title: 'Print feature on Vipin Tatad',
    url: 'https://www.readwhere.com/read/m5/2834726#issue/57/1',
  },
  {
    outlet: 'Scoopnest',
    title: '#SwachBharat — brilliant rap video',
    url: 'https://www.scoopnest.com/s/Vipin%20Tatad',
  },
  {
    outlet: 'Protest Rap',
    title: 'Aazadi — Jamia protest rap song',
    url: 'https://www.youtube.com/results?search_query=Vipin+Tatad+Aazadi+rap',
  },
]

// hero slider — captions come from strings.js (slides), same order.
// `pos` = crop focus (object-position) for each photo
export const SLIDES = [
  { src: '/images/stage-red.jpg', pos: '55% 30%' },
  { src: '/images/mic-bw.jpg', pos: '62% 40%' },
  { src: '/images/crew.jpg', pos: '50% 30%' },
  { src: '/images/stage-nyf.jpg', pos: '50% 22%' },
  { src: '/images/stage-blue.jpg', pos: '60% 35%' },
  { src: '/images/stage-white.jpg', pos: '50% 25%' },
  { src: '/images/nagsen-festival.jpg', pos: '50% 40%' },
]

// About section fade slider
export const ABOUT_PHOTOS = [
  { src: '/images/portrait-bw.jpg', pos: '50% 35%' },
  { src: '/images/stage-nyf.jpg', pos: '50% 25%' },
  { src: '/images/crowd-clap.jpg', pos: '55% 35%' },
  { src: '/images/mic-bw.jpg', pos: '62% 40%' },
]

// ─────────────────────────────────────────────────────────────
//  VIDEOS — files live in public/videos/<id>.mp4 (+ -preview.mp4, .jpg)
//  kind: 'out' | 'promo' | 'video'  (label translated in strings.js → videos.kinds)
//  ratio: '16 / 9' for landscape, '9 / 16' for vertical (reels)
// ─────────────────────────────────────────────────────────────
export const VIDEOS = [
  // ── landscape: music videos (top grid; the first one is shown big)
  { id: 'jay-bhim-kadak', title: 'Jay Bhim Kadak', credit: 'Vipin Tatad VIP', kind: 'out', ratio: '16 / 9', duration: '0:21' },
  { id: 'new-maharashtra', title: 'New Maharashtra', credit: 'Vipin Tatad VIP', kind: 'video', ratio: '12 / 5', duration: '1:33' }, // cinematic 2.4:1
  { id: 'inquilab', title: 'Reel 2 — Horizontal', credit: 'Raptoli · Vipin Tatad VIP', kind: 'video', ratio: '16 / 9', duration: '1:19' },
  { id: 'jhund-theatre', title: 'Jhund — On Stage', credit: 'Jhund promotion · 2022', kind: 'live', ratio: '16 / 9', duration: '0:59' },

  // ── vertical: reels row
  {
    id: 'aawaj-kabhi-uthare-kya',
    title: 'Aawaj Kabhi Uthare Kya?',
    credit: 'Raptoli presents · Music by Saket Kanetkar · Written & performed by Vipin Tatad VIP',
    kind: 'promo',
    ratio: '9 / 16',
    duration: '0:47',
  },
  { id: 'jhund-live', title: 'Jhund — Live', credit: 'Live performance · Jhund event · 2022', kind: 'live', ratio: '9 / 16', duration: '0:37' },
  { id: 'charchet', title: 'Charchet', credit: 'Raptoli · Vipin Tatad VIP', kind: 'reel', ratio: '9 / 16', duration: '0:24' },
  { id: 'reel-1', title: 'Reel 1', credit: 'Raptoli · Vipin Tatad VIP', kind: 'reel', ratio: '9 / 16', duration: '0:34' },
  { id: 'reel-2', title: 'Reel 2', credit: 'Raptoli · Vipin Tatad VIP', kind: 'reel', ratio: '9 / 16', duration: '0:41' },
  { id: 'reel-4', title: 'Reel 4', credit: 'Raptoli · Vipin Tatad VIP', kind: 'reel', ratio: '9 / 16', duration: '0:40' },
]
