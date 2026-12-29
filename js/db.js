/**
 * MochiBook IndexedDB Local Storage Layer
 * Stores journals (folders), pages, media blobs (photos/audio), and app settings locally.
 */
import {
  deleteJournalFromCloud,
  deletePageFromCloud,
  fetchMediaFromCloud,
  pushJournalToCloud,
  pushMediaToCloud,
  pushPageToCloud,
  pushSettingsToCloud,
  syncAllWithCloud,
} from './cloud.js';
import { generateDemoPhotoDataUrl } from './data.js';

const DB_NAME = 'MochiBookDB';
const DB_VERSION = 1;

let dbPromise = null;

export function openDB() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains('journals')) {
        db.createObjectStore('journals', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('pages')) {
        const pageStore = db.createObjectStore('pages', { keyPath: 'id' });
        pageStore.createIndex('journalId', 'journalId', { unique: false });
      }
      if (!db.objectStoreNames.contains('media')) {
        db.createObjectStore('media', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('settings')) {
        db.createObjectStore('settings', { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

function txRun(storeName, mode, fn) {
  return openDB().then(
    (db) =>
      new Promise((resolve, reject) => {
        const tx = db.transaction(storeName, mode);
        const store = tx.objectStore(storeName);
        const req = fn(store);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      })
  );
}

export function uid(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

// --- Settings ---
export async function getSetting(key, fallback = null) {
  const row = await txRun('settings', 'readonly', (s) => s.get(key));
  return row ? row.value : fallback;
}

export async function setSettingLocal(key, value) {
  return txRun('settings', 'readwrite', (s) => s.put({ key, value }));
}

export async function setSetting(key, value) {
  await setSettingLocal(key, value);
  if (key === 'theme') pushSettingsToCloud({ theme: value });
  else if (key === 'appPinHash') pushSettingsToCloud({ appPinHash: value });
  else if (key === 'petState') pushSettingsToCloud({ petState: value });
}

// --- Journals ---
export async function getAllJournals() {
  const list = await txRun('journals', 'readonly', (s) => s.getAll());
  return list.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
}

export async function saveJournalLocal(journal) {
  return txRun('journals', 'readwrite', (s) => s.put(journal));
}

export async function saveJournal(journal) {
  journal.updatedAt = Date.now();
  await saveJournalLocal(journal);
  pushJournalToCloud(journal);
}

export async function deleteJournal(journalId) {
  const pages = await getPagesByJournal(journalId);
  for (const p of pages) {
    await txRun('pages', 'readwrite', (s) => s.delete(p.id));
  }
  await txRun('journals', 'readwrite', (s) => s.delete(journalId));
  deleteJournalFromCloud(journalId);
}

// --- Pages ---
export async function getPagesByJournal(journalId) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('pages', 'readonly');
    const idx = tx.objectStore('pages').index('journalId');
    const req = idx.getAll(journalId);
    req.onsuccess = () => {
      const list = req.result || [];
      list.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
      resolve(list);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function savePageLocal(page) {
  return txRun('pages', 'readwrite', (s) => s.put(page));
}

export async function savePage(page) {
  page.updatedAt = Date.now();
  await savePageLocal(page);
  pushPageToCloud(page);
}

export async function deletePage(pageId) {
  await txRun('pages', 'readwrite', (s) => s.delete(pageId));
  deletePageFromCloud(pageId);
}

// --- Media Blobs (Photos & Audio) ---
export async function saveMedia(id, dataUrlOrBlob, mimeType = '') {
  await txRun('media', 'readwrite', (s) => s.put({ id, data: dataUrlOrBlob, mimeType, createdAt: Date.now() }));
  pushMediaToCloud(id, dataUrlOrBlob, mimeType);
}

export async function getMedia(id) {
  const local = await txRun('media', 'readonly', (s) => s.get(id));
  if (local && local.data) return local;
  const cloudBlob = await fetchMediaFromCloud(id);
  if (cloudBlob) {
    await txRun('media', 'readwrite', (s) => s.put({ id, data: cloudBlob, mimeType: cloudBlob.type || '', createdAt: Date.now() }));
    return { id, data: cloudBlob, mimeType: cloudBlob.type || '' };
  }
  return null;
}

export async function triggerFullCloudSync() {
  return syncAllWithCloud({
    getAllJournals,
    getPagesByJournal,
    saveJournalLocal,
    savePageLocal,
    getSetting,
    setSettingLocal,
  });
}

// --- Starter Data Seeding (First Launch) ---
export async function seedIfEmpty() {
  const existing = await getAllJournals();
  if (existing.length > 0) return existing;

  const today = new Date().toISOString().slice(0, 10);
  const j1Id = uid('book');
  const j2Id = uid('book');

  const book1 = {
    id: j1Id,
    title: 'My Cute Diary',
    subtitle: 'daily thoughts & memories',
    color: '#f9b5cc',
    ribbon: '#e95f8f',
    pattern: 'gingham',
    binding: 'hardcover',
    icon: '🎀',
    locked: false,
    createdAt: Date.now() - 10000,
    updatedAt: Date.now(),
  };

  const book2 = {
    id: j2Id,
    title: 'Matcha & Recipes',
    subtitle: 'cafe hopping notes',
    color: '#bfd9ad',
    ribbon: '#6e9c5c',
    pattern: 'polkadot',
    binding: 'spiral',
    icon: '🍵',
    locked: false,
    createdAt: Date.now() - 20000,
    updatedAt: Date.now() - 5000,
  };

  await saveJournal(book1);
  await saveJournal(book2);

  // Create 2 starter pages in My Cute Diary so Flipbook Preview looks magical immediately
  const page1 = {
    id: uid('page'),
    journalId: j1Id,
    order: 0,
    title: 'Hello, MochiBook! 🎀',
    date: today,
    mood: 'happy',
    paperStyle: 'paper-lined',
    contentHtml: `<p>Hari ini aku mulai menulis di <b>MochiBook</b>! ✨</p><p>Di sini aku bisa mengetik cerita sehari-hari dengan nyaman seperti di Google Docs, menempel foto ala <i>photobox</i> lengkap dengan selotip lucu, merekam voice note, menghias pakai stiker &amp; cap tinta, bahkan menggambar langsung di kertas!</p><p>Coba klik tombol <b>📖 Preview Buku</b> di kanan atas untuk melihat animasi membalik halaman bukunya ya~ 💕</p>`,
    items: [
      {
        id: uid('item'),
        type: 'photobox',
        template: 'polaroid',
        frameColor: '#ffffff',
        tapeStyle: 'tape-pink-gingham',
        tapePlacement: 'top',
        caption: 'sweetest day ♡',
        photos: [generateDemoPhotoDataUrl(0)],
        x: 375,
        y: 430,
        width: 195,
        rotation: 4,
        zIndex: 2,
      },
      {
        id: uid('item'),
        type: 'sticker',
        stickerId: 'coquette-bow',
        x: 495,
        y: 120,
        width: 82,
        rotation: 12,
        zIndex: 3,
      },
      {
        id: uid('item'),
        type: 'stamp',
        stampId: 'dear-diary',
        inkColor: '#d85784',
        x: 56,
        y: 520,
        width: 155,
        rotation: -8,
        zIndex: 2,
      },
    ],
    strokes: [],
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };

  const page2 = {
    id: uid('page'),
    journalId: j1Id,
    order: 1,
    title: 'Weekend Wishlist 🌸',
    date: today,
    mood: 'cozy',
    paperStyle: 'paper-grid',
    contentHtml: `<p>Hal-hal seru yang mau dilakukan akhir pekan ini:</p><ul><li>Beli es matcha latte &amp; strawberry shortcake 🍓</li><li>Foto photobox bareng sahabat 📸</li><li>Beresin meja belajar biar makin estetik ✨</li></ul>`,
    items: [
      {
        id: uid('item'),
        type: 'photobox',
        template: 'strip4',
        frameColor: '#ffe8f0',
        tapeStyle: 'tape-lavender-stars',
        tapePlacement: 'corners',
        caption: 'my aesthetic strip',
        photos: [generateDemoPhotoDataUrl(1), generateDemoPhotoDataUrl(2)],
        x: 410,
        y: 350,
        width: 150,
        rotation: -3,
        zIndex: 2,
      },
      {
        id: uid('item'),
        type: 'sticker',
        stickerId: 'sparkles',
        x: 72,
        y: 490,
        width: 78,
        rotation: -6,
        zIndex: 3,
      },
    ],
    strokes: [],
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };

  const page3 = {
    id: uid('page'),
    journalId: j2Id,
    order: 0,
    title: 'Iced Matcha Oat Latte 🍵',
    date: today,
    mood: 'grateful',
    paperStyle: 'paper-dots',
    contentHtml: `<p>Catatan resep matcha favorit di rumah:</p><ul><li>2 sdt ceremonial matcha powder</li><li>40ml air hangat (75°C), whisk sampai berbusa</li><li>150ml oat milk dingin + es batu</li></ul>`,
    items: [
      {
        id: uid('item'),
        type: 'sticker',
        stickerId: 'matcha-cup',
        x: 455,
        y: 460,
        width: 105,
        rotation: 5,
        zIndex: 2,
      },
    ],
    strokes: [],
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };

  await savePage(page1);
  await savePage(page2);
  await savePage(page3);

  return [book1, book2];
}
