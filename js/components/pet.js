/**
 * MochiBook Pet Streak Engine:
 * - 5 Cute 2D SVG Pets (Mochi, Boba, Pudding, Lumi, Kiki)
 * - 5 Growth Stages with distinct size & accessories (Bayi -> Balita -> Anak-anak -> Remaja -> Dewasa)
 * - 5 Activity Animations (idle, happy, eat, sleep, write)
 * - Auto-streak tracking & Interactive Pet Sanctuary Modal
 */
import { setSetting } from '../db.js';
import { appState, escapeHtml, openModal, showToast } from '../state.js';

export const PET_SPECIES = [
  {
    id: 'mochi',
    name: 'Mochi',
    species: 'Kucing Strawberry',
    desc: 'Kucing putih gembul bertelinga pink, suka purring saat kamu menulis diary.',
    body: '#fff8f5',
    stroke: '#7c5868',
    earInner: '#ffb6ce',
    accent: '#ff8fb6',
    belly: '#fff0f5',
    cheek: '#ffaec9',
  },
  {
    id: 'boba',
    name: 'Boba',
    species: 'Kelinci Lop Pastel',
    desc: 'Kelinci bertelinga panjang jatuh yang memantul lucu setiap streak naik.',
    body: '#fff5fb',
    stroke: '#7d5a75',
    earInner: '#ffc4dd',
    accent: '#d9a7f5',
    belly: '#ffffff',
    cheek: '#ffb2cf',
  },
  {
    id: 'pudding',
    name: 'Pudding',
    species: 'Beruang Madu Mini',
    desc: 'Beruang cokelat susu hangat yang cozy banget menemani cerita malam.',
    body: '#eac3a3',
    stroke: '#734f38',
    earInner: '#ffe3ca',
    accent: '#f5b858',
    belly: '#fff3e6',
    cheek: '#f59fae',
  },
  {
    id: 'lumi',
    name: 'Lumi',
    species: 'Puppy Awan Fluffy',
    desc: 'Anak anjing putih-peach selembut awan dengan ekor yang selalu bergoyang.',
    body: '#fff9f0',
    stroke: '#785b4e',
    earInner: '#ffd1b8',
    accent: '#ffab85',
    belly: '#ffffff',
    cheek: '#ffb3b8',
  },
  {
    id: 'kiki',
    name: 'Kiki',
    species: 'Bebek Butter Pastel',
    desc: 'Anak bebek kuning mentega super ceria dengan jambul mungil & sayap mini.',
    body: '#fff0a8',
    stroke: '#826733',
    earInner: '#ffd485',
    accent: '#ff9e6d',
    belly: '#fff9db',
    cheek: '#ffa8b5',
  },
];

export const GROWTH_STAGES = [
  {
    id: 'bayi',
    label: 'Bayi',
    badge: '🍼 Bayi',
    minDays: 0,
    maxDays: 2,
    streakLabel: 'Hari 1–2',
    scale: 0.56,
    accessory: 'pacifier',
    note: 'Ukuran mungil (0.56×) dengan dot pastel lucu & mata bulat berkilau.',
  },
  {
    id: 'balita',
    label: 'Balita',
    badge: '🌱 Balita',
    minDays: 3,
    maxDays: 6,
    streakLabel: 'Hari 3–6',
    scale: 0.70,
    accessory: 'sprout',
    note: 'Mulai membesar (0.70×), tumbuh tunas kecil imut & celemek pastel.',
  },
  {
    id: 'anak',
    label: 'Anak-anak',
    badge: '🎀 Anak-anak',
    minDays: 7,
    maxDays: 13,
    streakLabel: 'Hari 7–13',
    scale: 0.84,
    accessory: 'bow',
    note: 'Makin aktif & ceria (0.84×), memakai pita coquette cantik di kepala.',
  },
  {
    id: 'remaja',
    label: 'Remaja',
    badge: '⭐ Remaja',
    minDays: 14,
    maxDays: 29,
    streakLabel: 'Hari 14–29',
    scale: 0.98,
    accessory: 'beret',
    note: 'Stylish & percaya diri (0.98×), memakai topi baret pastel berpin bintang.',
  },
  {
    id: 'dewasa',
    label: 'Dewasa',
    badge: '👑 Dewasa',
    minDays: 30,
    maxDays: Infinity,
    streakLabel: 'Hari 30+',
    scale: 1.14,
    accessory: 'crown',
    note: 'Ukuran maksimal penuh pesona (1.14×), memakai mahkota emas + aura sparkle!',
  },
];

export const PET_ACTIVITIES = [
  { id: 'idle', label: '✨ Santai' },
  { id: 'happy', label: '💖 Senang' },
  { id: 'eat', label: '🍓 Makan' },
  { id: 'sleep', label: '🌙 Tidur' },
  { id: 'write', label: '📝 Nulis' },
];

export function getTodayStr() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getYesterdayStr() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getDefaultPetState() {
  return {
    petId: 'mochi',
    customName: 'Mochi',
    streakDays: 1,
    bestStreak: 1,
    lastActiveDate: getTodayStr(),
    totalMeals: 0,
  };
}

export function getPetSpecies(petId) {
  return PET_SPECIES.find((p) => p.id === petId) || PET_SPECIES[0];
}

export function getStageForStreak(days = 1) {
  const d = Math.max(0, Number(days) || 0);
  for (let i = GROWTH_STAGES.length - 1; i >= 0; i--) {
    if (d >= GROWTH_STAGES[i].minDays) return GROWTH_STAGES[i];
  }
  return GROWTH_STAGES[0];
}

export function getNextStageInfo(days = 1) {
  const cur = getStageForStreak(days);
  const idx = GROWTH_STAGES.findIndex((s) => s.id === cur.id);
  const next = GROWTH_STAGES[idx + 1] || null;
  if (!next) {
    return { current: cur, next: null, pct: 100, text: 'Tahap Maksimal 👑' };
  }
  const span = Math.max(1, next.minDays - Math.max(1, cur.minDays));
  const done = Math.max(0, days - Math.max(1, cur.minDays));
  const pct = Math.min(100, Math.max(8, Math.round((done / span) * 100)));
  const remain = Math.max(1, next.minDays - days);
  return {
    current: cur,
    next,
    pct,
    text: `${remain} hari lagi → ${next.label}`,
  };
}

/**
 * Called whenever the user writes/saves in their journal.
 * Increments streak once per new consecutive day and notifies if pet grows!
 */
export async function recordJournalActivity() {
  const pet = appState.pet || getDefaultPetState();
  const today = getTodayStr();
  const yesterday = getYesterdayStr();

  if (pet.lastActiveDate === today) {
    return false;
  }

  const prevStage = getStageForStreak(pet.streakDays);
  if (pet.lastActiveDate === yesterday) {
    pet.streakDays = (pet.streakDays || 0) + 1;
  } else {
    pet.streakDays = 1;
  }
  pet.lastActiveDate = today;
  pet.bestStreak = Math.max(pet.bestStreak || 1, pet.streakDays);

  appState.pet = pet;
  await setSetting('petState', pet);

  const newStage = getStageForStreak(pet.streakDays);
  if (newStage.id !== prevStage.id) {
    showToast(`🎉 Yeay! ${pet.customName} tumbuh jadi ${newStage.label} (Streak ${pet.streakDays} hari)!`);
  } else {
    showToast(`🔥 Streak ${pet.streakDays} hari! ${pet.customName} senang banget!`);
  }
  return true;
}

/**
 * Builds crisp 2D animated SVG for any pet, growth stage, activity, and base display size
 */
export function buildPetSvg(pet, stage, animId = 'idle', baseSizePx = 110) {
  const isSleep = animId === 'sleep';
  const isHappy = animId === 'happy';
  const isEat = animId === 'eat';
  const isWrite = animId === 'write';
  const isBaby = stage.id === 'bayi';

  const renderedPx = Math.round(baseSizePx * stage.scale);

  let earsBack = '';
  let earsFront = '';
  let tail = '';
  let beakOrNose = '';

  if (pet.id === 'mochi') {
    earsBack = `
      <g class="pet-ear-l">
        <path d="M56 76 L46 36 L82 58 Z" fill="${pet.body}" stroke="${pet.stroke}" stroke-width="3.5" stroke-linejoin="round"/>
        <path d="M57 68 L52 46 L73 59 Z" fill="${pet.earInner}"/>
      </g>
      <g class="pet-ear-r">
        <path d="M144 76 L154 36 L118 58 Z" fill="${pet.body}" stroke="${pet.stroke}" stroke-width="3.5" stroke-linejoin="round"/>
        <path d="M143 68 L148 46 L127 59 Z" fill="${pet.earInner}"/>
      </g>`;
    tail = `<path class="pet-tail" d="M144 146 C168 142, 176 118, 162 110 C152 104, 146 116, 152 124" fill="none" stroke="${pet.stroke}" stroke-width="7" stroke-linecap="round"/>
            <path class="pet-tail" d="M144 146 C168 142, 176 118, 162 110 C152 104, 146 116, 152 124" fill="none" stroke="${pet.body}" stroke-width="3.2" stroke-linecap="round"/>`;
    beakOrNose = `
      <polygon points="96,108 104,108 100,113" fill="#ff8fb6"/>
      <path d="M92 115 Q96 120 100 114 Q104 120 108 115" fill="none" stroke="${pet.stroke}" stroke-width="2.6" stroke-linecap="round"/>`;
  } else if (pet.id === 'boba') {
    earsFront = `
      <g class="pet-ear-l">
        <ellipse cx="48" cy="96" rx="14" ry="34" transform="rotate(14 48 96)" fill="${pet.body}" stroke="${pet.stroke}" stroke-width="3.5"/>
        <ellipse cx="48" cy="98" rx="7" ry="22" transform="rotate(14 48 98)" fill="${pet.earInner}"/>
      </g>
      <g class="pet-ear-r">
        <ellipse cx="152" cy="96" rx="14" ry="34" transform="rotate(-14 152 96)" fill="${pet.body}" stroke="${pet.stroke}" stroke-width="3.5"/>
        <ellipse cx="152" cy="98" rx="7" ry="22" transform="rotate(-14 152 98)" fill="${pet.earInner}"/>
      </g>`;
    tail = `<circle class="pet-tail" cx="150" cy="146" r="11" fill="#ffffff" stroke="${pet.stroke}" stroke-width="3"/>`;
    beakOrNose = `
      <ellipse cx="100" cy="109" rx="4" ry="3" fill="#ff8fb6"/>
      <path d="M93 115 Q100 121 107 115" fill="none" stroke="${pet.stroke}" stroke-width="2.6" stroke-linecap="round"/>`;
  } else if (pet.id === 'pudding') {
    earsBack = `
      <g class="pet-ear-l">
        <circle cx="58" cy="60" r="17" fill="${pet.body}" stroke="${pet.stroke}" stroke-width="3.5"/>
        <circle cx="58" cy="60" r="9" fill="${pet.earInner}"/>
      </g>
      <g class="pet-ear-r">
        <circle cx="142" cy="60" r="17" fill="${pet.body}" stroke="${pet.stroke}" stroke-width="3.5"/>
        <circle cx="142" cy="60" r="9" fill="${pet.earInner}"/>
      </g>`;
    tail = `<circle class="pet-tail" cx="148" cy="148" r="9" fill="${pet.body}" stroke="${pet.stroke}" stroke-width="3"/>`;
    beakOrNose = `
      <ellipse cx="100" cy="112" rx="16" ry="12" fill="${pet.belly}"/>
      <ellipse cx="100" cy="107" rx="5.5" ry="4" fill="${pet.stroke}"/>
      <path d="M94 114 Q100 119 106 114" fill="none" stroke="${pet.stroke}" stroke-width="2.5" stroke-linecap="round"/>`;
  } else if (pet.id === 'lumi') {
    earsBack = `
      <g class="pet-ear-l">
        <path d="M54 68 C34 74, 34 106, 52 106 C60 106, 62 88, 62 76 Z" fill="${pet.earInner}" stroke="${pet.stroke}" stroke-width="3.5"/>
      </g>
      <g class="pet-ear-r">
        <path d="M146 68 C166 74, 166 106, 148 106 C140 106, 138 88, 138 76 Z" fill="${pet.earInner}" stroke="${pet.stroke}" stroke-width="3.5"/>
      </g>`;
    tail = `<path class="pet-tail" d="M145 144 Q166 130 160 116" fill="none" stroke="${pet.stroke}" stroke-width="8" stroke-linecap="round"/>
            <path class="pet-tail" d="M145 144 Q166 130 160 116" fill="none" stroke="${pet.body}" stroke-width="3.8" stroke-linecap="round"/>`;
    beakOrNose = `
      <ellipse cx="100" cy="108" rx="5" ry="3.5" fill="${pet.stroke}"/>
      <path d="M93 114 Q96.5 119 100 113 Q103.5 119 107 114" fill="none" stroke="${pet.stroke}" stroke-width="2.5" stroke-linecap="round"/>`;
  } else {
    earsBack = `<path d="M94 52 Q98 34 104 48 Q112 36 110 54" fill="${pet.body}" stroke="${pet.stroke}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>`;
    tail = `<path class="pet-tail" d="M142 146 Q160 140 156 130 Q146 134 142 140" fill="${pet.body}" stroke="${pet.stroke}" stroke-width="3"/>`;
    beakOrNose = `<ellipse cx="100" cy="111" rx="10" ry="6.5" fill="#ff9f5a" stroke="${pet.stroke}" stroke-width="2.6"/>`;
  }

  let eyesHtml = '';
  if (isSleep) {
    eyesHtml = `
      <path d="M72 103 Q80 110 88 103" fill="none" stroke="${pet.stroke}" stroke-width="3.2" stroke-linecap="round"/>
      <path d="M112 103 Q120 110 128 103" fill="none" stroke="${pet.stroke}" stroke-width="3.2" stroke-linecap="round"/>`;
  } else if (isHappy) {
    eyesHtml = `
      <path d="M72 104 Q80 95 88 104" fill="none" stroke="${pet.stroke}" stroke-width="3.4" stroke-linecap="round"/>
      <path d="M112 104 Q120 95 128 104" fill="none" stroke="${pet.stroke}" stroke-width="3.4" stroke-linecap="round"/>`;
  } else {
    const eyeR = isBaby ? 7.2 : 6.2;
    eyesHtml = `
      <g class="pet-eyes-open">
        <circle cx="80" cy="102" r="${eyeR}" fill="${pet.stroke}"/>
        <circle cx="120" cy="102" r="${eyeR}" fill="${pet.stroke}"/>
        <circle cx="77.5" cy="99.5" r="2.4" fill="#ffffff"/>
        <circle cx="117.5" cy="99.5" r="2.4" fill="#ffffff"/>
        <circle cx="82" cy="104.5" r="1.2" fill="#ffffff"/>
        <circle cx="122" cy="104.5" r="1.2" fill="#ffffff"/>
      </g>`;
  }

  let accessoryHtml = '';
  if (stage.accessory === 'pacifier') {
    accessoryHtml = `
      <circle cx="100" cy="117" r="7.5" fill="#ffd6e5" stroke="${pet.stroke}" stroke-width="2.4"/>
      <circle cx="100" cy="117" r="3" fill="#ff8fb6"/>`;
  } else if (stage.accessory === 'sprout') {
    accessoryHtml = `
      <path d="M100 54 Q100 40 94 34" fill="none" stroke="#6aa657" stroke-width="3" stroke-linecap="round"/>
      <ellipse cx="89" cy="36" rx="8" ry="4.5" transform="rotate(-24 89 36)" fill="#96d47d" stroke="#538a42" stroke-width="2"/>
      <ellipse cx="107" cy="39" rx="7" ry="4" transform="rotate(24 107 39)" fill="#96d47d" stroke="#538a42" stroke-width="2"/>
      <path d="M80 128 Q100 144 120 128 L114 146 Q100 152 86 146 Z" fill="#fff0f6" stroke="#ec8eb0" stroke-width="2.2"/>`;
  } else if (stage.accessory === 'bow') {
    accessoryHtml = `
      <g transform="translate(100, 52)">
        <path d="M-2 0 C-18 -14, -26 4, -14 10 C-6 12, -2 6, -2 2 Z" fill="#ff96ba" stroke="#c94b78" stroke-width="2.4"/>
        <path d="M2 0 C18 -14, 26 4, 14 10 C6 12, 2 6, 2 2 Z" fill="#ff96ba" stroke="#c94b78" stroke-width="2.4"/>
        <circle cx="0" cy="2" r="5" fill="#ffd6e5" stroke="#c94b78" stroke-width="2.4"/>
      </g>`;
  } else if (stage.accessory === 'beret') {
    accessoryHtml = `
      <g transform="translate(100, 48) rotate(-8)">
        <ellipse cx="0" cy="4" rx="30" ry="12" fill="#f7b2cc" stroke="#b8547a" stroke-width="2.6"/>
        <path d="M-2 -8 L2 -14" stroke="#b8547a" stroke-width="3" stroke-linecap="round"/>
        <polygon points="14,0 16,5 21,5 17,8 18,13 14,10 10,13 11,8 7,5 12,5" fill="#ffe07d" stroke="#c9922b" stroke-width="1.4"/>
      </g>`;
  } else if (stage.accessory === 'crown') {
    accessoryHtml = `
      <g transform="translate(100, 46)">
        <path d="M-22 10 L-18 -8 L-7 2 L0 -12 L7 2 L18 -8 L22 10 Z" fill="#ffe285" stroke="#c78e28" stroke-width="2.6" stroke-linejoin="round"/>
        <circle cx="0" cy="-12" r="3.5" fill="#ff8fb6"/>
        <circle cx="-18" cy="-8" r="3" fill="#b7e0a8"/>
        <circle cx="18" cy="-8" r="3" fill="#d3bfff"/>
      </g>`;
  }

  let activityProps = '';
  if (isEat) {
    activityProps = `
      <g transform="translate(100, 140)">
        <path d="M-16 6 L16 6 L12 -10 L-12 -10 Z" fill="#fff7fa" stroke="${pet.stroke}" stroke-width="2.4" stroke-linejoin="round"/>
        <path d="M-14 -10 Q0 -16 14 -10" fill="#ffb8d0" stroke="${pet.stroke}" stroke-width="2.2"/>
        <circle cx="0" cy="-16" r="5.5" fill="#ff6488" stroke="#c43458" stroke-width="2"/>
      </g>
      <text x="150" y="72" font-size="18" class="fx-float-1">🍓</text>
      <text x="34" y="84" font-size="14" class="fx-float-2">✨</text>`;
  } else if (isSleep) {
    activityProps = `
      <text x="138" y="64" font-size="18" font-weight="800" fill="#9c7ce3" class="fx-float-1">Z</text>
      <text x="154" y="48" font-size="14" font-weight="800" fill="#ec6d98" class="fx-float-2">z</text>
      <text x="164" y="36" font-size="12" font-weight="800" fill="#9c7ce3" class="fx-float-3">z</text>`;
  } else if (isHappy) {
    activityProps = `
      <text x="32" y="66" font-size="18" class="fx-float-1">💖</text>
      <text x="150" y="60" font-size="18" class="fx-float-2">✨</text>
      <text x="92" y="28" font-size="15" class="fx-float-3">🌸</text>`;
  } else if (isWrite) {
    activityProps = `
      <g transform="translate(100, 146)">
        <rect x="-22" y="-12" width="44" height="26" rx="4" fill="#fffdf8" stroke="${pet.stroke}" stroke-width="2.4"/>
        <line x1="0" y1="-12" x2="0" y2="14" stroke="#ebb4c8" stroke-width="2"/>
        <line x1="-16" y1="-4" x2="-5" y2="-4" stroke="#d8b8c6" stroke-width="2"/>
        <line x1="-16" y1="3" x2="-5" y2="3" stroke="#d8b8c6" stroke-width="2"/>
        <line x1="5" y1="-4" x2="16" y2="-4" stroke="#d8b8c6" stroke-width="2"/>
        <path d="M16 -2 L30 -18" stroke="#ec6d98" stroke-width="4.5" stroke-linecap="round"/>
        <path d="M15 -1 L13 2" stroke="${pet.stroke}" stroke-width="2.5" stroke-linecap="round"/>
      </g>
      <text x="148" y="68" font-size="16" class="fx-float-1">✏️</text>
      <text x="36" y="74" font-size="14" class="fx-float-2">💭</text>`;
  }

  const auraHtml =
    stage.id === 'dewasa'
      ? `<circle class="adult-aura" cx="100" cy="112" r="76" fill="none" stroke="#ffd885" stroke-width="3" stroke-dasharray="6 8"/>`
      : '';

  return `
    <svg viewBox="0 0 200 190" width="${renderedPx}" height="${Math.round(renderedPx * 0.95)}" class="pet-svg anim-${animId}" xmlns="http://www.w3.org/2000/svg" style="overflow:visible;">
      <ellipse class="pet-shadow" cx="100" cy="175" rx="46" ry="9" fill="#8c6d7d" opacity="0.22"/>
      ${auraHtml}
      <g class="pet-rig">
        ${tail}
        ${earsBack}
        <path d="M48 118 C46 72, 66 52, 100 52 C134 52, 154 72, 152 118 C151 154, 132 170, 100 170 C68 170, 49 154, 48 118 Z"
              fill="${pet.body}" stroke="${pet.stroke}" stroke-width="3.6" stroke-linejoin="round"/>
        <ellipse cx="100" cy="144" rx="28" ry="18" fill="${pet.belly}" opacity="0.9"/>
        ${earsFront}
        <ellipse cx="64" cy="114" rx="9" ry="5.5" fill="${pet.cheek}" opacity="0.72"/>
        <ellipse cx="136" cy="114" rx="9" ry="5.5" fill="${pet.cheek}" opacity="0.72"/>
        ${eyesHtml}
        ${beakOrNose}
        <ellipse cx="68" cy="142" rx="10" ry="7.5" transform="rotate(-18 68 142)" fill="${pet.body}" stroke="${pet.stroke}" stroke-width="3"/>
        <ellipse cx="132" cy="142" rx="10" ry="7.5" transform="rotate(18 132 142)" fill="${pet.body}" stroke="${pet.stroke}" stroke-width="3"/>
        ${accessoryHtml}
        ${activityProps}
      </g>
    </svg>
  `;
}

/**
 * Builds the Bookshelf Pet Streak Corner Banner HTML
 */
export function buildShelfPetBannerHtml(animOverride = null) {
  const petState = appState.pet || getDefaultPetState();
  const species = getPetSpecies(petState.petId);
  const stage = getStageForStreak(petState.streakDays);
  const prog = getNextStageInfo(petState.streakDays);
  const anim = animOverride || appState.petAnim || 'idle';

  return `
    <section class="pet-streak-card" id="pet-streak-banner">
      <div class="pet-streak-left">
        <div class="pet-stage-bubble" id="pet-banner-avatar" title="Klik untuk buka Pet Studio">
          ${buildPetSvg(species, stage, anim, 96)}
        </div>
        <div class="pet-info-col">
          <div class="pet-title-row">
            <h3 class="pet-name-heading">${escapeHtml(petState.customName || species.name)}</h3>
            <span class="streak-fire-pill">🔥 ${petState.streakDays || 1} Hari Streak</span>
            <span class="stage-tag-pill">${stage.badge} (${stage.scale.toFixed(2)}×)</span>
          </div>
          <div style="font-size:0.8rem;color:var(--text-muted);font-weight:600;">
            ${species.species} • Rajin menulis setiap hari agar ${escapeHtml(petState.customName || species.name)} tumbuh besar!
          </div>
          <div class="pet-progress-wrap">
            <div class="pet-progress-bar">
              <div class="pet-progress-fill" style="width:${prog.pct}%"></div>
            </div>
            <span class="pet-progress-text">${prog.text}</span>
          </div>
        </div>
      </div>
      <div class="pet-streak-actions">
        <button class="btn btn-soft btn-sm" id="pet-btn-snack">🍓 Kasih Snack</button>
        <button class="btn btn-soft btn-sm" id="pet-btn-pat">💖 Elus</button>
        <button class="btn btn-primary btn-sm" id="pet-btn-studio">🐾 Pet Studio</button>
      </div>
    </section>
  `;
}

/**
 * Interactive Pet Sanctuary / Studio Modal
 * Switch pet species, rename, preview all 5 animations, compare all 5 growth stages, or simulate +1 streak day!
 */
export function openPetStudioModal(onUpdated) {
  const petState = appState.pet || getDefaultPetState();
  let draftPetId = petState.petId;
  let draftName = petState.customName || getPetSpecies(petState.petId).name;
  let activeAnim = 'idle';
  let previewStageId = getStageForStreak(petState.streakDays).id;

  openModal('<div id="ps-inner"></div>', (card, close) => {
    card.classList.add('pet-modal-card');

    const renderModalContent = () => {
      const species = getPetSpecies(draftPetId);
      const realStage = getStageForStreak(petState.streakDays);
      const shownStage = GROWTH_STAGES.find((s) => s.id === previewStageId) || realStage;
      const prog = getNextStageInfo(petState.streakDays);

      card.innerHTML = `
        <div class="modal-header">
          <h3 class="modal-title">🐾 Pet Streak Studio</h3>
          <button class="btn-icon" id="ps-close">✕</button>
        </div>

        <div class="pet-picker-row">
          ${PET_SPECIES.map(
            (p) => `
              <button type="button" class="pet-pick-card ${draftPetId === p.id ? 'active' : ''}" data-pick-pet="${p.id}">
                <div>${buildPetSvg(p, GROWTH_STAGES[2], 'idle', 50)}</div>
                <div style="font-size:0.78rem;font-weight:800;">${p.name}</div>
                <div style="font-size:0.68rem;color:var(--text-muted);line-height:1.2;">${p.species}</div>
              </button>
            `
          ).join('')}
        </div>

        <div class="pet-studio-top">
          <div class="pet-studio-room">
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;justify-content:center;">
              <span class="stage-tag-pill">${shownStage.badge} • ${shownStage.streakLabel}</span>
              <span style="font-size:0.74rem;font-weight:800;color:var(--text-muted);">Ukuran ${shownStage.scale.toFixed(2)}×</span>
            </div>
            <div class="pet-studio-stage-holder" id="ps-stage-holder">
              ${buildPetSvg(species, shownStage, activeAnim, 134)}
            </div>
            <div class="chip-grid" style="justify-content:center;">
              ${PET_ACTIVITIES.map(
                (a) => `<button type="button" class="choice-chip ${activeAnim === a.id ? 'active' : ''}" data-ps-anim="${a.id}">${a.label}</button>`
              ).join('')}
            </div>
          </div>

          <div style="display:flex;flex-direction:column;justify-content:space-between;gap:12px;">
            <div>
              <div class="form-group">
                <label class="form-label">Nama Pet Kesayanganmu</label>
                <input type="text" class="form-input" id="ps-name" value="${escapeHtml(draftName)}" maxlength="24" placeholder="beri nama lucu..." />
              </div>

              <div style="padding:12px;border-radius:14px;background:var(--bg-surface-soft);border:1.5px dashed var(--border-soft);margin-bottom:12px;">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
                  <span style="font-size:0.8rem;font-weight:800;">🔥 Streak Saat Ini: ${petState.streakDays} Hari</span>
                  <span style="font-size:0.74rem;font-weight:700;color:var(--text-muted);">Rekor: ${petState.bestStreak || petState.streakDays} hari</span>
                </div>
                <div class="pet-progress-bar" style="width:100%;margin-bottom:5px;">
                  <div class="pet-progress-fill" style="width:${prog.pct}%"></div>
                </div>
                <div style="font-size:0.74rem;font-weight:700;color:var(--text-muted);">${prog.text} • ${shownStage.note}</div>
              </div>

              <div style="display:flex;gap:6px;flex-wrap:wrap;">
                <button type="button" class="btn btn-soft btn-sm" id="ps-sim-day" title="Coba lihat pet membesar tanpa menunggu besok">✨ Tes +1 Hari Streak</button>
                <button type="button" class="btn btn-ghost btn-sm" id="ps-reset-streak" title="Reset streak ke Hari 1">↺ Reset Hari 1</button>
              </div>
            </div>
          </div>
        </div>

        <div style="margin-bottom:6px;font-size:0.76rem;font-weight:800;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.04em;">
          Perbandingan Ukuran 5 Tahap Pertumbuhan (Klik untuk Preview)
        </div>
        <div class="pet-lineup-grid">
          ${GROWTH_STAGES.map((st) => {
            const unlocked = (petState.streakDays || 1) >= st.minDays;
            const isShown = st.id === shownStage.id;
            return `
              <button type="button" class="pet-lineup-item ${unlocked ? 'unlocked' : 'locked'} ${isShown ? 'active' : ''}" data-ps-stage="${st.id}">
                <div>${buildPetSvg(species, st, isShown ? activeAnim : 'idle', 74)}</div>
                <div style="font-size:0.76rem;font-weight:800;">${st.label}</div>
                <div style="font-size:0.68rem;color:var(--text-muted);font-weight:700;">${st.streakLabel}</div>
              </button>
            `;
          }).join('')}
        </div>

        <div class="modal-footer">
          <button class="btn btn-soft btn-sm" id="ps-cancel">Tutup</button>
          <button class="btn btn-primary btn-sm" id="ps-save">🎀 Simpan Pet</button>
        </div>
      `;

      card.querySelector('#ps-close').onclick = close;
      card.querySelector('#ps-cancel').onclick = close;

      card.querySelector('#ps-name').oninput = (e) => {
        draftName = e.target.value;
      };

      card.querySelectorAll('[data-pick-pet]').forEach((btn) => {
        btn.onclick = () => {
          const oldDefault = getPetSpecies(draftPetId).name;
          draftPetId = btn.dataset.pickPet;
          if (!draftName.trim() || draftName === oldDefault) {
            draftName = getPetSpecies(draftPetId).name;
          }
          renderModalContent();
        };
      });

      card.querySelectorAll('[data-ps-anim]').forEach((btn) => {
        btn.onclick = () => {
          activeAnim = btn.dataset.psAnim;
          renderModalContent();
        };
      });

      card.querySelectorAll('[data-ps-stage]').forEach((btn) => {
        btn.onclick = () => {
          previewStageId = btn.dataset.psStage;
          renderModalContent();
        };
      });

      card.querySelector('#ps-sim-day').onclick = async () => {
        const prevSt = getStageForStreak(petState.streakDays);
        petState.streakDays = (petState.streakDays || 1) + 1;
        petState.bestStreak = Math.max(petState.bestStreak || 1, petState.streakDays);
        const nextSt = getStageForStreak(petState.streakDays);
        previewStageId = nextSt.id;
        activeAnim = nextSt.id !== prevSt.id ? 'happy' : 'eat';
        await setSetting('petState', petState);
        if (nextSt.id !== prevSt.id) {
          showToast(`🎉 ${draftName || species.name} naik tahap jadi ${nextSt.label}!`);
        }
        renderModalContent();
        if (onUpdated) onUpdated();
      };

      card.querySelector('#ps-reset-streak').onclick = async () => {
        petState.streakDays = 1;
        previewStageId = GROWTH_STAGES[0].id;
        activeAnim = 'idle';
        await setSetting('petState', petState);
        showToast('↺ Streak di-reset ke Hari 1 (Bayi)');
        renderModalContent();
        if (onUpdated) onUpdated();
      };

      card.querySelector('#ps-save').onclick = async () => {
        petState.petId = draftPetId;
        petState.customName = draftName.trim() || getPetSpecies(draftPetId).name;
        appState.pet = petState;
        await setSetting('petState', petState);
        showToast(`🐾 ${petState.customName} siap menemanimu journaling!`);
        close();
        if (onUpdated) onUpdated();
      };
    };

    renderModalContent();
  });
}
