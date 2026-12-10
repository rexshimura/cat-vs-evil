import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Cloud, CloudOff, Compass, Download, Home, Loader2, Map as MapIcon, Cat, Skull, Swords, RotateCcw, Upload } from 'lucide-react';
import { createDefaultBundle } from '../../data/defaults';
import { GameDataBundle } from '../../types/game';
import {
  CloudSyncState,
  exportGameDataJson,
  importGameDataJson,
  loadGameDataFromServer,
  mergeDefaultTowerLimits,
  subscribeSyncState,
} from '../../utils/storage';
import { EnemyEditor } from './EnemyEditor';
import { GamemodeEditor } from './GamemodeEditor';
import { MapEditor } from './MapEditor';
import { TowerEditor } from './TowerEditor';
import { EnemyAvatar } from '../EnemyAvatar';
import { MapPreviewCanvas } from '../MapPreviewCanvas';

interface Props {
  bundle: GameDataBundle;
  onUpdateBundle: (next: GameDataBundle) => void;
  onResetDefaults: () => void;
  onBack: () => void;
}

type AdminTab = 'home' | 'maps' | 'gamemodes' | 'towers' | 'enemies';

const TAB_TO_PATH: Record<AdminTab, string> = {
  home: '/admin',
  maps: '/admin/maps',
  towers: '/admin/cats',
  enemies: '/admin/evils',
  gamemodes: '/admin/modes',
};

function getTabFromPath(pathname: string): AdminTab {
  const p = pathname.toLowerCase().replace(/\/+$/, '');
  if (p === '/admin/maps') return 'maps';
  if (p === '/admin/cats') return 'towers';
  if (p === '/admin/evils') return 'enemies';
  if (p === '/admin/modes') return 'gamemodes';
  return 'home';
}

export const AdminStudio: React.FC<Props> = ({
  bundle,
  onUpdateBundle,
  onResetDefaults,
  onBack,
}) => {
  const [tab, setTab] = useState<AdminTab>(() =>
    typeof window !== 'undefined' ? getTabFromPath(window.location.pathname) : 'home'
  );
  const [notice, setNotice] = useState<string | null>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [syncState, setSyncState] = useState<CloudSyncState>('idle');
  const [syncError, setSyncError] = useState<string | undefined>();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const selectTab = (next: AdminTab) => {
    setTab(next);
    if (typeof window !== 'undefined') {
      const targetPath = TAB_TO_PATH[next];
      if (window.location.pathname !== targetPath) {
        window.history.pushState(null, '', targetPath);
      }
    }
  };

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onPopState = () => {
      setTab(getTabFromPath(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    return subscribeSyncState((st, err) => {
      setSyncState(st);
      setSyncError(err);
    });
  }, []);

  const handleExport = () => {
    const json = exportGameDataJson(bundle);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'cat-vs-evil-config.json';
    a.click();
    URL.revokeObjectURL(url);
    setNotice('Exported JSON config.');
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const imported = importGameDataJson(String(reader.result));
        onUpdateBundle({
          ...imported,
          towers: mergeDefaultTowerLimits(imported.towers),
        });
        setNotice('Imported JSON config successfully.');
      } catch (err) {
        setNotice(err instanceof Error ? err.message : 'Failed to import JSON.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#0b0a0d] px-4 py-3">
      {/* Compact Fixed Header + Tabs */}
      <div className="mb-3 flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-zinc-800 pb-2.5">
        <div className="flex flex-wrap items-center gap-4">
          <button
            type="button"
            onClick={() => selectTab('home')}
            className="font-pixel text-lg text-white transition hover:opacity-85"
            title="Admin Home (/admin)"
          >
            ADMIN <span className="text-red-500">STUDIO</span>
          </button>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'home', label: 'Home' },
                { id: 'maps', label: 'Maps' },
                { id: 'towers', label: 'Cats' },
                { id: 'enemies', label: 'Evils' },
                { id: 'gamemodes', label: 'Gamemodes & Waves' },
              ] as { id: AdminTab; label: string }[]
            ).map((t) => (
              <button
                key={t.id}
                onClick={() => selectTab(t.id)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                  tab === t.id
                    ? 'bg-white text-black'
                    : 'border border-zinc-700 bg-zinc-900 text-zinc-300 hover:border-zinc-500 hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {syncState === 'saving' && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-500/15 px-3 py-1 text-xs font-bold text-amber-300">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Saving to Firebase...
            </span>
          )}
          {syncState === 'synced' && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-300">
              <Cloud className="h-3.5 w-3.5" />
              Synced to Firebase
            </span>
          )}
          {syncState === 'error' && (
            <span
              title={syncError}
              className="inline-flex items-center gap-1.5 rounded-full border border-red-500/40 bg-red-500/15 px-3 py-1 text-xs font-bold text-red-300"
            >
              <CloudOff className="h-3.5 w-3.5" />
              Firebase Sync Error
            </span>
          )}
          {notice && (
            <span className="rounded-full border border-emerald-500/40 bg-emerald-500/15 px-3 py-1 text-xs font-medium text-emerald-300">
              {notice}
            </span>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={handleImportFile}
            className="hidden"
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            className="pixel-btn flex items-center gap-1.5 bg-zinc-800 px-3 py-1.5 text-xs text-zinc-200"
          >
            <Upload className="h-3.5 w-3.5" />
            IMPORT
          </button>
          <button
            onClick={handleExport}
            className="pixel-btn flex items-center gap-1.5 bg-zinc-800 px-3 py-1.5 text-xs text-zinc-200"
          >
            <Download className="h-3.5 w-3.5" />
            EXPORT
          </button>
          <button
            onClick={async () => {
              const saved = await loadGameDataFromServer();
              if (!saved) {
                setNotice('No saved server backup (/data/game-data.json) found.');
                return;
              }
              if (tab === 'home') {
                onUpdateBundle(saved);
                setNotice('Restored all sections from server backup.');
              } else if (tab === 'maps') {
                onUpdateBundle({ ...bundle, maps: saved.maps });
                setNotice('Restored Maps from server backup.');
              } else if (tab === 'towers') {
                onUpdateBundle({ ...bundle, towers: mergeDefaultTowerLimits(saved.towers) });
                setNotice('Restored Cats from server backup.');
              } else if (tab === 'enemies') {
                onUpdateBundle({ ...bundle, enemies: saved.enemies });
                setNotice('Restored Evils from server backup.');
              } else if (tab === 'gamemodes') {
                onUpdateBundle({ ...bundle, gamemodes: saved.gamemodes });
                setNotice('Restored Gamemodes & Waves from server backup.');
              }
            }}
            title="Restore the current tab from public/data/game-data.json"
            className="pixel-btn flex items-center gap-1.5 bg-emerald-700 px-3 py-1.5 text-xs text-white"
          >
            <Upload className="h-3.5 w-3.5" />
            RESTORE SAVED
          </button>
          <button
            onClick={() => setConfirmResetOpen(true)}
            className="pixel-btn flex items-center gap-1.5 bg-red-700 px-3 py-1.5 text-xs text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            RESET
          </button>
          <button
            onClick={onBack}
            className="pixel-btn flex items-center gap-1.5 bg-zinc-700 px-3.5 py-1.5 text-xs text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            MENU
          </button>
        </div>
      </div>

      {/* Main Content Area (Fixed height for Maps, internally scrollable for long tables) */}
      <div className="min-h-0 flex-1 overflow-hidden">
        {tab === 'home' && (
          <div className="h-full overflow-y-auto p-2">
            <div className="mx-auto max-w-5xl space-y-5 pt-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-500/15 text-red-400">
                    <Home className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-pixel text-sm text-white">ADMIN STUDIO HOME</h3>
                    <p className="text-xs text-zinc-400">
                      Choose a workspace below or use the tabs above. All edits auto-sync to Firebase.
                    </p>
                  </div>
                </div>
                <span className="rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1 font-mono text-[11px] text-zinc-400">
                  /admin
                </span>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                {(
                  [
                    {
                      id: 'maps' as AdminTab,
                      route: '/admin/maps',
                      title: 'Maps',
                      count: `${bundle.maps.length} Maps`,
                      desc: 'Paint terrain, floating islands, bridges, and enemy routes.',
                      icon: MapIcon,
                      accent:
                        'border-emerald-500/40 hover:border-emerald-400 bg-emerald-500/10 text-emerald-300',
                      preview: bundle.maps[0] ? (
                        <MapPreviewCanvas
                          map={bundle.maps[0]}
                          className="h-24 w-36 rounded-xl border border-emerald-400/30 object-cover shadow-lg"
                        />
                      ) : (
                        <img
                          src="/assets/worlds/world-grass.png"
                          alt="Maps"
                          className="h-24 w-24 object-contain drop-shadow-[0_6px_12px_rgba(0,0,0,0.6)]"
                        />
                      ),
                    },
                    {
                      id: 'towers' as AdminTab,
                      route: '/admin/cats',
                      title: 'Cats',
                      count: `${bundle.towers.length} Defenders`,
                      desc: 'Configure Cat tower stats, upgrade phases, and abilities.',
                      icon: Cat,
                      accent:
                        'border-amber-500/40 hover:border-amber-400 bg-amber-500/10 text-amber-300',
                      preview: (
                        <div className="flex items-end gap-1">
                          <img
                            src="/assets/scout/phase0.png"
                            alt="Scout Cat"
                            className="h-20 w-20 -scale-x-100 object-contain drop-shadow-[0_6px_10px_rgba(0,0,0,0.6)]"
                          />
                          <img
                            src="/assets/castles/cat-castle.png"
                            alt="Cat Castle"
                            className="h-20 w-20 object-contain drop-shadow-[0_6px_10px_rgba(0,0,0,0.6)]"
                          />
                        </div>
                      ),
                    },
                    {
                      id: 'enemies' as AdminTab,
                      route: '/admin/evils',
                      title: 'Evils',
                      count: `${bundle.enemies.length} Units`,
                      desc: 'Edit enemy stats, rigs, layer animations, and live scale.',
                      icon: Skull,
                      accent:
                        'border-rose-500/40 hover:border-rose-400 bg-rose-500/10 text-rose-300',
                      preview: (() => {
                        const showcase =
                          bundle.enemies.find((e) => e.spriteKey === 'skull_brute') ??
                          bundle.enemies[0];
                        return (
                          <div className="flex items-center gap-2">
                            {showcase && (
                              <EnemyAvatar
                                trait={showcase.trait}
                                spriteKey={showcase.spriteKey}
                                hasShield={(showcase.shieldHp ?? 0) > 0}
                                size={76}
                                animated
                                sizePx={showcase.sizePx}
                                rigConfig={showcase.rigConfig}
                              />
                            )}
                            <img
                              src="/assets/castles/evil-castle.png"
                              alt="Evil Castle"
                              className="h-20 w-20 object-contain drop-shadow-[0_6px_10px_rgba(0,0,0,0.6)]"
                            />
                          </div>
                        );
                      })(),
                    },
                    {
                      id: 'gamemodes' as AdminTab,
                      route: '/admin/modes',
                      title: 'Gamemodes & Waves',
                      count: `${bundle.gamemodes.length} Modes`,
                      desc: 'Build waves with the multi-track timeline and spawn simulator.',
                      icon: Swords,
                      accent:
                        'border-sky-500/40 hover:border-sky-400 bg-sky-500/10 text-sky-300',
                      preview: (
                        <div className="flex items-end gap-1">
                          <img
                            src="/assets/modes/easy.png"
                            alt="Easy"
                            className="h-20 w-16 object-contain drop-shadow-[0_6px_10px_rgba(0,0,0,0.6)]"
                          />
                          <img
                            src="/assets/modes/hell.png"
                            alt="Hell"
                            className="h-24 w-20 object-contain drop-shadow-[0_6px_12px_rgba(0,0,0,0.65)]"
                          />
                        </div>
                      ),
                    },
                  ]
                ).map((card) => {
                  const Icon = card.icon;
                  return (
                    <button
                      key={card.id}
                      type="button"
                      onClick={() => selectTab(card.id)}
                      className={`group flex items-center justify-between gap-4 rounded-2xl border-2 p-5 text-left transition hover:-translate-y-0.5 ${card.accent}`}
                    >
                      <div className="flex min-w-0 flex-1 flex-col justify-between gap-3">
                        <div className="flex items-center gap-2">
                          <Icon className="h-5 w-5 shrink-0" />
                          <span className="rounded-full bg-black/35 px-2 py-0.5 font-mono text-[10px] text-zinc-300">
                            {card.route}
                          </span>
                        </div>
                        <div>
                          <div className="text-lg font-extrabold text-white">{card.title}</div>
                          <div className="text-xs font-bold opacity-90">{card.count}</div>
                        </div>
                        <p className="text-xs leading-relaxed text-zinc-300">{card.desc}</p>
                        <div className="flex items-center gap-1 text-xs font-bold text-white">
                          <Compass className="h-3.5 w-3.5" />
                          Open {card.title}
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center justify-center rounded-xl bg-black/25 p-2 transition group-hover:scale-105">
                        {card.preview}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
        {tab === 'maps' && (
          <MapEditor
            maps={bundle.maps}
            onChange={(maps) => onUpdateBundle({ ...bundle, maps })}
          />
        )}
        {tab === 'gamemodes' && (
          <div className="h-full overflow-y-auto pr-1">
            <GamemodeEditor
              gamemodes={bundle.gamemodes}
              enemies={bundle.enemies}
              onChange={(gamemodes) => onUpdateBundle({ ...bundle, gamemodes })}
            />
          </div>
        )}
        {tab === 'towers' && (
          <div className="h-full overflow-y-auto pr-1">
            <TowerEditor
              towers={bundle.towers}
              onChange={(towers) => onUpdateBundle({ ...bundle, towers })}
            />
          </div>
        )}
        {tab === 'enemies' && (
          <div className="h-full overflow-y-auto pr-1">
            <EnemyEditor
              enemies={bundle.enemies}
              onChange={(enemies) => onUpdateBundle({ ...bundle, enemies })}
            />
          </div>
        )}
      </div>

      {/* Scoped Reset Confirmation Modal */}
      {confirmResetOpen && (() => {
        const labelMap: Record<AdminTab, string> = {
          home: 'All Admin Data',
          maps: 'Maps',
          towers: 'Cats',
          enemies: 'Evils',
          gamemodes: 'Gamemodes & Waves',
        };
        const targetLabel = labelMap[tab];
        const handleConfirmReset = () => {
          if (tab === 'home') {
            onResetDefaults();
          } else {
            const defaults = createDefaultBundle();
            if (tab === 'maps') onUpdateBundle({ ...bundle, maps: defaults.maps });
            if (tab === 'towers') onUpdateBundle({ ...bundle, towers: defaults.towers });
            if (tab === 'enemies') onUpdateBundle({ ...bundle, enemies: defaults.enemies });
            if (tab === 'gamemodes') onUpdateBundle({ ...bundle, gamemodes: defaults.gamemodes });
          }
          setConfirmResetOpen(false);
          setNotice(`Reset ${targetLabel} to defaults.`);
        };
        return (
          <div
            onClick={() => setConfirmResetOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm select-none"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-2xl border-2 border-zinc-700 bg-zinc-900 p-6 text-white shadow-2xl"
            >
              <div className="mb-3 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-red-500/20 text-red-400">
                  <RotateCcw className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold">Reset {targetLabel}?</h3>
                  <p className="text-xs text-zinc-400">
                    {tab === 'home'
                      ? 'This will reset Maps, Cats, Evils, and Gamemodes to defaults.'
                      : `Only ${targetLabel} (what is currently on screen) will be reset to defaults.`}
                  </p>
                </div>
              </div>
              <div className="mt-5 flex justify-end gap-2.5">
                <button
                  onClick={() => setConfirmResetOpen(false)}
                  className="pixel-btn bg-zinc-700 px-4 py-2 text-xs font-extrabold text-white hover:bg-zinc-600"
                >
                  No
                </button>
                <button
                  onClick={handleConfirmReset}
                  className="pixel-btn bg-red-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-red-500"
                >
                  Yes, Reset
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
