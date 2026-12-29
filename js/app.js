/**
 * MochiBook Application Entry & View Router
 */
import { initCloudSession } from './cloud.js';
import { renderBookshelf } from './components/bookshelf.js';
import { renderEditorWorkspace } from './components/editor.js';
import { renderFlipbookPreview } from './components/flipbook.js';
import { getDefaultPetState, getTodayStr, getYesterdayStr } from './components/pet.js';
import { renderPinScreen } from './components/pinLock.js';
import { getAllJournals, getPagesByJournal, getSetting, seedIfEmpty, setSetting, triggerFullCloudSync } from './db.js';
import { appState } from './state.js';

const appRoot = document.getElementById('app');

async function loadJournalsAndCounts() {
  const journals = await getAllJournals();
  appState.journals = journals;
  const counts = {};
  for (const j of journals) {
    const pages = await getPagesByJournal(j.id);
    counts[j.id] = pages.length;
  }
  appState.pageCounts = counts;
}

function renderCurrentView() {
  if (appState.view === 'pin-app') {
    renderPinScreen(appRoot, {
      expectedHash: appState.appPinHash,
      onSuccess: () => {
        appState.pinUnlocked = true;
        appState.view = 'shelf';
        renderCurrentView();
      },
    });
    return;
  }

  if (appState.view === 'shelf') {
    renderBookshelf(appRoot, {
      onOpenBook: async (book) => {
        appState.activeJournal = book;
        appState.pages = await getPagesByJournal(book.id);
        appState.activePageId = appState.pages[0]?.id || null;
        appState.selectedItemId = null;
        appState.drawMode = false;
        appState.view = 'editor';
        renderCurrentView();
      },
      onReload: async () => {
        await loadJournalsAndCounts();
        renderCurrentView();
      },
    });
    return;
  }

  if (appState.view === 'editor') {
    renderEditorWorkspace(appRoot, {
      onBackToShelf: async () => {
        await loadJournalsAndCounts();
        appState.view = 'shelf';
        renderCurrentView();
      },
      onOpenPreview: () => {
        appState.view = 'preview';
        renderCurrentView();
      },
      onReloadBook: async () => {
        await loadJournalsAndCounts();
        const updated = appState.journals.find((j) => j.id === appState.activeJournal?.id);
        if (updated) appState.activeJournal = updated;
        renderCurrentView();
      },
    });
    return;
  }

  if (appState.view === 'preview') {
    renderFlipbookPreview(appRoot, {
      onClose: () => {
        appState.view = 'editor';
        renderCurrentView();
      },
    });
  }
}

async function init() {
  // Register PWA Service Worker
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }

  // Restore saved theme & PIN
  const savedTheme = await getSetting('theme', 'coquette');
  appState.theme = savedTheme;
  document.documentElement.setAttribute('data-theme', savedTheme);

  const savedPin = await getSetting('appPinHash', null);
  appState.appPinHash = savedPin;

  // Restore or initialize Pet Streak state
  let savedPet = await getSetting('petState', null);
  if (!savedPet) {
    savedPet = getDefaultPetState();
    await setSetting('petState', savedPet);
  }
  appState.pet = savedPet;
  const today = getTodayStr();
  const yesterday = getYesterdayStr();
  appState.petAnim = savedPet.lastActiveDate === today || savedPet.lastActiveDate === yesterday ? 'idle' : 'sleep';

  await seedIfEmpty();
  await loadJournalsAndCounts();

  if (appState.appPinHash && !appState.pinUnlocked) {
    appState.view = 'pin-app';
  } else {
    appState.view = 'shelf';
  }

  renderCurrentView();

  // Initialize Supabase session & background sync if already logged in
  initCloudSession().then(async (user) => {
    if (user) {
      await triggerFullCloudSync().catch(() => {});
      await loadJournalsAndCounts();
      if (appState.view === 'shelf') renderCurrentView();
    }
  });
}

init();
