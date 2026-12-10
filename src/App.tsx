import { useEffect, useState } from 'react';
import { Backpack, BookOpen, Fish, Flame, PawPrint, Play, Settings, ShoppingBag, Skull, Sparkles } from 'lucide-react';
import { AdminStudio } from './components/admin/AdminStudio';
import { AlmanacModal } from './components/AlmanacModal';
import { FishGemIcon } from './components/CurrencyIcon';
import { GameView } from './components/GameView';
import { LoadoutModal } from './components/LoadoutModal';
import { MapSelect } from './components/MapSelect';
import { ModeSelect } from './components/ModeSelect';
import { ShopModal } from './components/ShopModal';
import { WorldSelect } from './components/WorldSelect';
import { soundFX } from './engine/SoundFX';
import { GameDataBundle, GamemodeConfig, MapConfig, MapTheme, THEME_LABELS, TowerConfig } from './types/game';
import { loadProfile, PlayerProfile, saveProfile } from './utils/profile';
import { loadGameData, resetGameData, saveGameData, subscribeToFirestoreBundle } from './utils/storage';

type Screen = 'menu' | 'worldSelect' | 'mapSelect' | 'modeSelect' | 'play' | 'admin';

const isAdminPath = () =>
  typeof window !== 'undefined' &&
  (window.location.pathname === '/admin' || window.location.pathname.startsWith('/admin/'));

const isGamePath = () =>
  typeof window !== 'undefined' &&
  (window.location.pathname === '/game' || window.location.pathname.startsWith('/game/'));

const LAST_MATCH_KEY = 'pixel_bastion_last_match_v1';

export function App() {
  const [bundle, setBundle] = useState<GameDataBundle>(() => loadGameData());

  useEffect(() => {
    return subscribeToFirestoreBundle((remote) => {
      setBundle(remote);
    }, bundle);
    // Subscribe once on mount; initial `bundle` is used only to seed Firestore if empty
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [profile, setProfile] = useState<PlayerProfile>(() => loadProfile());
  const [screen, setScreen] = useState<Screen>(() =>
    isAdminPath() ? 'admin' : isGamePath() ? 'play' : 'menu'
  );
  const [showLoadout, setShowLoadout] = useState(false);
  const [showAlmanac, setShowAlmanac] = useState(false);
  const [showShop, setShowShop] = useState(false);
  const [selectedWorld, setSelectedWorld] = useState<MapTheme>('grass');
  const [selectedMap, setSelectedMap] = useState<MapConfig | null>(() => {
    if (!isGamePath()) return null;
    try {
      const saved = JSON.parse(sessionStorage.getItem(LAST_MATCH_KEY) || '{}');
      return bundle.maps.find((m) => m.id === saved.mapId) ?? bundle.maps[0] ?? null;
    } catch {
      return bundle.maps[0] ?? null;
    }
  });
  const [selectedMode, setSelectedMode] = useState<GamemodeConfig | null>(() => {
    if (!isGamePath()) return null;
    try {
      const saved = JSON.parse(sessionStorage.getItem(LAST_MATCH_KEY) || '{}');
      return bundle.gamemodes.find((g) => g.id === saved.modeId) ?? bundle.gamemodes[0] ?? null;
    } catch {
      return bundle.gamemodes[0] ?? null;
    }
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (screen === 'play' && selectedMap && selectedMode) {
      try {
        sessionStorage.setItem(
          LAST_MATCH_KEY,
          JSON.stringify({ mapId: selectedMap.id, modeId: selectedMode.id })
        );
      } catch {
        // ignore storage errors
      }
      if (!isGamePath()) {
        window.history.pushState(null, '', '/game');
      }
    } else if (screen === 'admin') {
      if (!isAdminPath()) {
        window.history.pushState(null, '', '/admin');
      }
    } else if (isAdminPath() || isGamePath()) {
      window.history.pushState(null, '', '/');
    }
  }, [screen, selectedMap, selectedMode]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onPopState = () => {
      if (isAdminPath()) setScreen('admin');
      else if (isGamePath() && selectedMap && selectedMode) setScreen('play');
      else setScreen('menu');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [selectedMap, selectedMode]);

  // Global UI hover & click SFX for all buttons and interactive controls
  useEffect(() => {
    const selector = 'button, [role="button"], select, input[type="checkbox"], .pixel-btn';
    let lastHovered: Element | null = null;

    const onPointerOver = (e: PointerEvent) => {
      const target = (e.target as HTMLElement | null)?.closest(selector);
      if (!target) {
        lastHovered = null;
        return;
      }
      if (target === lastHovered) return;
      lastHovered = target;
      if (target.matches(':disabled') || target.getAttribute('aria-disabled') === 'true') return;
      soundFX.play('uiHover');
    };

    const onPointerDown = (e: PointerEvent) => {
      const target = (e.target as HTMLElement | null)?.closest(selector);
      if (!target) return;
      if (target.matches(':disabled') || target.getAttribute('aria-disabled') === 'true') return;
      soundFX.play('uiClick');
    };

    document.addEventListener('pointerover', onPointerOver, true);
    document.addEventListener('pointerdown', onPointerDown, true);
    return () => {
      document.removeEventListener('pointerover', onPointerOver, true);
      document.removeEventListener('pointerdown', onPointerDown, true);
    };
  }, []);

  // Switch BGM automatically based on screen & active map theme (silent in Admin Studio)
  useEffect(() => {
    if (screen === 'admin') {
      soundFX.stopBgm();
    } else if (screen === 'play' && selectedMap) {
      soundFX.playBgm(selectedMap.theme);
    } else {
      soundFX.playBgm('lobby');
    }
  }, [screen, selectedMap]);

  const handleUpdateBundle = (next: GameDataBundle) => {
    setBundle(next);
    saveGameData(next);
  };

  const handleResetDefaults = () => {
    const fresh = resetGameData();
    setBundle(fresh);
  };

  const handleAwardFish = (amount: number) => {
    if (amount <= 0) return;
    setProfile((prev) => {
      const next = { ...prev, fish: prev.fish + amount };
      saveProfile(next);
      return next;
    });
  };

  const handleBuyTower = (tower: TowerConfig) => {
    const cost = tower.fishCost ?? 0;
    if (profile.fish < cost) return;
    if (profile.unlockedTowerIds.includes(tower.id)) return;
    const next: PlayerProfile = {
      ...profile,
      fish: profile.fish - cost,
      unlockedTowerIds: [...profile.unlockedTowerIds, tower.id],
    };
    setProfile(next);
    saveProfile(next);
  };

  const handleSelectActiveLoadout = (presetId: string) => {
    setProfile((prev) => {
      const next: PlayerProfile = { ...prev, activeLoadoutId: presetId };
      saveProfile(next);
      return next;
    });
  };

  const handleUpdateLoadout = (presetId: string, towerIds: string[]) => {
    setProfile((prev) => {
      const next: PlayerProfile = {
        ...prev,
        loadouts: prev.loadouts.map((l) =>
          l.id === presetId ? { ...l, towerIds: towerIds.slice(0, 5) } : l
        ),
      };
      saveProfile(next);
      return next;
    });
  };

  const availableTowers = bundle.towers.filter(
    (t) => t.unlockedByDefault || profile.unlockedTowerIds.includes(t.id)
  );

  if (screen === 'worldSelect') {
    return (
      <WorldSelect
        maps={bundle.maps}
        onSelectWorld={(theme) => {
          setSelectedWorld(theme);
          setScreen('mapSelect');
        }}
        onBack={() => setScreen('menu')}
      />
    );
  }

  if (screen === 'mapSelect') {
    const worldNum = selectedWorld === 'grass' ? 1 : selectedWorld === 'desert' ? 2 : 3;
    const worldMaps = bundle.maps.filter((m) => m.theme === selectedWorld);
    return (
      <MapSelect
        maps={worldMaps}
        worldTitle={`World ${worldNum} · ${THEME_LABELS[selectedWorld]}`}
        onSelectMap={(map) => {
          setSelectedMap(map);
          setScreen('modeSelect');
        }}
        onBack={() => setScreen('worldSelect')}
      />
    );
  }

  if (screen === 'modeSelect' && selectedMap) {
    return (
      <ModeSelect
        map={selectedMap}
        gamemodes={bundle.gamemodes}
        onSelectMode={(mode) => {
          setSelectedMode(mode);
          setScreen('play');
        }}
        onBack={() => setScreen('mapSelect')}
      />
    );
  }

  if (screen === 'play' && selectedMap && selectedMode) {
    const sameThemeMaps = bundle.maps.filter((m) => m.theme === selectedMap.theme);
    const sameThemeIdx = sameThemeMaps.findIndex((m) => m.id === selectedMap.id);
    const globalIdx = bundle.maps.findIndex((m) => m.id === selectedMap.id);
    const nextMap =
      sameThemeIdx >= 0 && sameThemeIdx + 1 < sameThemeMaps.length
        ? sameThemeMaps[sameThemeIdx + 1]
        : globalIdx >= 0 && globalIdx + 1 < bundle.maps.length
          ? bundle.maps[globalIdx + 1]
          : null;

    return (
      <GameView
        key={selectedMap.id}
        map={selectedMap}
        gamemode={selectedMode}
        towers={availableTowers}
        loadouts={profile.loadouts}
        activeLoadoutId={profile.activeLoadoutId}
        onSelectActiveLoadout={handleSelectActiveLoadout}
        enemies={bundle.enemies}
        playerFish={profile.fish}
        onEarnFish={handleAwardFish}
        onNextMap={nextMap ? () => setSelectedMap(nextMap) : undefined}
        nextMapName={nextMap?.name}
        onExit={() => setScreen('mapSelect')}
      />
    );
  }

  if (screen === 'admin') {
    return (
      <AdminStudio
        bundle={bundle}
        onUpdateBundle={handleUpdateBundle}
        onResetDefaults={handleResetDefaults}
        onBack={() => setScreen('menu')}
      />
    );
  }

  return (
    <div className="relative flex h-screen w-screen flex-col items-start justify-center overflow-hidden bg-[#151219] p-4 select-none sm:p-8 lg:pl-16">
      {/* Semi-Transparent Looping Gameplay GIF on Right Half (More Visible on Right -> Fades Out to Left) */}
      <div
        className="pointer-events-none absolute inset-y-0 right-0 w-full sm:w-[62vw] lg:w-[56vw] overflow-hidden"
        style={{
          WebkitMaskImage:
            'linear-gradient(to left, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.68) 45%, rgba(0,0,0,0) 100%)',
          maskImage:
            'linear-gradient(to left, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.68) 45%, rgba(0,0,0,0) 100%)',
        }}
      >
        <img
          src="/logo/cc-2026-12-06%20(2).gif"
          alt=""
          aria-hidden="true"
          className="h-full w-full object-cover object-center opacity-75"
        />
      </div>

      {/* Warm Dark Plum Ambient Backdrop */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(90deg, rgba(21, 18, 25, 0.98) 0%, rgba(21, 18, 25, 0.78) 42%, rgba(21, 18, 25, 0.18) 100%)',
        }}
      />

      {/* Top HUD Pills: Fish Balance (left) & Admin Studio (right) */}
      <div className="absolute left-5 top-5 z-10 flex items-center gap-2.5">
        <div
          className="ui-currency-pill flex items-center gap-2 px-4 py-2 text-sm font-extrabold text-white"
          title="Fish — Spend in Cat Shop to unlock new Cat units"
        >
          <FishGemIcon className="h-5 w-5" />
          <span className="font-mono-num">{profile.fish}</span>
          <span className="text-[11px] font-semibold text-zinc-300">Fish</span>
        </div>
      </div>

      <button
        onClick={() => setScreen('admin')}
        title="Admin Studio"
        className="pixel-btn ui-btn-blue absolute right-5 top-5 z-10 flex items-center gap-2 px-4 py-2 text-xs"
      >
        <Settings className="h-4 w-4" />
        ADMIN
      </button>

      {/* Left-Aligned Borderless Hero: Huge Animated Logo + 1 Col x 3 Rows Buttons */}
      <div className="relative z-10 flex w-full max-w-2xl flex-col items-start text-left">
        {/* Huge Prominent CAT vs EVIL Title Logo with Dual-Tone Glow, Evil Eye Shine & Themed Icons */}
        <div className="relative mb-8 inline-block">
          {/* Soft purple-cat & crimson-evil ambient aura behind logo */}
          <div
            className="pointer-events-none absolute -inset-x-6 -inset-y-4 rounded-full opacity-80 blur-2xl"
            style={{
              background:
                'radial-gradient(circle at 28% 50%, rgba(192, 132, 252, 0.44) 0%, transparent 55%), radial-gradient(circle at 78% 50%, rgba(239, 68, 68, 0.52) 0%, transparent 58%)',
            }}
          />

          {/* Twinkling Themed Icons: Stars, Paws, Tuna (Fish) & Evil (Skull/Flame) */}
          <PawPrint
            className="animate-logo-twinkle pointer-events-none absolute -left-4 top-3 h-5 w-5 -rotate-12 text-amber-300 drop-shadow-[0_0_10px_rgba(253,224,71,0.9)]"
          />
          <Fish
            className="animate-logo-twinkle pointer-events-none absolute left-10 -top-4 h-5 w-5 -rotate-6 text-sky-300 drop-shadow-[0_0_10px_rgba(125,211,252,0.9)]"
            style={{ animationDelay: '0.6s' }}
          />
          <Sparkles
            className="animate-logo-twinkle pointer-events-none absolute left-1/2 -top-3 h-4 w-4 -translate-x-1/2 text-amber-200 drop-shadow-[0_0_8px_rgba(253,224,71,0.9)]"
            style={{ animationDelay: '1.1s' }}
          />
          <Skull
            className="animate-logo-twinkle pointer-events-none absolute -right-3 top-1 h-5 w-5 rotate-12 text-rose-400 drop-shadow-[0_0_10px_rgba(248,113,113,0.95)]"
            style={{ animationDelay: '0.8s' }}
          />
          <Flame
            className="animate-logo-twinkle pointer-events-none absolute right-6 -bottom-3 h-5 w-5 text-orange-400 drop-shadow-[0_0_10px_rgba(251,146,60,0.95)]"
            style={{ animationDelay: '1.5s' }}
          />
          <PawPrint
            className="animate-logo-twinkle pointer-events-none absolute bottom-0 left-4 h-4 w-4 rotate-12 text-purple-300 drop-shadow-[0_0_8px_rgba(216,180,254,0.9)]"
            style={{ animationDelay: '2.0s' }}
          />

          {/* Floating Logo + Masked Diagonal Shine Sweep + Pulsing Evil Eyes & Horns Glow */}
          <div className="animate-logo-float relative">
            <img
              src="/assets/scout/cat-vs-evil-game.png"
              alt="Cat vs Evil"
              className="relative h-auto w-[340px] object-contain sm:w-[460px] lg:w-[540px]"
            />

            {/* Diagonal Light Sheen Masked Strictly to the Logo Silhouette */}
            <div
              className="pointer-events-none absolute inset-0 overflow-hidden"
              style={{
                WebkitMaskImage: 'url(/assets/scout/cat-vs-evil-game.png)',
                WebkitMaskSize: 'contain',
                WebkitMaskRepeat: 'no-repeat',
                WebkitMaskPosition: 'center',
                maskImage: 'url(/assets/scout/cat-vs-evil-game.png)',
                maskSize: 'contain',
                maskRepeat: 'no-repeat',
                maskPosition: 'center',
              }}
            >
              <div
                className="animate-logo-shine h-full w-1/3"
                style={{
                  background:
                    'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.65) 50%, transparent 100%)',
                }}
              />
            </div>

            {/* Menacing Fiery Crimson Evil Eyes Glow & Glint Flare at exact eye socket (92.14%, 66.74%) */}
            <div
              className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 mix-blend-screen"
              style={{ left: '92.14%', top: '66.74%', width: '11%', height: '14%' }}
            >
              <div className="animate-evil-glow relative h-full w-full">
                {/* Deep crimson outer aura */}
                <div
                  className="absolute inset-0 rounded-full blur-md"
                  style={{
                    background:
                      'radial-gradient(circle, rgba(255,60,30,0.95) 0%, rgba(220,38,38,0.65) 45%, transparent 100%)',
                  }}
                />
                {/* Hot fiery white-orange eye cores */}
                <div
                  className="absolute left-[22%] top-[42%] h-[28%] w-[26%] rounded-full blur-[2px]"
                  style={{ background: 'radial-gradient(circle, #fff7ed 0%, #fb7185 55%, transparent 100%)' }}
                />
                <div
                  className="absolute right-[20%] top-[40%] h-[28%] w-[26%] rounded-full blur-[2px]"
                  style={{ background: 'radial-gradient(circle, #fff7ed 0%, #fb7185 55%, transparent 100%)' }}
                />
                {/* Sharp angled evil glint flare matching the eyes' -14deg tilt */}
                <div
                  className="pointer-events-none absolute left-1/2 top-1/2 h-[2px] w-[150%] -translate-x-1/2 -translate-y-1/2 -rotate-[14deg]"
                  style={{
                    background:
                      'linear-gradient(90deg, transparent 0%, rgba(255,90,70,0.85) 32%, #ffffff 50%, rgba(255,90,70,0.85) 68%, transparent 100%)',
                    filter: 'drop-shadow(0 0 6px rgba(239, 68, 68, 0.95))',
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* 1 Column x 4 Rows: Play, Loadout, Almanac, Shop */}
        <div className="grid w-full max-w-[320px] grid-cols-1 gap-3.5">
          <button
            onClick={() => setScreen('worldSelect')}
            className="pixel-btn ui-btn-green flex h-15 w-full items-center justify-center gap-3 py-3.5 text-lg tracking-wide"
          >
            <Play className="h-5 w-5 fill-white" />
            PLAY
          </button>

          <button
            onClick={() => setShowLoadout(true)}
            title="Loadout — Manage owned cats & 3 preset loadouts"
            className="pixel-btn ui-btn-purple flex h-14 w-full items-center justify-center gap-2.5 text-base"
          >
            <Backpack className="h-5 w-5" />
            LOADOUT
          </button>

          <button
            onClick={() => setShowAlmanac(true)}
            title="Almanac — Cats & Evils"
            className="pixel-btn ui-btn-gold flex h-14 w-full items-center justify-center gap-2.5 text-base"
          >
            <BookOpen className="h-5 w-5" />
            ALMANAC
          </button>

          <button
            onClick={() => setShowShop(true)}
            title="Cat Shop — Unlock new cats with Fish"
            className="pixel-btn ui-btn-blue flex h-14 w-full items-center justify-center gap-2.5 text-base"
          >
            <ShoppingBag className="h-5 w-5" />
            SHOP
          </button>
        </div>
      </div>

      {/* Bottom Game Icon + Version & Creator Credit */}
      <div className="font-mono-num absolute bottom-4 left-5 z-10 flex items-center gap-2.5 text-xs font-bold tracking-widest text-zinc-400/95">
        <img
          src="/logo/catvsevil.ico"
          alt="Cat vs Evil Icon"
          className="h-6 w-6 rounded-md border border-zinc-700/80 bg-[#211a29] p-0.5 shadow"
        />
        <span>
          V2.0 · {availableTowers.length} / {bundle.towers.length} CATS UNLOCKED · MADE BY
          REXSHIMURA
        </span>
      </div>

      {/* Cat Loadout Modal */}
      {showLoadout && (
        <LoadoutModal
          towers={bundle.towers}
          unlockedTowerIds={profile.unlockedTowerIds}
          loadouts={profile.loadouts}
          activeLoadoutId={profile.activeLoadoutId}
          onSelectActiveLoadout={handleSelectActiveLoadout}
          onUpdateLoadout={handleUpdateLoadout}
          onClose={() => setShowLoadout(false)}
        />
      )}

      {/* Almanac Modal */}
      {showAlmanac && (
        <AlmanacModal
          towers={bundle.towers}
          enemies={bundle.enemies}
          maps={bundle.maps}
          gamemodes={bundle.gamemodes}
          onClose={() => setShowAlmanac(false)}
        />
      )}

      {/* Cat Shop Modal */}
      {showShop && (
        <ShopModal
          towers={bundle.towers}
          fish={profile.fish}
          unlockedTowerIds={profile.unlockedTowerIds}
          onBuyTower={handleBuyTower}
          onClose={() => setShowShop(false)}
        />
      )}
    </div>
  );
}

export default App;
