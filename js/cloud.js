/**
 * MochiBook Supabase Cloud Sync Engine (Offline-First + Real-Time Push + Private Audio Storage)
 */
import { appState } from './state.js';

const SUPABASE_URL = 'https://hesdawljbdcfrooyzwwc.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_zc4LMik-2Zd1bth9jhVviw_jINjJZM8';
const MEDIA_BUCKET = 'mochibook-media';

let supabaseClient = null;
let loadPromise = null;

export async function getSupabase() {
  if (supabaseClient) return supabaseClient;
  if (!loadPromise) {
    loadPromise = import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/+esm')
      .then(({ createClient }) => {
        supabaseClient = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
          auth: {
            persistSession: true,
            autoRefreshToken: true,
            detectSessionInUrl: true,
          },
        });
        return supabaseClient;
      })
      .catch(() => null);
  }
  return loadPromise;
}

export async function initCloudSession() {
  const sb = await getSupabase();
  if (!sb) return null;
  try {
    const { data } = await sb.auth.getSession();
    appState.cloudUser = data?.session?.user || null;
    sb.auth.onAuthStateChange((_event, session) => {
      appState.cloudUser = session?.user || null;
    });
    return appState.cloudUser;
  } catch {
    return null;
  }
}

export async function cloudSignUp(email, password) {
  const sb = await getSupabase();
  if (!sb) throw new Error('Tidak dapat terhubung ke server Cloud (cek koneksi internet).');
  const redirectUrl = `${window.location.origin}${window.location.pathname}`;
  const { data, error } = await sb.auth.signUp({
    email,
    password,
    options: { emailRedirectTo: redirectUrl },
  });
  if (error) throw error;
  appState.cloudUser = data?.session?.user || null;
  return { user: data?.user || null, needsEmailConfirm: !data?.session };
}

export async function cloudSignIn(email, password) {
  const sb = await getSupabase();
  if (!sb) throw new Error('Tidak dapat terhubung ke server Cloud (cek koneksi internet).');
  const { data, error } = await sb.auth.signInWithPassword({ email, password });
  if (error) throw error;
  appState.cloudUser = data?.user || null;
  return data.user;
}

export async function cloudSignOut() {
  const sb = await getSupabase();
  if (sb) {
    await sb.auth.signOut().catch(() => {});
  }
  appState.cloudUser = null;
}

// --- Background Push Helpers (called automatically from db.js) ---

export async function pushJournalToCloud(journal) {
  const user = appState.cloudUser;
  if (!user) return;
  const sb = await getSupabase();
  if (!sb) return;
  try {
    await sb.from('journals').upsert({
      user_id: user.id,
      id: journal.id,
      data: journal,
      updated_at: journal.updatedAt || Date.now(),
    });
  } catch {}
}

export async function deleteJournalFromCloud(journalId) {
  const user = appState.cloudUser;
  if (!user) return;
  const sb = await getSupabase();
  if (!sb) return;
  try {
    await sb.from('pages').delete().eq('user_id', user.id).eq('journal_id', journalId);
    await sb.from('journals').delete().eq('user_id', user.id).eq('id', journalId);
  } catch {}
}

export async function pushPageToCloud(page) {
  const user = appState.cloudUser;
  if (!user) return;
  const sb = await getSupabase();
  if (!sb) return;
  try {
    await sb.from('pages').upsert({
      user_id: user.id,
      id: page.id,
      journal_id: page.journalId,
      data: page,
      updated_at: page.updatedAt || Date.now(),
    });
  } catch {}
}

export async function deletePageFromCloud(pageId) {
  const user = appState.cloudUser;
  if (!user) return;
  const sb = await getSupabase();
  if (!sb) return;
  try {
    await sb.from('pages').delete().eq('user_id', user.id).eq('id', pageId);
  } catch {}
}

export async function pushSettingsToCloud({ theme, appPinHash, petState }) {
  const user = appState.cloudUser;
  if (!user) return;
  const sb = await getSupabase();
  if (!sb) return;
  const payload = {
    user_id: user.id,
    updated_at: Date.now(),
  };
  if (theme !== undefined) payload.theme = theme;
  if (appPinHash !== undefined) payload.app_pin_hash = appPinHash;
  if (petState !== undefined) payload.pet_state = petState;
  try {
    await sb.from('user_settings').upsert(payload);
  } catch {}
}

export async function pushMediaToCloud(mediaId, blobOrData, mimeType = '') {
  const user = appState.cloudUser;
  if (!user || !blobOrData) return;
  const sb = await getSupabase();
  if (!sb) return;
  try {
    let body = blobOrData;
    if (typeof blobOrData === 'string') {
      const res = await fetch(blobOrData);
      body = await res.blob();
    }
    const path = `${user.id}/${mediaId}`;
    await sb.storage.from(MEDIA_BUCKET).upload(path, body, {
      upsert: true,
      contentType: mimeType || body.type || 'application/octet-stream',
    });
  } catch {
    // Offline-resilient: stays cached in IndexedDB
  }
}

export async function fetchMediaFromCloud(mediaId) {
  const user = appState.cloudUser;
  if (!user) return null;
  const sb = await getSupabase();
  if (!sb) return null;
  try {
    const path = `${user.id}/${mediaId}`;
    const { data, error } = await sb.storage.from(MEDIA_BUCKET).download(path);
    if (error || !data) return null;
    return data;
  } catch {
    return null;
  }
}

/**
 * Full Bidirectional Sync (Smart Last-Write-Wins Merge between IndexedDB and Supabase)
 */
export async function syncAllWithCloud(dbHelpers) {
  const user = appState.cloudUser;
  if (!user) return { ok: false, reason: 'not-logged-in' };
  const sb = await getSupabase();
  if (!sb) return { ok: false, reason: 'offline' };

  const {
    getAllJournals,
    getPagesByJournal,
    saveJournalLocal,
    savePageLocal,
    getSetting,
    setSettingLocal,
  } = dbHelpers;

  // 1. Pull all cloud data for this user
  const [jRes, pRes, sRes] = await Promise.all([
    sb.from('journals').select('id, data, updated_at').eq('user_id', user.id),
    sb.from('pages').select('id, journal_id, data, updated_at').eq('user_id', user.id),
    sb.from('user_settings').select('theme, app_pin_hash, pet_state, updated_at').eq('user_id', user.id).maybeSingle(),
  ]);

  if (jRes.error || pRes.error) {
    throw jRes.error || pRes.error;
  }

  // 2. Merge Journals
  const localJournals = await getAllJournals();
  const localJMap = new Map(localJournals.map((j) => [j.id, j]));
  const cloudJMap = new Map((jRes.data || []).map((row) => [row.id, row]));

  for (const [id, row] of cloudJMap.entries()) {
    const loc = localJMap.get(id);
    if (!loc || (row.updated_at || 0) > (loc.updatedAt || 0)) {
      await saveJournalLocal(row.data);
      localJMap.set(id, row.data);
    }
  }
  for (const [id, loc] of localJMap.entries()) {
    const cld = cloudJMap.get(id);
    if (!cld || (loc.updatedAt || 0) > (cld.updated_at || 0)) {
      await pushJournalToCloud(loc);
    }
  }

  // 3. Merge Pages
  const allLocalPages = [];
  for (const j of localJMap.values()) {
    const ps = await getPagesByJournal(j.id);
    allLocalPages.push(...ps);
  }
  const localPMap = new Map(allLocalPages.map((p) => [p.id, p]));
  const cloudPMap = new Map((pRes.data || []).map((row) => [row.id, row]));

  for (const [id, row] of cloudPMap.entries()) {
    const loc = localPMap.get(id);
    if (!loc || (row.updated_at || 0) > (loc.updatedAt || 0)) {
      await savePageLocal(row.data);
      localPMap.set(id, row.data);
    }
  }
  for (const [id, loc] of localPMap.entries()) {
    const cld = cloudPMap.get(id);
    if (!cld || (loc.updatedAt || 0) > (cld.updated_at || 0)) {
      await pushPageToCloud(loc);
    }
  }

  // 4. Merge User Settings (Theme, PIN, Pet Streak)
  const localTheme = await getSetting('theme', 'coquette');
  const localPin = await getSetting('appPinHash', null);
  const localPet = await getSetting('petState', null);

  if (sRes.data) {
    if (sRes.data.theme) {
      await setSettingLocal('theme', sRes.data.theme);
      appState.theme = sRes.data.theme;
      document.documentElement.setAttribute('data-theme', sRes.data.theme);
    }
    if (sRes.data.app_pin_hash !== undefined && sRes.data.app_pin_hash !== null) {
      await setSettingLocal('appPinHash', sRes.data.app_pin_hash);
      appState.appPinHash = sRes.data.app_pin_hash;
    }
    if (sRes.data.pet_state) {
      const mergedPet =
        !localPet || (sRes.data.pet_state.streakDays || 0) >= (localPet.streakDays || 0)
          ? sRes.data.pet_state
          : localPet;
      await setSettingLocal('petState', mergedPet);
      appState.pet = mergedPet;
    }
  }

  // Push latest merged settings back to cloud
  await pushSettingsToCloud({
    theme: appState.theme || localTheme,
    appPinHash: appState.appPinHash ?? localPin,
    petState: appState.pet || localPet,
  });

  appState.lastSyncedAt = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  return { ok: true };
}
