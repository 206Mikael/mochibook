/**
 * MochiBook Design Catalog:
 * Themes, Cover Colors/Patterns, Paper Styles, Moods, Photobox Templates,
 * Washi Tapes, Handcrafted SVG Stickers, and Ink Stamps.
 */

export const UI_THEMES = [
  { id: 'coquette', name: 'Coquette Pink', swatch: '#f48fb1' },
  { id: 'matcha', name: 'Matcha Cream', swatch: '#8ab878' },
  { id: 'lavender', name: 'Lavender Dream', swatch: '#a78bfa' },
  { id: 'peach', name: 'Peach Sorbet', swatch: '#f59e77' },
  { id: 'butter', name: 'Butter Cream', swatch: '#e7b854' },
];

export const COVER_COLORS = [
  { id: 'strawberry', name: 'Strawberry Milk', hex: '#f9b5cc', ribbon: '#e95f8f' },
  { id: 'rose', name: 'Rose Blush', hex: '#f48fb1', ribbon: '#c94a77' },
  { id: 'matcha', name: 'Matcha Latte', hex: '#bfd9ad', ribbon: '#6e9c5c' },
  { id: 'lavender', name: 'Lavender Mist', hex: '#cfc0f7', ribbon: '#8562d6' },
  { id: 'peach', name: 'Peach Cream', hex: '#ffcab0', ribbon: '#e07248' },
  { id: 'butter', name: 'Butter Yellow', hex: '#fae3a7', ribbon: '#cf922e' },
  { id: 'sky', name: 'Baby Sky', hex: '#b8ddf7', ribbon: '#5d98cc' },
  { id: 'mocha', name: 'Cozy Mocha', hex: '#d9c0ad', ribbon: '#9e7356' },
];

export const COVER_PATTERNS = [
  { id: 'gingham', name: 'Gingham' },
  { id: 'polkadot', name: 'Polkadot' },
  { id: 'ribbon', name: 'Coquette' },
  { id: 'floral', name: 'Floral' },
  { id: 'quilted', name: 'Quilted' },
  { id: 'stripes', name: 'Stripes' },
  { id: 'starry', name: 'Starry Y2K' },
  { id: 'solid', name: 'Matte Polos' },
];

export const COVER_ICONS = ['🎀', '🍓', '🧸', '🌸', '🦋', '🍰', '💌', '🌙', '🐱', '🍒', '✨', '🌷', '🍵'];

export const PAPER_STYLES = [
  { id: 'paper-cream', name: 'Krem Polos', previewBg: '#fffdf7' },
  { id: 'paper-lined', name: 'Bergaris', previewBg: 'repeating-linear-gradient(180deg, #fffdf9 0 6px, #e3d3dd 6px 7px)' },
  { id: 'paper-grid', name: 'Kotak-kotak', previewBg: 'linear-gradient(#e5d5e3 1px, transparent 1px) 0 0/8px 8px, linear-gradient(90deg, #e5d5e3 1px, transparent 1px) 0 0/8px 8px, #fffef9' },
  { id: 'paper-dots', name: 'Dot Grid', previewBg: 'radial-gradient(#cdb5c4 1px, transparent 1px) 0 0/7px 7px, #fffdf9' },
  { id: 'paper-floral', name: 'Floral Soft', previewBg: 'linear-gradient(135deg, #ffe8f0, #fff9fb)' },
];

export const MOODS = [
  { id: 'happy', emoji: '🌸', label: 'Happy' },
  { id: 'cozy', emoji: '🧸', label: 'Cozy' },
  { id: 'love', emoji: '💖', label: 'In Love' },
  { id: 'grateful', emoji: '✨', label: 'Grateful' },
  { id: 'sleepy', emoji: '🌙', label: 'Sleepy' },
  { id: 'chaotic', emoji: '🍓', label: 'Busy' },
  { id: 'sad', emoji: '🌧️', label: 'Mellow' },
];

export const FONT_FAMILIES = [
  { id: "'Quicksand', sans-serif", label: 'Quicksand (Cute)' },
  { id: "'Patrick Hand', cursive", label: 'Patrick Hand (Diary)' },
  { id: "'Caveat', cursive", label: 'Caveat (Handwriting)' },
  { id: "'Playfair Display', serif", label: 'Playfair (Estetik)' },
];

export const PHOTOBOX_TEMPLATES = [
  { id: 'polaroid', name: 'Polaroid Classic', maxPhotos: 1, defaultWidth: 195 },
  { id: 'strip4', name: 'Photobox 4-Cut', maxPhotos: 4, defaultWidth: 145 },
  { id: 'grid2x2', name: '2×2 Cute Grid', maxPhotos: 4, defaultWidth: 225 },
  { id: 'film', name: 'Film Roll', maxPhotos: 3, defaultWidth: 175 },
  { id: 'scallop', name: 'Scallop Lace', maxPhotos: 1, defaultWidth: 195 },
];

export const PHOTOBOX_FRAME_COLORS = [
  { id: '#ffffff', name: 'Putih Susu' },
  { id: '#ffe8f0', name: 'Pink Pastel' },
  { id: '#eef7e6', name: 'Matcha Soft' },
  { id: '#f1eaff', name: 'Lavender' },
  { id: '#fff4d6', name: 'Butter Cream' },
  { id: '#2f262b', name: 'Film Noir' },
];

export const WASHI_TAPES = [
  { id: 'tape-pink-gingham', name: 'Gingham Pink' },
  { id: 'tape-ribbon-pink', name: 'Pita Pink' },
  { id: 'tape-polka-cream', name: 'Polka Cream' },
  { id: 'tape-matcha-plaid', name: 'Matcha Plaid' },
  { id: 'tape-lavender-stars', name: 'Lavender Stars' },
  { id: 'tape-gold-dots', name: 'Gold Dots' },
  { id: 'tape-lace', name: 'Lace Trim' },
  { id: 'tape-clear', name: 'Transparan' },
];

export const TAPE_PLACEMENTS = [
  { id: 'top', name: 'Atas Tengah' },
  { id: 'corners', name: '2 Sudut Atas' },
  { id: 'sides', name: 'Kiri & Kanan' },
  { id: 'none', name: 'Tanpa Selotip' },
];

export const CASSETTE_COLORS = ['#ffd6e5', '#d9ebd0', '#e2d5fc', '#ffe0cc', '#fae6b1', '#cde7fa'];

export const DRAW_COLORS = [
  '#4a3440', '#ec6d98', '#f59e77', '#e7b854', '#7ca86b',
  '#7ba7e0', '#9c7ce3', '#c85a7c', '#a3775c', '#ffffff'
];

export const STAMP_INKS = [
  { id: '#d85784', name: 'Rose Ink' },
  { id: '#8b5e4b', name: 'Vintage Brown' },
  { id: '#7c5cbf', name: 'Lavender Ink' },
  { id: '#59874a', name: 'Matcha Ink' },
  { id: '#4d7fb5', name: 'Denim Blue' },
];

/**
 * Handcrafted Cute SVG Stickers
 */
export const STICKERS = [
  {
    id: 'coquette-bow',
    name: 'Coquette Bow',
    svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
      <path d="M48 48 C30 22, 8 28, 14 48 C18 62, 36 58, 48 50 Z" fill="#ff9ebb" stroke="#d85784" stroke-width="3.5" stroke-linejoin="round"/>
      <path d="M52 48 C70 22, 92 28, 86 48 C82 62, 64 58, 52 50 Z" fill="#ff9ebb" stroke="#d85784" stroke-width="3.5" stroke-linejoin="round"/>
      <path d="M45 52 C38 70, 26 80, 22 88 L35 83 L40 90 C44 76, 48 64, 49 54 Z" fill="#ffb8cf" stroke="#d85784" stroke-width="3.2" stroke-linejoin="round"/>
      <path d="M55 52 C62 70, 74 80, 78 88 L65 83 L60 90 C56 76, 52 64, 51 54 Z" fill="#ffb8cf" stroke="#d85784" stroke-width="3.2" stroke-linejoin="round"/>
      <circle cx="50" cy="49" r="9" fill="#ffd6e5" stroke="#d85784" stroke-width="3.5"/>
    </svg>`
  },
  {
    id: 'strawberry',
    name: 'Strawberry',
    svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
      <path d="M50 28 C72 28, 80 46, 72 68 C65 84, 56 90, 50 90 C44 90, 35 84, 28 68 C20 46, 28 28, 50 28 Z" fill="#ff7495" stroke="#c93b60" stroke-width="3.5"/>
      <path d="M34 30 C40 16, 48 18, 50 26 C52 18, 60 16, 66 30 C58 34, 54 32, 50 36 C46 32, 42 34, 34 30 Z" fill="#8bc977" stroke="#538a42" stroke-width="3"/>
      <circle cx="40" cy="48" r="2.5" fill="#fff5cc"/><circle cx="58" cy="48" r="2.5" fill="#fff5cc"/>
      <circle cx="50" cy="58" r="2.5" fill="#fff5cc"/><circle cx="38" cy="64" r="2.5" fill="#fff5cc"/>
      <circle cx="62" cy="64" r="2.5" fill="#fff5cc"/><circle cx="50" cy="74" r="2.5" fill="#fff5cc"/>
    </svg>`
  },
  {
    id: 'butterfly',
    name: 'Pink Butterfly',
    svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
      <path d="M48 48 C34 18, 10 20, 14 44 C17 58, 34 58, 48 52 Z" fill="#ffb8d9" stroke="#d65a92" stroke-width="3"/>
      <path d="M52 48 C66 18, 90 20, 86 44 C83 58, 66 58, 52 52 Z" fill="#ffb8d9" stroke="#d65a92" stroke-width="3"/>
      <path d="M48 54 C30 56, 20 74, 32 82 C42 88, 48 74, 49 60 Z" fill="#ffd9ec" stroke="#d65a92" stroke-width="3"/>
      <path d="M52 54 C70 56, 80 74, 68 82 C58 88, 52 74, 51 60 Z" fill="#ffd9ec" stroke="#d65a92" stroke-width="3"/>
      <rect x="46.5" y="34" width="7" height="36" rx="4" fill="#6b4557"/>
      <path d="M48 35 C44 24, 38 22, 36 25 M52 35 C56 24, 62 22, 64 25" stroke="#6b4557" stroke-width="2.5" fill="none" stroke-linecap="round"/>
    </svg>`
  },
  {
    id: 'kitty',
    name: 'Cute Cat',
    svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
      <path d="M24 44 L22 18 L42 32 C47 30, 53 30, 58 32 L78 18 L76 44 C82 54, 82 76, 68 84 C56 90, 44 90, 32 84 C18 76, 18 54, 24 44 Z" fill="#fff8f0" stroke="#785864" stroke-width="3.5" stroke-linejoin="round"/>
      <polygon points="27,36 27,24 37,31" fill="#ffb6cc"/><polygon points="73,36 73,24 63,31" fill="#ffb6cc"/>
      <circle cx="38" cy="56" r="4" fill="#4a3440"/><circle cx="62" cy="56" r="4" fill="#4a3440"/>
      <ellipse cx="30" cy="64" rx="5" ry="3" fill="#ffb6cc"/><ellipse cx="70" cy="64" rx="5" ry="3" fill="#ffb6cc"/>
      <path d="M46 62 Q50 66 54 62" stroke="#785864" stroke-width="2.8" fill="none" stroke-linecap="round"/>
    </svg>`
  },
  {
    id: 'daisy',
    name: 'Daisy Flower',
    svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
      <g fill="#ffffff" stroke="#e2b8c8" stroke-width="2.5">
        <ellipse cx="50" cy="24" rx="11" ry="18"/>
        <ellipse cx="50" cy="76" rx="11" ry="18"/>
        <ellipse cx="24" cy="50" rx="18" ry="11"/>
        <ellipse cx="76" cy="50" rx="18" ry="11"/>
        <ellipse cx="32" cy="32" rx="11" ry="17" transform="rotate(-45 32 32)"/>
        <ellipse cx="68" cy="32" rx="11" ry="17" transform="rotate(45 68 32)"/>
        <ellipse cx="32" cy="68" rx="11" ry="17" transform="rotate(45 32 68)"/>
        <ellipse cx="68" cy="68" rx="11" ry="17" transform="rotate(-45 68 68)"/>
      </g>
      <circle cx="50" cy="50" r="15" fill="#ffe07d" stroke="#dfa73b" stroke-width="3"/>
    </svg>`
  },
  {
    id: 'sparkles',
    name: 'Sparkles',
    svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
      <path d="M44 14 Q46 42 74 44 Q46 46 44 74 Q42 46 14 44 Q42 42 44 14 Z" fill="#ffe28a" stroke="#dfa636" stroke-width="3" stroke-linejoin="round"/>
      <path d="M76 58 Q77 70 89 71 Q77 72 76 84 Q75 72 63 71 Q75 70 76 58 Z" fill="#ffb8d0" stroke="#e06794" stroke-width="2.5" stroke-linejoin="round"/>
      <circle cx="24" cy="74" r="5" fill="#d3bfff" stroke="#9674e0" stroke-width="2"/>
    </svg>`
  },
  {
    id: 'love-letter',
    name: 'Love Letter',
    svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
      <rect x="12" y="24" width="76" height="54" rx="10" fill="#fff7fa" stroke="#e27a9d" stroke-width="3.5"/>
      <path d="M14 28 L50 56 L86 28" fill="none" stroke="#e27a9d" stroke-width="3.5" stroke-linejoin="round"/>
      <path d="M50 47 C50 43, 55 41, 58 44 C61 47, 58 53, 50 58 C42 53, 39 47, 42 44 C45 41, 50 43, 50 47 Z" fill="#ff6b98"/>
    </svg>`
  },
  {
    id: 'matcha-cup',
    name: 'Matcha Latte',
    svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
      <path d="M26 36 L74 36 L68 84 C67 88, 63 90, 58 90 L42 90 C37 90, 33 88, 32 84 Z" fill="#c8e2b5" stroke="#6c9458" stroke-width="3.5"/>
      <path d="M28 52 L72 52 L68 84 L32 84 Z" fill="#9bc582"/>
      <rect x="22" y="28" width="56" height="10" rx="5" fill="#fff8f0" stroke="#6c9458" stroke-width="3"/>
      <path d="M54 12 L50 32" stroke="#ec6d98" stroke-width="5" stroke-linecap="round"/>
      <circle cx="43" cy="64" r="3" fill="#4a3440"/><circle cx="57" cy="64" r="3" fill="#4a3440"/>
      <path d="M47 69 Q50 72 53 69" stroke="#4a3440" stroke-width="2.5" fill="none" stroke-linecap="round"/>
    </svg>`
  },
  {
    id: 'cherry',
    name: 'Sweet Cherry',
    svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
      <path d="M36 62 C38 38, 52 24, 62 18 M68 66 C66 42, 62 28, 62 18" stroke="#6d9c54" stroke-width="3.5" fill="none" stroke-linecap="round"/>
      <path d="M62 20 C76 14, 84 22, 78 32 C70 34, 64 28, 62 20 Z" fill="#96cc78" stroke="#5d8c45" stroke-width="2.5"/>
      <circle cx="34" cy="70" r="16" fill="#ff5c7c" stroke="#c43352" stroke-width="3.5"/>
      <circle cx="66" cy="74" r="16" fill="#ff5c7c" stroke="#c43352" stroke-width="3.5"/>
      <circle cx="29" cy="64" r="4" fill="#ffd6e0"/><circle cx="61" cy="68" r="4" fill="#ffd6e0"/>
    </svg>`
  },
  {
    id: 'cloud',
    name: 'Dreamy Cloud',
    svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
      <path d="M26 72 H74 C84 72, 90 64, 88 55 C86 47, 79 42, 71 43 C68 30, 55 24, 44 29 C35 33, 31 41, 31 46 C20 46, 12 53, 13 62 C14 68, 19 72, 26 72 Z" fill="#ffffff" stroke="#a5c4e8" stroke-width="3.5"/>
      <circle cx="42" cy="56" r="3" fill="#546b87"/><circle cx="58" cy="56" r="3" fill="#546b87"/>
      <ellipse cx="36" cy="61" rx="4" ry="2.2" fill="#ffc4d6"/><ellipse cx="64" cy="61" rx="4" ry="2.2" fill="#ffc4d6"/>
      <path d="M47 60 Q50 63 53 60" stroke="#546b87" stroke-width="2.5" fill="none" stroke-linecap="round"/>
    </svg>`
  },
  {
    id: 'teddy',
    name: 'Teddy Bear',
    svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
      <circle cx="26" cy="30" r="13" fill="#d9a882" stroke="#8a5e3e" stroke-width="3.5"/>
      <circle cx="74" cy="30" r="13" fill="#d9a882" stroke="#8a5e3e" stroke-width="3.5"/>
      <circle cx="26" cy="30" r="6" fill="#f5d2b8"/><circle cx="74" cy="30" r="6" fill="#f5d2b8"/>
      <circle cx="50" cy="56" r="30" fill="#e3b692" stroke="#8a5e3e" stroke-width="3.5"/>
      <ellipse cx="50" cy="64" rx="13" ry="10" fill="#fff1e3"/>
      <circle cx="38" cy="51" r="3.5" fill="#4a3440"/><circle cx="62" cy="51" r="3.5" fill="#4a3440"/>
      <ellipse cx="50" cy="60" rx="4.5" ry="3" fill="#6b4430"/>
      <ellipse cx="31" cy="60" rx="4.5" ry="2.5" fill="#f7a8be"/><ellipse cx="69" cy="60" rx="4.5" ry="2.5" fill="#f7a8be"/>
    </svg>`
  },
  {
    id: 'heart-ribbon',
    name: 'Ribbon Heart',
    svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
      <path d="M50 84 C20 64, 12 46, 18 32 C24 18, 42 18, 50 32 C58 18, 76 18, 82 32 C88 46, 80 64, 50 84 Z" fill="#ff8fb6" stroke="#d64b7b" stroke-width="3.5"/>
      <circle cx="36" cy="38" r="5" fill="#ffd9e8" opacity="0.8"/>
    </svg>`
  },
];

/**
 * Vintage / Cute Rubber Ink Stamps (color customizable)
 */
export const STAMPS = [
  { id: 'dear-diary', label: 'DEAR DIARY', sub: '♡ SECRET PAGES ♡', shape: 'oval' },
  { id: 'core-memory', label: 'CORE MEMORY', sub: '★ SAVED FOREVER ★', shape: 'rect' },
  { id: 'loved', label: 'LOVED ♡', sub: '100% SWEET', shape: 'circle' },
  { id: 'air-mail', label: 'PAR AVION', sub: 'MOCHI POST ✉', shape: 'postage' },
  { id: 'best-day', label: 'BEST DAY EVER', sub: '✦ SPARKLE ✦', shape: 'rect' },
  { id: 'approved', label: 'CUTE MOMENT', sub: 'CHECKED ✓', shape: 'circle' },
];

export function buildStampSvg(stampId, color = '#d85784', dateStr = '') {
  const s = STAMPS.find((x) => x.id === stampId) || STAMPS[0];
  const subText = dateStr || s.sub;
  if (s.shape === 'circle') {
    return `<svg viewBox="0 0 130 130" xmlns="http://www.w3.org/2000/svg">
      <circle cx="65" cy="65" r="56" fill="none" stroke="${color}" stroke-width="3.5" stroke-dasharray="6 2"/>
      <circle cx="65" cy="65" r="47" fill="none" stroke="${color}" stroke-width="1.8"/>
      <text x="65" y="61" text-anchor="middle" fill="${color}" font-family="Quicksand, sans-serif" font-weight="800" font-size="14" letter-spacing="1">${s.label}</text>
      <text x="65" y="80" text-anchor="middle" fill="${color}" font-family="Quicksand, sans-serif" font-weight="700" font-size="9.5" letter-spacing="1.2">${subText}</text>
    </svg>`;
  }
  if (s.shape === 'oval') {
    return `<svg viewBox="0 0 160 100" xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="80" cy="50" rx="72" ry="40" fill="none" stroke="${color}" stroke-width="3.2"/>
      <ellipse cx="80" cy="50" rx="64" ry="33" fill="none" stroke="${color}" stroke-width="1.5" stroke-dasharray="4 3"/>
      <text x="80" y="48" text-anchor="middle" fill="${color}" font-family="Playfair Display, serif" font-weight="700" font-size="16" letter-spacing="1.5">${s.label}</text>
      <text x="80" y="66" text-anchor="middle" fill="${color}" font-family="Quicksand, sans-serif" font-weight="700" font-size="9" letter-spacing="1">${subText}</text>
    </svg>`;
  }
  if (s.shape === 'postage') {
    return `<svg viewBox="0 0 160 100" xmlns="http://www.w3.org/2000/svg">
      <rect x="8" y="8" width="144" height="84" rx="6" fill="none" stroke="${color}" stroke-width="3" stroke-dasharray="5 3"/>
      <rect x="16" y="16" width="128" height="68" rx="4" fill="none" stroke="${color}" stroke-width="1.5"/>
      <text x="80" y="46" text-anchor="middle" fill="${color}" font-family="Quicksand, sans-serif" font-weight="800" font-size="16" letter-spacing="2">${s.label}</text>
      <line x1="30" y1="56" x2="130" y2="56" stroke="${color}" stroke-width="1.5"/>
      <text x="80" y="72" text-anchor="middle" fill="${color}" font-family="Quicksand, sans-serif" font-weight="700" font-size="10" letter-spacing="1.5">${subText}</text>
    </svg>`;
  }
  return `<svg viewBox="0 0 170 86" xmlns="http://www.w3.org/2000/svg">
    <rect x="6" y="8" width="158" height="70" rx="12" fill="none" stroke="${color}" stroke-width="3.5"/>
    <rect x="13" y="15" width="144" height="56" rx="8" fill="none" stroke="${color}" stroke-width="1.5" stroke-dasharray="4 2"/>
    <text x="85" y="42" text-anchor="middle" fill="${color}" font-family="Quicksand, sans-serif" font-weight="800" font-size="15" letter-spacing="1.4">${s.label}</text>
    <text x="85" y="59" text-anchor="middle" fill="${color}" font-family="Quicksand, sans-serif" font-weight="700" font-size="9.5" letter-spacing="1.2">${subText}</text>
  </svg>`;
}

/**
 * Generates cute pastel demo photos (SVG data URLs) so users can test Photobox immediately
 */
export function generateDemoPhotoDataUrl(variant = 0) {
  const palettes = [
    { bg1: '#ffd6e5', bg2: '#fff2cc', emoji: '🍓', label: 'sweet day' },
    { bg1: '#d9ebd0', bg2: '#fff8e6', emoji: '🍵', label: 'matcha time' },
    { bg1: '#e2d5fc', bg2: '#ffe4f2', emoji: '🦋', label: 'dreamy vibe' },
    { bg1: '#ffdcc9', bg2: '#fff3e6', emoji: '🧸', label: 'cozy afternoon' },
  ];
  const p = palettes[variant % palettes.length];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${p.bg1}"/><stop offset="100%" stop-color="${p.bg2}"/></linearGradient></defs>
    <rect width="400" height="400" fill="url(#g)"/>
    <circle cx="200" cy="180" r="95" fill="rgba(255,255,255,0.55)"/>
    <text x="200" y="210" text-anchor="middle" font-size="105">${p.emoji}</text>
    <text x="200" y="330" text-anchor="middle" font-family="Quicksand, sans-serif" font-weight="700" font-size="28" fill="#6b4b5a">${p.label}</text>
  </svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}
