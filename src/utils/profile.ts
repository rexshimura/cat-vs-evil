const PROFILE_KEY = 'cat_vs_evil_profile_v1';

export interface PlayerProfile {
  fish: number;
  unlockedTowerIds: string[];
}

const DEFAULT_PROFILE: PlayerProfile = {
  fish: 150, // Starter gift so players can browse or save up in the Cat Shop
  unlockedTowerIds: ['tower-scout', 'tower-sniper', 'tower-demoman'],
};

export function loadProfile(): PlayerProfile {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) return { ...DEFAULT_PROFILE, unlockedTowerIds: [...DEFAULT_PROFILE.unlockedTowerIds] };
    const parsed = JSON.parse(raw) as Partial<PlayerProfile>;
    return {
      fish: typeof parsed.fish === 'number' ? parsed.fish : DEFAULT_PROFILE.fish,
      unlockedTowerIds: Array.isArray(parsed.unlockedTowerIds)
        ? parsed.unlockedTowerIds
        : [...DEFAULT_PROFILE.unlockedTowerIds],
    };
  } catch {
    return { ...DEFAULT_PROFILE, unlockedTowerIds: [...DEFAULT_PROFILE.unlockedTowerIds] };
  }
}

export function saveProfile(profile: PlayerProfile): void {
  localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
}
