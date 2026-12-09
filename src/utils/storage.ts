import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import { BUNDLE_VERSION } from '../config/unitBalance';
import { DEFAULT_ENEMIES, DEFAULT_TOWERS, createDefaultBundle } from '../data/defaults';
import { db } from '../firebase/config';
import { GameDataBundle } from '../types/game';

const STORAGE_KEY = `cat_vs_evil_bundle_v${BUNDLE_VERSION}`;
const FIRESTORE_COLLECTION = 'gameConfig';
const FIRESTORE_DOC = 'bundle';

export type CloudSyncState = 'idle' | 'saving' | 'synced' | 'error';

type SyncListener = (state: CloudSyncState, errorMessage?: string) => void;
const syncListeners = new Set<SyncListener>();
let currentSyncState: CloudSyncState = 'idle';
let currentSyncError: string | undefined;

function notifySync(state: CloudSyncState, errorMessage?: string) {
  currentSyncState = state;
  currentSyncError = errorMessage;
  syncListeners.forEach((fn) => fn(state, errorMessage));
}

export function subscribeSyncState(listener: SyncListener): () => void {
  syncListeners.add(listener);
  listener(currentSyncState, currentSyncError);
  return () => syncListeners.delete(listener);
}

function encodeNestedArrays(val: unknown): unknown {
  if (Array.isArray(val)) {
    return val.map((item) =>
      Array.isArray(item) ? { __nestedArr: encodeNestedArrays(item) } : encodeNestedArrays(item)
    );
  }
  if (val && typeof val === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val)) {
      if (v !== undefined) out[k] = encodeNestedArrays(v);
    }
    return out;
  }
  return val;
}

function decodeNestedArrays(val: unknown): unknown {
  if (Array.isArray(val)) {
    return val.map((item) => {
      if (item && typeof item === 'object' && '__nestedArr' in item) {
        return decodeNestedArrays((item as { __nestedArr: unknown }).__nestedArr);
      }
      return decodeNestedArrays(item);
    });
  }
  if (val && typeof val === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val)) {
      out[k] = decodeNestedArrays(v);
    }
    return out;
  }
  return val;
}

/**
 * Strips `undefined` properties and wraps any nested 2D+ arrays (such as `tiles`, `lanes`,
 * `customWaypoints`) because Cloud Firestore rejects nested arrays.
 */
function sanitizeForFirestore(bundle: GameDataBundle) {
  return encodeNestedArrays({
    version: bundle.version,
    maps: bundle.maps,
    gamemodes: bundle.gamemodes,
    towers: bundle.towers,
    enemies: bundle.enemies,
    updatedAt: new Date().toISOString(),
  });
}

const NEW_DEFAULT_ENEMY_ANCHORS: { id: string; afterId: string }[] = [
  { id: 'enemy-skull-brute', afterId: 'enemy-m7' },
  { id: 'enemy-skull-summoner', afterId: 'enemy-skull-brute' },
  { id: 'enemy-skeleton', afterId: 'enemy-skull-summoner' },
  { id: 'enemy-rusher', afterId: 'enemy-m8' },
  { id: 'enemy-stealth', afterId: 'enemy-rusher' },
  { id: 'enemy-mini-wasp', afterId: 'enemy-m2' },
];

function mergeNewDefaultEnemies(enemies: GameDataBundle['enemies']): GameDataBundle['enemies'] {
  const next = enemies.map((e) => {
    if (e.id === 'enemy-skull-brute') {
      return { ...e, spriteKey: 'skull_brute', modeTag: 'easy' };
    }
    if (e.id === 'enemy-skull-summoner') {
      return {
        ...e,
        spriteKey: 'skull_summoner',
        speed: e.spriteKey === 'monster_7_summoner' ? 0.38 : e.speed,
        modeTag: 'easy',
      };
    }
    if (e.id === 'enemy-skeleton') {
      return {
        ...e,
        name: e.name === 'Skeleton' ? 'Wrath' : e.name,
        spriteKey: 'wrath',
        modeTag: 'easy',
      };
    }
    return e;
  });
  for (const { id, afterId } of NEW_DEFAULT_ENEMY_ANCHORS) {
    if (next.some((e) => e.id === id)) continue;
    const def = DEFAULT_ENEMIES.find((e) => e.id === id);
    if (!def) continue;
    const idx = next.findIndex((e) => e.id === afterId);
    next.splice(idx >= 0 ? idx + 1 : next.length, 0, structuredClone(def));
  }
  return next;
}

function mergeDefaultTowerLimits(towers: GameDataBundle['towers']): GameDataBundle['towers'] {
  const defaultMap = new Map(DEFAULT_TOWERS.map((t) => [t.id, t]));
  return towers.map((t) => {
    if (t.maxPlacements !== undefined) return t;
    const def = defaultMap.get(t.id);
    return def?.maxPlacements !== undefined ? { ...t, maxPlacements: def.maxPlacements } : t;
  });
}

function hydrateFromFirestore(data: Partial<GameDataBundle>): GameDataBundle {
  const decoded = decodeNestedArrays(data) as Partial<GameDataBundle>;
  return {
    version: decoded.version ?? BUNDLE_VERSION,
    maps: decoded.maps ?? [],
    gamemodes: decoded.gamemodes ?? [],
    towers: mergeDefaultTowerLimits(decoded.towers ?? []),
    enemies: mergeNewDefaultEnemies(decoded.enemies ?? []),
  };
}

function isValidBundle(parsed: Partial<GameDataBundle> | undefined): parsed is GameDataBundle {
  return Boolean(
    parsed &&
      parsed.version === BUNDLE_VERSION &&
      Array.isArray(parsed.maps) &&
      parsed.maps.length > 0 &&
      Array.isArray(parsed.gamemodes) &&
      parsed.gamemodes.length > 0 &&
      Array.isArray(parsed.towers) &&
      parsed.towers.length > 0 &&
      Array.isArray(parsed.enemies) &&
      parsed.enemies.length > 0
  );
}

export function loadGameData(): GameDataBundle {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const defaults = createDefaultBundle();
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<GameDataBundle>;
    if (parsed.version !== defaults.version) return defaults;
    return {
      version: parsed.version ?? defaults.version,
      maps: Array.isArray(parsed.maps) && parsed.maps.length > 0 ? parsed.maps : defaults.maps,
      gamemodes:
        Array.isArray(parsed.gamemodes) && parsed.gamemodes.length > 0
          ? parsed.gamemodes
          : defaults.gamemodes,
      towers:
        Array.isArray(parsed.towers) && parsed.towers.length > 0
          ? mergeDefaultTowerLimits(parsed.towers)
          : defaults.towers,
      enemies:
        Array.isArray(parsed.enemies) && parsed.enemies.length > 0
          ? mergeNewDefaultEnemies(parsed.enemies)
          : defaults.enemies,
    };
  } catch {
    return createDefaultBundle();
  }
}

let firestoreSaveTimer: ReturnType<typeof setTimeout> | null = null;
let lastLocalSaveAt = 0;

async function writeBundleToFirestore(bundle: GameDataBundle): Promise<void> {
  try {
    notifySync('saving');
    const clean = sanitizeForFirestore(bundle);
    await setDoc(doc(db, FIRESTORE_COLLECTION, FIRESTORE_DOC), clean);
    notifySync('synced');
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Firestore write failed';
    console.warn('[Firestore] Failed to save gameConfig/bundle:', err);
    notifySync('error', msg);
  }
}

export function saveGameData(bundle: GameDataBundle): void {
  lastLocalSaveAt = Date.now();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(bundle));
  notifySync('saving');

  if (firestoreSaveTimer) clearTimeout(firestoreSaveTimer);
  firestoreSaveTimer = setTimeout(() => {
    void writeBundleToFirestore(bundle);
  }, 350);

  if (typeof fetch !== 'undefined') {
    fetch('/api/game-data', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(bundle),
    }).catch(() => {});
  }
}

export function subscribeToFirestoreBundle(
  onBundle: (bundle: GameDataBundle) => void,
  seedBundle: GameDataBundle
): () => void {
  const ref = doc(db, FIRESTORE_COLLECTION, FIRESTORE_DOC);
  let seeded = false;

  return onSnapshot(
    ref,
    (snap) => {
      if (snap.exists()) {
        const data = snap.data() as Partial<GameDataBundle>;
        if (isValidBundle(data)) {
          const cleanBundle = hydrateFromFirestore(data);
          // Ignore snapshot echo right after our own local edit to avoid cursor jumps
          if (Date.now() - lastLocalSaveAt > 600) {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(cleanBundle));
            onBundle(cleanBundle);
          }
          notifySync('synced');
          return;
        }
      }

      if (!seeded) {
        seeded = true;
        void writeBundleToFirestore(seedBundle);
      }
    },
    (err) => {
      console.warn('[Firestore] Snapshot listener error:', err);
      notifySync('error', err.message);
    }
  );
}

export async function loadGameDataFromServer(): Promise<GameDataBundle | null> {
  if (typeof fetch === 'undefined') return null;
  try {
    const res = await fetch('/data/game-data.json', { cache: 'no-store' });
    if (!res.ok) return null;
    const parsed = (await res.json()) as Partial<GameDataBundle>;
    if (!isValidBundle(parsed)) return null;
    const bundle = parsed as GameDataBundle;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(bundle));
    return bundle;
  } catch {
    return null;
  }
}

export function resetGameData(): GameDataBundle {
  const defaults = createDefaultBundle();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(defaults));
  void writeBundleToFirestore(defaults);
  if (typeof fetch !== 'undefined') {
    fetch('/api/game-data', { method: 'DELETE' }).catch(() => {});
  }
  return defaults;
}

export function exportGameDataJson(bundle: GameDataBundle): string {
  return JSON.stringify(bundle, null, 2);
}

export function importGameDataJson(jsonText: string): GameDataBundle {
  const parsed = JSON.parse(jsonText) as GameDataBundle;
  if (
    !parsed ||
    !Array.isArray(parsed.maps) ||
    !Array.isArray(parsed.gamemodes) ||
    !Array.isArray(parsed.towers) ||
    !Array.isArray(parsed.enemies)
  ) {
    throw new Error('Invalid Pixel Bastion TD JSON bundle.');
  }
  return parsed;
}
