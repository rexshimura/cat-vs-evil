const PROFILE_KEY = 'cat_vs_evil_profile_v1';

export const MAX_LOADOUT_SLOTS = 5;
export const LOADOUT_PRESET_COUNT = 3;

export interface LoadoutPreset {
  id: string;
  name: string;
  towerIds: string[];
}

export interface PlayerProfile {
  fish: number;
  unlockedTowerIds: string[];
  loadouts: LoadoutPreset[];
  activeLoadoutId: string;
}

const DEFAULT_UNLOCKED = ['tower-scout', 'tower-sniper', 'tower-demoman'];

function createDefaultLoadouts(starterIds: string[] = DEFAULT_UNLOCKED): LoadoutPreset[] {
  return [
    {
      id: 'preset-1',
      name: 'Loadout 1',
      towerIds: starterIds.slice(0, MAX_LOADOUT_SLOTS),
    },
    {
      id: 'preset-2',
      name: 'Loadout 2',
      towerIds: [],
    },
    {
      id: 'preset-3',
      name: 'Loadout 3',
      towerIds: [],
    },
  ];
}

const DEFAULT_PROFILE: PlayerProfile = {
  fish: 150, // Starter gift so players can browse or save up in the Cat Shop
  unlockedTowerIds: [...DEFAULT_UNLOCKED],
  loadouts: createDefaultLoadouts(DEFAULT_UNLOCKED),
  activeLoadoutId: 'preset-1',
};

function normalizeLoadouts(
  rawLoadouts: unknown,
  fallbackStarterIds: string[]
): LoadoutPreset[] {
  const defaults = createDefaultLoadouts(fallbackStarterIds);
  if (!Array.isArray(rawLoadouts)) return defaults;

  return defaults.map((def, idx) => {
    const raw = rawLoadouts[idx] as Partial<LoadoutPreset> | undefined;
    if (!raw || typeof raw !== 'object') return def;
    const uniqueIds = Array.isArray(raw.towerIds)
      ? Array.from(new Set(raw.towerIds.filter((id): id is string => typeof id === 'string'))).slice(
          0,
          MAX_LOADOUT_SLOTS
        )
      : def.towerIds;
    return {
      id: def.id,
      name: typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim().slice(0, 20) : def.name,
      towerIds: uniqueIds,
    };
  });
}

export function loadProfile(): PlayerProfile {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) {
      return {
        ...DEFAULT_PROFILE,
        unlockedTowerIds: [...DEFAULT_PROFILE.unlockedTowerIds],
        loadouts: createDefaultLoadouts(DEFAULT_PROFILE.unlockedTowerIds),
      };
    }
    const parsed = JSON.parse(raw) as Partial<PlayerProfile>;
    const unlockedTowerIds = Array.isArray(parsed.unlockedTowerIds)
      ? parsed.unlockedTowerIds
      : [...DEFAULT_PROFILE.unlockedTowerIds];
    const loadouts = normalizeLoadouts(parsed.loadouts, unlockedTowerIds);
    const activeLoadoutId = loadouts.some((l) => l.id === parsed.activeLoadoutId)
      ? (parsed.activeLoadoutId as string)
      : loadouts[0].id;
    return {
      fish: typeof parsed.fish === 'number' ? parsed.fish : DEFAULT_PROFILE.fish,
      unlockedTowerIds,
      loadouts,
      activeLoadoutId,
    };
  } catch {
    return {
      ...DEFAULT_PROFILE,
      unlockedTowerIds: [...DEFAULT_PROFILE.unlockedTowerIds],
      loadouts: createDefaultLoadouts(DEFAULT_PROFILE.unlockedTowerIds),
    };
  }
}

export function saveProfile(profile: PlayerProfile): void {
  localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
}
