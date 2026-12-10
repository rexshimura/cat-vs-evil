import React, { useState } from 'react';
import {
  BookOpen,
  Crosshair,
  Eye,
  Heart,
  Ruler,
  Shield,
  Sparkles,
  Swords,
  X,
  Zap,
} from 'lucide-react';
import { CAT_BALANCE } from '../config/unitBalance';
import { DEFAULT_GAMEMODES, DEFAULT_MAPS } from '../data/defaults';
import { getEnemySpriteHeight } from '../engine/VectorArt';
import {
  EnemyConfig,
  EnemyTrait,
  GamemodeConfig,
  MapConfig,
  MapTheme,
  THEME_LABELS,
  TowerConfig,
} from '../types/game';
import { AlmanacPreview } from './AlmanacPreview';
import { CatAvatar } from './CatAvatar';
import { FishGemIcon, PawCoinIcon } from './CurrencyIcon';
import { CUSTOM_VARIANT_KEYS, EnemyAvatar, getEnemySpriteUrl } from './EnemyAvatar';

interface Props {
  towers: TowerConfig[];
  enemies: EnemyConfig[];
  maps?: MapConfig[];
  gamemodes?: GamemodeConfig[];
  onClose: () => void;
}

interface AlmanacWorldEntry {
  worldNum: number;
  theme: MapTheme;
  imageUrl: string;
  glowColor: string;
  badgeClass: string;
  lore: string;
}

const ALMANAC_WORLDS: AlmanacWorldEntry[] = [
  {
    worldNum: 1,
    theme: 'grass',
    imageUrl: '/assets/worlds/world-grass.png',
    glowColor: 'rgba(74, 222, 128, 0.30)',
    badgeClass: 'bg-emerald-600 text-white border-emerald-900',
    lore: 'Floating emerald meadows crowned by the Cat Bastion — sunlit trails, mossy cliffs, and breezy orchards.',
  },
  {
    worldNum: 2,
    theme: 'desert',
    imageUrl: '/assets/worlds/world-desert.png',
    glowColor: 'rgba(251, 146, 60, 0.30)',
    badgeClass: 'bg-amber-600 text-white border-amber-900',
    lore: 'Sun-baked sandstone spires and ancient ruined colonnades swept by warm desert winds.',
  },
  {
    worldNum: 3,
    theme: 'obsidian',
    imageUrl: '/assets/worlds/world-obsidian.png',
    glowColor: 'rgba(167, 139, 250, 0.32)',
    badgeClass: 'bg-purple-800 text-white border-purple-950',
    lore: 'Haunted basalt peaks lit by a pale moon, twisted deadwood, and eerie midnight fog.',
  },
];

function getDifficultyVisual(mode: GamemodeConfig): {
  imageUrl: string;
  glowColor: string;
  badgeClass: string;
} {
  const key = `${mode.id} ${mode.name}`.toLowerCase();
  if (key.includes('challenge') || key.includes('casual')) {
    return {
      imageUrl: '/assets/modes/casual.png',
      glowColor: 'rgba(251, 191, 36, 0.32)',
      badgeClass: 'bg-amber-500 text-zinc-950 border-amber-800',
    };
  }
  if (key.includes('hell') || key.includes('hard')) {
    return {
      imageUrl: '/assets/modes/hell.png',
      glowColor: 'rgba(239, 68, 68, 0.34)',
      badgeClass: 'bg-red-600 text-white border-red-900',
    };
  }
  if (key.includes('fallen')) {
    return {
      imageUrl: '/assets/modes/fallen.png',
      glowColor: 'rgba(96, 165, 250, 0.32)',
      badgeClass: 'bg-sky-700 text-white border-sky-950',
    };
  }
  if (key.includes('anomaly') || key.includes('insane')) {
    return {
      imageUrl: '/assets/modes/anomaly.png',
      glowColor: 'rgba(168, 85, 247, 0.36)',
      badgeClass: 'bg-purple-700 text-white border-purple-950',
    };
  }
  return {
    imageUrl: '/assets/modes/easy.png',
    glowColor: 'rgba(74, 222, 128, 0.30)',
    badgeClass: 'bg-emerald-600 text-white border-emerald-900',
  };
}

const SPRITE_LORE: Record<string, string> = {
  // Active Roster: Monsters 1–10
  monster_1: 'Monster 1 — Gloom Mosquito: a swift winged pest with a segmented tail that darts overhead.',
  monster_2: 'Monster 2 — Dread Wasp: armored giant hornet that splits into 2 Shadow Bats when defeated.',
  monster_3: 'Monster 3 — Shadow Bat: stealthy nocturnal flyer invisible to normal towers without Hidden Detection.',
  monster_4: 'Monster 4 — Acid Demon: winged crimson Miniboss spewing toxic bile and summoning Chompers.',
  monster_5: 'Monster 5 — Winged Cyclops: colossal flying Main Boss with a massive shield barrier and relentless summons.',
  monster_6: 'Monster 6 — Chomper: spiky-backed jaw walker that marches relentlessly down the lane.',
  monster_7: 'Monster 7 — Skull Imp: horned skull-faced walker with glowing pale eyes and tough hide.',
  skull_brute:
    'Skull Brute — Hulking armored Skull Imp tank with a horned skull pauldron and massive spiked bone club.',
  skull_summoner:
    'Skull Summoner — Floating hooded necromancer Skull Imp wielding a horned bone staff and conjuring 4 Wraths.',
  wrath:
    'Wrath — Flaming green spirit-skull summoned in packs of 4 by the Skull Summoner.',
  monster_7_brute:
    'Skull Brute — Oversized, iron-armored Skull Imp tank that marches slowly with massive HP.',
  monster_7_summoner:
    'Skull Summoner — Necromancer Skull Imp wielding a soul-orb staff that summons 4 Skeletons.',
  monster_7_skeleton:
    'Skeleton — Fast, brittle undead bone minion summoned in packs of 4 by the Skull Summoner.',
  monster_8: 'Monster 8 — Stalker: lean, razor-toothed reptilian sprinter with a whipping tail.',
  monster_8_rusher:
    'Rusher — Heavy shielded Stalker variant with darker hide and a towering front shield; rushes in for 3 seconds, stops for 2 seconds, then walks slowly afterwards.',
  monster_8_stealth:
    'Stealth — Pitch-black Shadow variant of the Stalker that slips past normal towers unseen. Requires Hidden Detection.',
  monster_9: 'Monster 9 — Spiked Grub: heavy multi-legged armored caterpillar tank built to soak massive fire.',
  monster_10: 'Monster 10 — Cyclops Brute: spiny one-eyed frontliner protected by a regenerating energy shield.',
  // Legacy Archive (Dev Mode Only)
  blob: 'Legacy — A bouncy green slime grunt that slides in short bursts.',
  blob_fast: 'A nimble teal-green slime that darts forward in rapid short bursts and pauses.',
  blob_walker: 'A sturdy, steady-paced mossy blob that oozes relentlessly down the trail.',
  blob_split: 'A fractured green blob with a cracked center — splits into 2 Mini Blobs when defeated.',
  blob_mini: 'A tiny, fast-hopping Mini Blob spawned from a defeated Splitting Blob.',
  blob_box: 'Pushes a skull-marked wooden crate down the road — when destroyed, 3 random enemy blobs burst out!',
  blob_summoner: 'Hooded rune-etched blob that stops completely while summoning 4 Fast Blobs one by one.',
  blob_shield: 'A large, heavily armored blob carrying a spiked eye-shield that absorbs heavy incoming fire.',
  blob_fat: 'An incredibly massive, slow-moving green blob packed with high health.',
  blob_slender: 'A tall, stretched-out stealthy blob that slips past normal towers. Requires Hidden Detection.',
  blob_sludge: 'An ancient, heavily armored Miniboss blob oozing dark toxic sludge and summoning reinforcements.',
  blob_boss: 'A colossal, world-ending mountain of oozing rage that summons armies and crushes everything in its path.',
  // Hard Mode: Purple Demon Legion
  imp: 'Hard Mode — The baseline Demon Legion grunt, small, squat, and grinning with stubby crimson horns.',
  demon: 'Taller, leaner, and more aggressive than an Imp — broad shoulders, curved horns, razor claws, and a barbed tail.',
  anomaly: 'Unstable and asymmetrical, crowned with floating violet crystal shards and crackling with volatile magenta energy.',
  crawler: 'Low-profile arachnid rusher with elongated razor legs and swept-back horns built to blitz the frontline.',
  golem: 'Massive hulking tank armored in jagged dark-purple slate rocks with glowing crimson magma fissures.',
  split: 'Twin-bodied purple slime-demon with a glowing seam down the middle — divides into 2 Split Halves on death.',
  split2: 'Second stage of a fractured Split — bursts apart into 2 bouncy one-eyed Slimelets when defeated.',
  split3: 'Tiny, hyperactive third-phase Slimelet that hops rapidly toward the Cat Castle. AoE splash excels here.',
  armageddon: 'Bloated molten-core behemoth packed with glowing fissures — erupts into 3 random Demon Legion grunts when popped!',
  necromancer: 'Hunched skeletal caster in tattered dark-violet robes wielding a gnarled soul-orb staff that summons Imps.',
  shield: 'Disciplined frontliner carrying a massive rune-carved dark-stone tower shield that absorbs heavy fire.',
  shadow: 'Sleek, wispy spectral stalker — completely invisible to normal towers. Requires Hidden Detection (Scout LVL 2+ Goggles or Ninja Cat).',
  warden: 'Armored broad-shouldered Miniboss enforcer in spiked purple-iron pauldrons wielding heavy spiked flail chains.',
  gravedigger: 'Towering Main Boss centerpiece — cloaked in tattered undertaker rags, wielding a massive rune-etched demonic shovel and soul lantern.',
  normal: 'Insane Mode Exclusive — The Locust, an uncanny towering pitch-black anomaly with hollow eyes and spindly limbs.',
  quick: 'Insane Mode Exclusive — The Skitterer, a frantic four-limbed crawler with a crooked grinning mask that sprints down the path.',
  heavy: 'Insane Mode Exclusive — The Husk, a hulking charcoal brute with ribcage armor and a weeping porcelain face sunk into its chest.',
};

const TRAIT_LORE: Record<EnemyTrait, string> = {
  normal: 'Baseline frontline invader marching steadily toward the Cat Castle.',
  quick: 'Fast frontline rusher that sprints down the road.',
  heavy: 'Massive armored tank with high health.',
  split: 'Splits into multiple smaller minions upon defeat. AoE Bombacat splash excels here.',
  boxed: 'Unstable carrier that bursts open into extra enemies when destroyed.',
  necromancer: 'Dark caster that periodically summons extra minions onto the battlefield.',
  shield: 'Protected by an absorptive barrier that must be depleted before its HP takes damage.',
  shadow: 'Stealthy spectral stalker — requires Hidden Detection (Scout LVL 2+ Goggles or Ninja Cat).',
  boss: 'Towering commander with colossal HP, shield barrier, and periodic minion summons.',
};

export const AlmanacModal: React.FC<Props> = ({
  towers,
  enemies,
  maps = DEFAULT_MAPS,
  gamemodes = DEFAULT_GAMEMODES,
  onClose,
}) => {
  const [tab, setTab] = useState<'cats' | 'evils' | 'worlds' | 'difficulties'>('cats');
  const [selectedTowerId, setSelectedTowerId] = useState(towers[0]?.id ?? '');
  const [selectedEnemyId, setSelectedEnemyId] = useState(enemies[0]?.id ?? '');
  const [selectedWorldTheme, setSelectedWorldTheme] = useState<MapTheme>(ALMANAC_WORLDS[0].theme);
  const [selectedModeId, setSelectedModeId] = useState(gamemodes[0]?.id ?? '');
  const [previewPhase, setPreviewPhase] = useState<number>(0);
  const [catAnimMode, setCatAnimMode] = useState<'idle' | 'shoot'>('shoot');
  const [enemyHitTrigger, setEnemyHitTrigger] = useState(0);
  const [showSizeCompare, setShowSizeCompare] = useState(false);

  const selectedTower = towers.find((t) => t.id === selectedTowerId) ?? towers[0];
  const selectedEnemy = enemies.find((e) => e.id === selectedEnemyId) ?? enemies[0];
  const selectedWorld =
    ALMANAC_WORLDS.find((w) => w.theme === selectedWorldTheme) ?? ALMANAC_WORLDS[0];
  const selectedMode = gamemodes.find((m) => m.id === selectedModeId) ?? gamemodes[0];

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm select-none"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="ui-wood-frame relative flex h-[84vh] max-h-[680px] w-full max-w-5xl flex-col"
      >
        {/* Top Book Ribbon Header */}
        <div className="mb-2.5 flex shrink-0 flex-wrap items-center justify-between gap-3 px-2 pt-1">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-[#241c29] bg-[#e8b84b] text-[#2b211c] shadow">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-xl font-extrabold tracking-tight text-white drop-shadow-[0_2px_0_#1b141f]">
                FIELD ALMANAC
              </h2>
              <p className="text-xs font-medium text-zinc-300">
                Illustrated guide to Cat Defenders & Evil Forces
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setTab('cats')}
              className={`pixel-btn px-4 py-2 text-xs ${
                tab === 'cats' ? 'ui-btn-green' : 'ui-btn-purple opacity-80'
              }`}
            >
              CATS ({towers.length})
            </button>
            <button
              onClick={() => setTab('evils')}
              className={`pixel-btn px-4 py-2 text-xs ${
                tab === 'evils' ? 'ui-btn-red' : 'ui-btn-purple opacity-80'
              }`}
            >
              EVILS ({enemies.length})
            </button>
            <button
              onClick={() => setTab('worlds')}
              className={`pixel-btn px-4 py-2 text-xs ${
                tab === 'worlds' ? 'ui-btn-blue' : 'ui-btn-purple opacity-80'
              }`}
            >
              WORLDS ({ALMANAC_WORLDS.length})
            </button>
            <button
              onClick={() => setTab('difficulties')}
              className={`pixel-btn px-4 py-2 text-xs ${
                tab === 'difficulties' ? 'ui-btn-brown' : 'ui-btn-purple opacity-80'
              }`}
            >
              DIFFICULTIES ({gamemodes.length})
            </button>
            <button
              onClick={onClose}
              className="pixel-btn ui-btn-red ml-1 flex h-10 w-10 items-center justify-center p-0"
              title="Close Almanac"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Open Two-Page Parchment Spread */}
        <div className="ui-parchment relative grid min-h-0 flex-1 overflow-hidden md:grid-cols-[290px_1fr]">
          {/* Subtle Center Book Spine Shadow */}
          <div className="pointer-events-none absolute inset-y-0 left-[290px] hidden w-6 -translate-x-3 bg-gradient-to-r from-transparent via-[#876035]/20 to-transparent md:block" />

          {/* LEFT PAGE: Roster List */}
          <div className="flex min-h-0 flex-col border-b-2 border-[#c7b089] bg-[#efe0bf]/60 p-4 md:border-b-0 md:border-r-2">
            <div className="mb-2.5 flex items-center justify-between px-1">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#6e5a44]">
                {tab === 'cats'
                  ? 'Cat Defenders'
                  : tab === 'evils'
                    ? 'Evil Forces'
                    : tab === 'worlds'
                      ? 'Floating Worlds'
                      : 'Difficulty Statues'}
              </span>
              <span className="font-mono-num text-[11px] font-bold text-[#8f775c]">
                {tab === 'cats'
                  ? towers.length
                  : tab === 'evils'
                    ? enemies.length
                    : tab === 'worlds'
                      ? ALMANAC_WORLDS.length
                      : gamemodes.length}{' '}
                Entries
              </span>
            </div>

            <div className="min-h-0 flex-1 space-y-2 overflow-y-auto pr-1">
              {tab === 'cats' &&
                towers.map((t) => {
                  const active = t.id === selectedTower?.id;
                  return (
                    <button
                      key={t.id}
                      onClick={() => {
                        setSelectedTowerId(t.id);
                        setPreviewPhase(0);
                      }}
                      className={`flex w-full items-center gap-3 rounded-xl border-2 p-2.5 text-left transition ${
                        active
                          ? 'border-[#5c3376] bg-[#fbf4e4] shadow-[0_3px_0_rgba(92,51,118,0.3)]'
                          : 'border-[#c7b089] bg-[#f5e8cc]/70 hover:border-[#876035] hover:bg-[#fbf4e4]'
                      }`}
                    >
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-[#c7b089] bg-[#e6d4b1]">
                        <CatAvatar towerId={t.id} size={44} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className="truncate text-sm font-extrabold text-[#2b211c]">
                            {t.name}
                          </span>
                          <span
                            className={`rounded-full px-1.5 py-0.5 text-[9px] font-extrabold uppercase ${
                              t.unitType === 'hill'
                                ? 'bg-purple-200 text-purple-900'
                                : 'bg-emerald-200 text-emerald-900'
                            }`}
                          >
                            {t.unitType}
                          </span>
                        </div>
                        <div className="font-mono-num mt-1 flex items-center gap-2 text-[11px] font-bold text-[#6e5a44]">
                          <span className="flex items-center gap-0.5 text-amber-800">
                            <PawCoinIcon className="h-3.5 w-3.5" />
                            {t.price}
                          </span>
                          {(t.fishCost ?? 0) > 0 && (
                            <span className="flex items-center gap-0.5 text-sky-700">
                              <FishGemIcon className="h-3.5 w-3.5" />
                              {t.fishCost}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })}

              {tab === 'evils' && (
                <div className="grid grid-cols-2 gap-2">
                  {enemies.map((en) => {
                    const active = en.id === selectedEnemy?.id;
                    const modeBadge =
                      en.modeTag === 'legacy'
                        ? { text: 'Legacy', cls: 'bg-zinc-700 text-zinc-200' }
                        : en.modeTag === 'insane'
                          ? { text: 'Insane', cls: 'bg-[#241c29] text-rose-300' }
                          : en.modeTag === 'hard'
                            ? { text: 'Hard', cls: 'bg-purple-700 text-purple-100' }
                            : { text: 'Active', cls: 'bg-emerald-600/95 text-white' };
                    return (
                      <button
                        key={en.id}
                        onClick={() => setSelectedEnemyId(en.id)}
                        title={en.name}
                        className={`group relative flex aspect-square items-center justify-center overflow-hidden rounded-xl border-2 p-2 transition ${
                          active
                            ? 'border-[#a63631] bg-gradient-to-b from-[#faf2e1] to-[#e6d5b5] shadow-[0_3px_0_rgba(166,54,49,0.35)] ring-1 ring-[#a63631]/40'
                            : 'border-[#c7b089] bg-gradient-to-b from-[#f3ead8] to-[#dcd0ba] hover:border-[#876035] hover:brightness-105'
                        }`}
                      >
                        <span
                          className={`pointer-events-none absolute right-1 top-1 z-10 rounded-full px-1.5 py-[1px] text-[7.5px] font-black uppercase leading-tight tracking-wide shadow-sm ${modeBadge.cls}`}
                        >
                          {modeBadge.text}
                        </span>

                        <EnemyAvatar
                          trait={en.trait}
                          spriteKey={en.spriteKey}
                          hasShield={(en.shieldHp ?? 0) > 0}
                          size={64}
                          animated
                          sizePx={en.sizePx}
                          rigConfig={en.rigConfig}
                        />

                        {/* Hover-only enemy name label (solid high-contrast pill) */}
                        <div className="pointer-events-none absolute inset-x-1 bottom-1 z-20 flex justify-center opacity-0 transition-opacity duration-150 group-hover:opacity-100">
                          <span className="max-w-full truncate rounded-md border border-[#140e1a] bg-[#241c29] px-2 py-0.5 text-[10px] font-extrabold text-[#fdf6e7] shadow-[0_2px_6px_rgba(0,0,0,0.45)]">
                            {en.name}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {tab === 'worlds' &&
                ALMANAC_WORLDS.map((w) => {
                  const active = w.theme === selectedWorld.theme;
                  const count = maps.filter((m) => m.theme === w.theme).length;
                  return (
                    <button
                      key={w.theme}
                      onClick={() => setSelectedWorldTheme(w.theme)}
                      className={`flex w-full items-center gap-3 rounded-xl border-2 p-2.5 text-left transition ${
                        active
                          ? 'border-[#5c3376] bg-gradient-to-b from-[#faf2e1] to-[#e6d5b5] shadow-[0_3px_0_rgba(92,51,118,0.35)] ring-1 ring-[#5c3376]/40'
                          : 'border-[#c7b089] bg-gradient-to-b from-[#f3ead8] to-[#dcd0ba] hover:border-[#876035]'
                      }`}
                    >
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg border border-[#3d3047] bg-[#1a1521] p-1">
                        <img
                          src={w.imageUrl}
                          alt={THEME_LABELS[w.theme]}
                          className="h-full w-full object-contain"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#6e5a44]">
                          World {w.worldNum}
                        </div>
                        <div className="truncate text-sm font-extrabold text-[#2b211c]">
                          {THEME_LABELS[w.theme]}
                        </div>
                        <div className="text-[11px] font-bold text-[#7a634b]">
                          {count} {count === 1 ? 'Map' : 'Maps'}
                        </div>
                      </div>
                    </button>
                  );
                })}

              {tab === 'difficulties' &&
                gamemodes.map((m) => {
                  const active = m.id === selectedMode?.id;
                  const vis = getDifficultyVisual(m);
                  return (
                    <button
                      key={m.id}
                      onClick={() => setSelectedModeId(m.id)}
                      className={`flex w-full items-center gap-3 rounded-xl border-2 p-2.5 text-left transition ${
                        active
                          ? 'border-[#5c3376] bg-gradient-to-b from-[#faf2e1] to-[#e6d5b5] shadow-[0_3px_0_rgba(92,51,118,0.35)] ring-1 ring-[#5c3376]/40'
                          : 'border-[#c7b089] bg-gradient-to-b from-[#f3ead8] to-[#dcd0ba] hover:border-[#876035]'
                      }`}
                    >
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg border border-[#3d3047] bg-[#151219] p-1">
                        <img
                          src={vis.imageUrl}
                          alt={m.name}
                          className="h-full w-full object-contain"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-extrabold text-[#2b211c]">
                          {m.name}
                        </div>
                        <div className="text-[11px] font-bold text-[#7a634b]">
                          {m.comingSoon ? 'Coming Soon' : `${m.waves.length} Waves`}
                        </div>
                      </div>
                    </button>
                  );
                })}
            </div>
          </div>

          {/* RIGHT PAGE: Illustrated Collector Dossier */}
          <div className="min-h-0 flex-1 overflow-y-auto p-6">
            {tab === 'cats' && selectedTower && (
              <div className="flex flex-col gap-5">
                {/* Top Live Animated Showcase & Bio */}
                <div className="flex flex-wrap items-center gap-5">
                  <div className="flex flex-col items-center gap-2">
                    <div className="overflow-hidden rounded-2xl border-[3px] border-[#876035] bg-gradient-to-b from-[#d9efc2] to-[#b5dc8d] shadow-inner">
                      <AlmanacPreview
                        kind="cat"
                        tower={selectedTower}
                        phase={previewPhase}
                        mode={catAnimMode}
                      />
                    </div>
                    <div className="flex gap-1.5">
                      <button
                        onClick={() => setCatAnimMode('idle')}
                        className={`rounded-full px-3 py-0.5 text-[10px] font-extrabold uppercase transition ${
                          catAnimMode === 'idle'
                            ? 'bg-[#5c3376] text-white'
                            : 'border border-[#c7b089] bg-[#efe0bf] text-[#5b4836]'
                        }`}
                      >
                        Idle
                      </button>
                      <button
                        onClick={() => setCatAnimMode('shoot')}
                        className={`rounded-full px-3 py-0.5 text-[10px] font-extrabold uppercase transition ${
                          catAnimMode === 'shoot'
                            ? 'bg-[#5c3376] text-white'
                            : 'border border-[#c7b089] bg-[#efe0bf] text-[#5b4836]'
                        }`}
                      >
                        {selectedTower.attackType === 'farm' ? 'Release' : 'Shooting'}
                      </button>
                    </div>
                  </div>

                  <div className="min-w-[200px] flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-2xl font-extrabold text-[#2b211c]">
                        {selectedTower.name}
                      </h3>
                      <span
                        className={`inline-flex items-center rounded-full border-2 border-[#241c29] px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-wide shadow-[0_2px_0_#1b141f] ${
                          selectedTower.unitType === 'hill'
                            ? 'bg-gradient-to-b from-[#a855f7] to-[#7e22ce] text-white'
                            : 'bg-gradient-to-b from-[#6bc24e] to-[#4b8f33] text-white'
                        }`}
                      >
                        {selectedTower.unitType} Unit
                      </span>
                      <span className="inline-flex items-center rounded-full border-2 border-[#241c29] bg-gradient-to-b from-[#f0c259] to-[#c48e27] px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-[#2b211c] shadow-[0_2px_0_#1b141f]">
                        {selectedTower.attackType === 'aoe'
                          ? 'AoE Splash'
                          : selectedTower.attackType === 'farm'
                            ? 'Farm Cash'
                            : 'Single Target'}
                      </span>
                      <span className="inline-flex items-center rounded-full border-2 border-[#241c29] bg-gradient-to-b from-[#de5f57] to-[#a63631] px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-white shadow-[0_2px_0_#1b141f]">
                        {selectedTower.attackType === 'farm'
                          ? 'Economy'
                          : selectedTower.id === 'tower-scout'
                          ? 'Poke'
                          : selectedTower.id === 'tower-sniper'
                            ? 'Burst'
                            : selectedTower.id === 'tower-demoman'
                              ? 'Blast'
                              : selectedTower.id === 'tower-ninja'
                                ? 'Rapid'
                                : selectedTower.id === 'tower-wizard'
                                  ? 'Arcane'
                                  : (selectedTower.phases[0]?.speed ?? 1) < 0.65
                                    ? 'Burst'
                                    : 'Poke'}
                      </span>
                    </div>

                    <p className="mt-1.5 text-sm font-medium text-[#5b4836]">
                      {selectedTower.description}
                    </p>

                    {/* Phase Preview Selector */}
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {selectedTower.phases.map((p) => (
                        <button
                          key={p.phase}
                          onClick={() => setPreviewPhase(p.phase)}
                          className={`pixel-btn px-3 py-1 text-[11px] ${
                            previewPhase === p.phase ? 'ui-btn-purple' : 'ui-btn-gold opacity-75'
                          }`}
                        >
                          LVL {p.phase}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Phase Stats Card: Header (DPS Pill + Upgrade Pill) + 2 Columns x 3 Rows (Damage, Speed, Range) */}
                {(() => {
                  const st = selectedTower.phases[previewPhase] ?? selectedTower.phases[0];
                  const prev = previewPhase > 0 ? selectedTower.phases[previewPhase - 1] : null;
                  const currDps = Number((st.damage * st.speed).toFixed(1));

                  const isFarm = selectedTower.attackType === 'farm';
                  const statRows = isFarm
                    ? [
                        {
                          label: 'Amount',
                          icon: <PawCoinIcon className="h-4 w-4" />,
                          prevVal: prev ? (prev.waveCash ?? 0) : null,
                          currVal: st.waveCash ?? 0,
                          suffix: ' Paws',
                        },
                      ]
                    : [
                        {
                          label: 'Damage',
                          icon: <Swords className="h-4 w-4 text-red-700" />,
                          prevVal: prev ? prev.damage : null,
                          currVal: st.damage,
                          suffix: '',
                        },
                        {
                          label: 'Speed',
                          icon: <Zap className="h-4 w-4 text-amber-700" />,
                          prevVal: prev ? prev.speed : null,
                          currVal: st.speed,
                          suffix: '/s',
                        },
                        {
                          label: 'Range',
                          icon: <Crosshair className="h-4 w-4 text-stone-700" />,
                          prevVal: prev ? prev.range : null,
                          currVal: st.range,
                          suffix: '',
                        },
                      ];

                  const unlockedHidden = Boolean(st.canSeeHidden && !prev?.canSeeHidden);
                  const unlockedAbility = Boolean(st.abilityName && !prev?.abilityName);

                  return (
                    <div className="rounded-2xl border-2 border-[#c7b089] bg-[#fbf4e4] p-5 shadow-sm">
                      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[#e2cfa8] pb-3">
                        <span className="text-sm font-extrabold uppercase tracking-wide text-[#2b211c]">
                          LVL {st.phase} {st.phaseName ? `· ${st.phaseName}` : ''}
                        </span>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono-num inline-flex items-center rounded-full border-2 border-[#241c29] bg-gradient-to-b from-[#9d63c4] to-[#653587] px-3.5 py-1 text-xs font-extrabold text-white shadow-[inset_0_2px_0_rgba(255,255,255,0.28),0_2px_0_#1b141f]">
                            {isFarm ? `Per Wave: +${st.waveCash ?? 0}` : `DPS: ${currDps}`}
                          </span>
                          <span className="font-mono-num inline-flex items-center gap-1.5 rounded-full border-2 border-[#241c29] bg-gradient-to-b from-[#f0c259] to-[#c48e27] px-3.5 py-1 text-xs font-extrabold text-[#2b211c] shadow-[inset_0_2px_0_rgba(255,255,255,0.35),0_2px_0_#1b141f]">
                            <PawCoinIcon className="h-4 w-4" />
                            {st.phase === 0
                              ? `Deploy: ${selectedTower.price} Paws`
                              : `Upgrade: ${st.upgradeCost} Paws`}
                          </span>
                        </div>
                      </div>

                      {/* 2-Column Header */}
                      <div className="mb-2 grid grid-cols-2 gap-3 text-[11px] font-extrabold uppercase tracking-wider text-[#7a634b]">
                        <div className="px-2">
                          {prev ? `Previous (LVL ${prev.phase})` : 'Previous'}
                        </div>
                        <div className="px-2 text-[#2b211c]">Current (LVL {st.phase})</div>
                      </div>

                      {/* 3 Aligned Stat Rows */}
                      <div className="space-y-2">
                        {statRows.map((row) => {
                          const diff =
                            row.prevVal !== null
                              ? Number((row.currVal - row.prevVal).toFixed(2))
                              : 0;
                          return (
                            <div key={row.label} className="grid grid-cols-2 gap-3">
                              {/* Column 1: Previous Stat */}
                              <div className="flex items-center justify-between rounded-xl border border-[#e2cfa8] bg-[#f3e6cb]/70 px-3.5 py-2.5">
                                <span className="flex items-center gap-1.5 text-xs font-bold text-[#6e5a44]">
                                  {row.icon}
                                  {row.label}
                                </span>
                                <span className="font-mono-num text-base font-bold text-[#7a634b]">
                                  {row.prevVal !== null ? `${row.prevVal}${row.suffix}` : '—'}
                                </span>
                              </div>

                              {/* Column 2: Current Stat + Fixed-Width Delta Slot for Perfect Alignment */}
                              <div className="flex items-center justify-between rounded-xl border-2 border-[#c7b089] bg-[#f3e6cb] px-3.5 py-2.5">
                                <span className="flex items-center gap-1.5 text-xs font-bold text-[#2b211c]">
                                  {row.icon}
                                  {row.label}
                                </span>
                                <div className="flex items-center gap-2">
                                  <span className="font-mono-num text-right text-lg font-extrabold text-[#2b211c]">
                                    {row.currVal}
                                    {row.suffix}
                                  </span>
                                  {prev && (
                                    <div className="flex w-[64px] justify-end">
                                      {diff !== 0 ? (
                                        <span
                                          className={`font-mono-num inline-flex items-center justify-center rounded-full border-2 px-2 py-0.5 text-[10px] font-extrabold text-white ${
                                            diff > 0
                                              ? 'border-[#1b4332] bg-gradient-to-b from-[#82c65b] to-[#538c36] shadow-[0_2px_0_#143322]'
                                              : 'border-[#5c1614] bg-gradient-to-b from-[#e05b56] to-[#a63631] shadow-[0_2px_0_#3b0d0c]'
                                          }`}
                                        >
                                          {diff > 0 ? `+${diff}` : diff}
                                          {isFarm ? '' : row.suffix}
                                        </span>
                                      ) : (
                                        <span className="font-mono-num text-[11px] font-bold text-[#9c8468]">
                                          —
                                        </span>
                                      )}
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {(st.canSeeHidden || st.abilityName) && (
                        <div className="mt-4 flex flex-wrap gap-2.5">
                          {st.canSeeHidden && (
                            <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#241c29] bg-gradient-to-b from-[#6bc24e] to-[#488a32] px-3.5 py-1 text-xs font-extrabold text-white shadow-[inset_0_2px_0_rgba(255,255,255,0.28),0_3px_0_#1b141f]">
                              <Eye className="h-3.5 w-3.5" />
                              {unlockedHidden ? 'NEW: Hidden Detection' : 'Hidden Detection'}
                            </span>
                          )}
                          {st.abilityName && (
                            <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#241c29] bg-gradient-to-b from-[#9d63c4] to-[#653587] px-3.5 py-1 text-xs font-extrabold text-white shadow-[inset_0_2px_0_rgba(255,255,255,0.28),0_3px_0_#1b141f]">
                              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                              {unlockedAbility ? 'NEW: ' : ''}
                              {st.abilityName} ({st.abilityCooldown}s CD)
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>
            )}

            {tab === 'evils' && selectedEnemy && (
              <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-2.5">
                  <div
                    className={`w-full overflow-hidden rounded-2xl border-[3px] border-[#241c29] shadow-[inset_0_2px_8px_rgba(0,0,0,0.22),0_3px_0_rgba(36,28,41,0.2)] ${
                      selectedEnemy.modeTag === 'insane'
                        ? 'bg-gradient-to-b from-[#e5dccb] to-[#c7baa4]'
                        : 'bg-gradient-to-b from-[#ede4f5] to-[#d6c9e2]'
                    }`}
                  >
                    <AlmanacPreview
                      kind="enemy"
                      enemy={selectedEnemy}
                      hitTrigger={enemyHitTrigger}
                      fullWidth
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-2xl font-extrabold text-[#2b211c]">
                        {selectedEnemy.name}
                      </h3>
                      <span
                        className={`rounded-full border-2 border-[#241c29] px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-wide shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_2px_0_#1b141f] ${
                          selectedEnemy.trait === 'boss'
                            ? 'bg-gradient-to-b from-[#df524d] to-[#9c2824] text-white'
                            : 'bg-gradient-to-b from-[#f1e1bf] to-[#d9c195] text-[#4a3727]'
                        }`}
                      >
                        {selectedEnemy.bossTier === 'miniboss'
                          ? 'Miniboss'
                          : selectedEnemy.bossTier === 'boss'
                            ? 'Main Boss'
                            : selectedEnemy.trait}
                      </span>
                      {selectedEnemy.modeTag === 'insane' && (
                        <span className="rounded-full border-2 border-[#241c29] bg-gradient-to-b from-[#45394f] to-[#1f1826] px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-rose-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_2px_0_#1b141f]">
                          Insane Mode
                        </span>
                      )}
                      {selectedEnemy.modeTag === 'hard' && (
                        <span className="rounded-full border-2 border-[#241c29] bg-gradient-to-b from-[#7e22ce] to-[#4c1d95] px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-purple-100 shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_2px_0_#1b141f]">
                          Hard Mode
                        </span>
                      )}
                      {selectedEnemy.modeTag === 'legacy' && (
                        <span className="rounded-full border-2 border-[#241c29] bg-gradient-to-b from-zinc-600 to-zinc-800 px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-zinc-200 shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_2px_0_#1b141f]">
                          Legacy (Dev Mode)
                        </span>
                      )}
                      {selectedEnemy.modeTag === 'easy' && (
                        <span className="rounded-full border-2 border-[#241c29] bg-gradient-to-b from-[#22c55e] to-[#15803d] px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_2px_0_#1b141f]">
                          Active Roster
                        </span>
                      )}
                      {selectedEnemy.hidden && (
                        <span className="rounded-full border-2 border-[#241c29] bg-gradient-to-b from-[#8b55b3] to-[#562e75] px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_2px_0_#1b141f]">
                          Hidden
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        onClick={() => setEnemyHitTrigger((n) => n + 1)}
                        className="rounded-full border-2 border-[#241c29] bg-gradient-to-b from-[#f7ecd2] to-[#e1cda3] px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-[#4a3727] shadow-[inset_0_1px_0_rgba(255,255,255,0.6),0_2px_0_#1b141f] transition hover:brightness-105 active:translate-y-[1px]"
                      >
                        Test Hit Flash
                      </button>
                      <button
                        onClick={() => setShowSizeCompare(true)}
                        className="inline-flex items-center gap-1 rounded-full border-2 border-[#241c29] bg-gradient-to-b from-[#1e3a5f] to-[#0d223d] px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-sky-100 shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_2px_0_#1b141f] transition hover:brightness-110 active:translate-y-[1px]"
                      >
                        <Ruler className="h-3 w-3 text-sky-300" />
                        Size Chart
                      </button>
                    </div>
                  </div>
                  <p className="text-sm font-medium leading-relaxed text-[#5b4836]">
                    {(selectedEnemy.spriteKey && SPRITE_LORE[selectedEnemy.spriteKey]) ||
                      TRAIT_LORE[selectedEnemy.trait]}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-xl border-2 border-[#c7b089] bg-[#fbf4e4] p-3 text-center">
                    <div className="flex items-center justify-center gap-1 text-[11px] font-bold uppercase text-[#6e5a44]">
                      <Heart className="h-3.5 w-3.5 text-red-600" />
                      Health
                    </div>
                    <div className="font-mono-num mt-1 text-xl font-extrabold text-[#2b211c]">
                      {selectedEnemy.hp}
                    </div>
                  </div>
                  <div className="rounded-xl border-2 border-[#c7b089] bg-[#fbf4e4] p-3 text-center">
                    <div className="flex items-center justify-center gap-1 text-[11px] font-bold uppercase text-[#6e5a44]">
                      <Shield className="h-3.5 w-3.5 text-sky-600" />
                      Shield
                    </div>
                    <div className="font-mono-num mt-1 text-xl font-extrabold text-[#2b211c]">
                      {selectedEnemy.shieldHp ?? 0}
                    </div>
                  </div>
                  <div className="rounded-xl border-2 border-[#c7b089] bg-[#fbf4e4] p-3 text-center">
                    <div className="flex items-center justify-center gap-1 text-[11px] font-bold uppercase text-[#6e5a44]">
                      <Zap className="h-3.5 w-3.5 text-amber-700" />
                      Speed
                    </div>
                    <div className="font-mono-num mt-1 text-xl font-extrabold text-[#2b211c]">
                      {selectedEnemy.speed}
                    </div>
                  </div>
                  <div className="rounded-xl border-2 border-[#c7b089] bg-[#fbf4e4] p-3 text-center">
                    <div className="flex items-center justify-center gap-1 text-[11px] font-bold uppercase text-[#6e5a44]">
                      <PawCoinIcon className="h-4 w-4" />
                      Reward
                    </div>
                    <div className="font-mono-num mt-1 text-xl font-extrabold text-[#2b211c]">
                      +{selectedEnemy.reward}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {tab === 'worlds' && (() => {
              const worldMaps = maps.filter((m) => m.theme === selectedWorld.theme);
              return (
                <div className="flex flex-col gap-5">
                  <div className="flex flex-wrap items-center gap-5">
                    <div
                      className="relative flex h-64 w-64 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-[3px] border-[#3d3047] bg-[#151219] p-3 shadow-inner"
                      style={{
                        background: `radial-gradient(circle at 50% 45%, ${selectedWorld.glowColor} 0%, #151219 72%)`,
                      }}
                    >
                      <img
                        src={selectedWorld.imageUrl}
                        alt={THEME_LABELS[selectedWorld.theme]}
                        className="h-full w-full object-contain drop-shadow-[0_14px_18px_rgba(0,0,0,0.8)]"
                      />
                    </div>

                    <div className="min-w-[200px] flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-2xl font-extrabold text-[#2b211c]">
                          {THEME_LABELS[selectedWorld.theme]}
                        </h3>
                        <span
                          className={`inline-flex items-center rounded-full border-2 px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-wide ${selectedWorld.badgeClass}`}
                        >
                          World {selectedWorld.worldNum}
                        </span>
                      </div>
                      <p className="mt-2 text-sm leading-relaxed text-[#5b4836]">
                        {selectedWorld.lore}
                      </p>
                      <div className="mt-3 text-xs font-extrabold uppercase tracking-wider text-[#6e5a44]">
                        {worldMaps.length} {worldMaps.length === 1 ? 'Battlefield' : 'Battlefields'}
                      </div>
                    </div>
                  </div>

                  {worldMaps.length > 0 && (
                    <div className="grid gap-2 sm:grid-cols-2">
                      {worldMaps.map((m) => (
                        <div
                          key={m.id}
                          className="flex items-center justify-between rounded-xl border-2 border-[#c7b089] bg-[#fbf4e4] px-3.5 py-2.5"
                        >
                          <span className="text-xs font-extrabold text-[#2b211c]">{m.name}</span>
                          <span className="rounded-full bg-[#e6d4b1] px-2 py-0.5 text-[10px] font-bold uppercase text-[#5b4836]">
                            {m.difficultyLabel}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })()}

            {tab === 'difficulties' && selectedMode && (() => {
              const vis = getDifficultyVisual(selectedMode);
              const isComingSoon = Boolean(selectedMode.comingSoon);
              const maxFish = selectedMode.waves.length * 10 + 50;
              return (
                <div className="flex flex-col gap-5">
                  <div className="flex flex-wrap items-center gap-5">
                    <div
                      className="relative flex h-64 w-64 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-[3px] border-[#3d3047] bg-[#151219] p-3 shadow-inner"
                      style={{
                        background: `radial-gradient(circle at 50% 45%, ${vis.glowColor} 0%, #151219 72%)`,
                      }}
                    >
                      <img
                        src={vis.imageUrl}
                        alt={selectedMode.name}
                        className="h-full w-full object-contain drop-shadow-[0_14px_20px_rgba(0,0,0,0.85)]"
                      />
                    </div>

                    <div className="min-w-[200px] flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-2xl font-extrabold text-[#2b211c]">
                          {selectedMode.name}
                        </h3>
                        <span
                          className={`inline-flex items-center rounded-full border-2 px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-wide ${vis.badgeClass}`}
                        >
                          {isComingSoon ? 'Coming Soon' : `${selectedMode.waves.length} Waves`}
                        </span>
                      </div>
                      <p className="mt-2 text-sm leading-relaxed text-[#5b4836]">
                        {selectedMode.description}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <div className="rounded-xl border-2 border-[#c7b089] bg-[#fbf4e4] p-3 text-center">
                      <div className="text-[11px] font-bold uppercase text-[#6e5a44]">Waves</div>
                      <div className="font-mono-num mt-1 text-xl font-extrabold text-[#2b211c]">
                        {isComingSoon ? 'TBA' : selectedMode.waves.length}
                      </div>
                    </div>
                    <div className="rounded-xl border-2 border-[#c7b089] bg-[#fbf4e4] p-3 text-center">
                      <div className="text-[11px] font-bold uppercase text-[#6e5a44]">
                        Starting Paws
                      </div>
                      <div className="font-mono-num mt-1 text-xl font-extrabold text-[#2b211c]">
                        {isComingSoon ? 'TBA' : selectedMode.startingCash}
                      </div>
                    </div>
                    <div className="rounded-xl border-2 border-[#c7b089] bg-[#fbf4e4] p-3 text-center">
                      <div className="text-[11px] font-bold uppercase text-[#6e5a44]">
                        Base Health
                      </div>
                      <div className="font-mono-num mt-1 text-xl font-extrabold text-[#2b211c]">
                        {isComingSoon ? 'TBA' : `${selectedMode.baseHp} HP`}
                      </div>
                    </div>
                    <div className="rounded-xl border-2 border-[#c7b089] bg-[#fbf4e4] p-3 text-center">
                      <div className="text-[11px] font-bold uppercase text-[#6e5a44]">
                        Victory Fish
                      </div>
                      <div className="font-mono-num mt-1 text-xl font-extrabold text-sky-700">
                        {isComingSoon ? 'TBA' : `+${maxFish}`}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      </div>

      {/* Almanac-Themed Battlefield Size Comparison Modal */}
      {showSizeCompare && selectedEnemy && (() => {
        const standardCatHeight = Math.round(40 * (CAT_BALANCE['tower-scout']?.sizeScale ?? 0.78));
        const enemyHeight = getEnemySpriteHeight(
          selectedEnemy.trait,
          selectedEnemy.spriteKey,
          selectedEnemy.sizePx
        );
        const maxH = Math.max(standardCatHeight, enemyHeight, 44);
        // Scale proportionally so the taller unit fits cleanly while Scout Cat stays compact & true-to-scale
        const displayZoom = Math.min(3.1, Math.max(1.4, 245 / maxH));
        const catDisplayPx = Math.round(standardCatHeight * displayZoom);
        const enemyDisplayPx = Math.round(enemyHeight * displayZoom);
        const isCustomVariant = CUSTOM_VARIANT_KEYS.has(selectedEnemy.spriteKey ?? '');
        const enemySrc =
          selectedEnemy.spriteKey && !isCustomVariant
            ? getEnemySpriteUrl(selectedEnemy.spriteKey)
            : null;
        const flipEnemy =
          selectedEnemy.spriteKey === 'quick' ||
          selectedEnemy.spriteKey === 'armageddon' ||
          selectedEnemy.spriteKey === 'warden';
        const ratioText = (enemyHeight / standardCatHeight).toFixed(2);
        const modeTag = selectedEnemy.modeTag ?? 'easy';

        const stageTheme =
          modeTag === 'insane'
            ? {
                sky: 'linear-gradient(180deg, #cfc5b4 0%, #e5dccb 62%, #d4c7b2 100%)',
                grass: '#8a8275',
                grassEdge: '#665f54',
                road: '#dfd4c1',
                roadBorder: '#a89a84',
                gridLine: 'rgba(36, 28, 41, 0.08)',
                biomeLabel: 'Insane Mode · Anomaly Fog',
              }
            : modeTag === 'hard'
              ? {
                  sky: 'linear-gradient(180deg, #3c2f4f 0%, #5b4873 62%, #765f8c 100%)',
                  grass: '#4d7c47',
                  grassEdge: '#32542e',
                  road: '#d4c3a3',
                  roadBorder: '#8d7a5b',
                  gridLine: 'rgba(255, 255, 255, 0.09)',
                  biomeLabel: 'Hard Mode · Dusk Meadow',
                }
              : {
                  sky: 'linear-gradient(180deg, #bfe3f7 0%, #e3f4d7 62%, #cde8b5 100%)',
                  grass: '#70b548',
                  grassEdge: '#4a802c',
                  road: '#dfd0b4',
                  roadBorder: '#b29b79',
                  gridLine: 'rgba(36, 62, 24, 0.08)',
                  biomeLabel: 'Easy / Challenge · Grassy Meadow',
                };

        return (
          <div
            onClick={(e) => {
              e.stopPropagation();
              setShowSizeCompare(false);
            }}
            className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="flex w-full max-w-4xl flex-col overflow-hidden rounded-3xl border-[4px] border-[#3d3047] bg-[#f7ebd1] shadow-[0_24px_70px_rgba(0,0,0,0.75)]"
            >
              {/* Almanac-Style Header Bar */}
              <div className="flex items-center justify-between border-b-[3px] border-[#3d3047] bg-[#564565] px-5 py-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#241c29] bg-[#f4bf43] text-[#241c29] shadow-[inset_0_2px_0_rgba(255,255,255,0.45)]">
                    <Ruler className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-base font-extrabold tracking-wide text-white">
                      SIZE COMPARISON
                    </h3>
                    <p className="text-[11px] font-semibold text-[#d6cae3]">
                      {stageTheme.biomeLabel} · {ratioText}× Scout Cat Height
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setShowSizeCompare(false)}
                  className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#241c29] bg-gradient-to-b from-[#d95853] to-[#a63631] px-4 py-1.5 text-xs font-extrabold uppercase tracking-wider text-white shadow-[inset_0_2px_0_rgba(255,255,255,0.3),0_3px_0_#1b141f] transition hover:brightness-110 active:translate-y-[1px]"
                >
                  <X className="h-3.5 w-3.5" />
                  Close View
                </button>
              </div>

              {/* Scenic Grassy Battlefield Scale Stage */}
              <div className="p-4">
                <div
                  style={{ background: stageTheme.sky }}
                  className="relative flex h-[min(430px,64vh)] w-full flex-col justify-end overflow-hidden rounded-2xl border-[3px] border-[#3d3047] shadow-[inset_0_3px_12px_rgba(0,0,0,0.18)]"
                >
                  {/* Subtle measurement scale grid */}
                  <div
                    style={{
                      backgroundImage: `linear-gradient(to right, ${stageTheme.gridLine} 1px, transparent 1px), linear-gradient(to bottom, ${stageTheme.gridLine} 1px, transparent 1px)`,
                      backgroundSize: '36px 36px',
                    }}
                    className="pointer-events-none absolute inset-0"
                  />

                  {/* Grassy battlefield ground band */}
                  <div
                    style={{
                      backgroundColor: stageTheme.grass,
                      borderTopColor: stageTheme.grassEdge,
                    }}
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-[116px] border-t-[3px]"
                  />

                  {/* Sandy battlefield road strip where both units stand */}
                  <div
                    style={{
                      backgroundColor: stageTheme.road,
                      borderTopColor: stageTheme.roadBorder,
                      borderBottomColor: stageTheme.roadBorder,
                    }}
                    className="pointer-events-none absolute inset-x-0 bottom-7 h-[64px] border-y-[3px]"
                  />

                  {/* Side-by-Side True-Scale Units */}
                  <div className="relative z-10 flex flex-1 items-end justify-around gap-8 px-8 pb-5 pt-6">
                    {/* Standard Reference: Scout Cat */}
                    <div className="flex flex-col items-center gap-2.5">
                      <div className="relative flex items-end justify-center" style={{ height: 265 }}>
                        <div className="pointer-events-none absolute bottom-0 h-3 w-16 rounded-full bg-black/25 blur-[1px]" />
                        <img
                          src="/assets/scout/phase0.png"
                          alt="Scout Cat"
                          style={{ height: catDisplayPx, width: 'auto' }}
                          className="relative z-10 -scale-x-100 object-contain drop-shadow-[0_6px_10px_rgba(0,0,0,0.35)]"
                        />
                      </div>
                      <div className="font-mono-num rounded-full border-2 border-[#241c29] bg-[#f7ebd1] px-3.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-[#2b211c] shadow-[0_2px_0_#241c29]">
                        Scout Cat (Standard)
                      </div>
                    </div>

                    {/* Selected Evil Unit at Exact Proportional Scale */}
                    <div className="flex flex-col items-center gap-2.5">
                      <div className="relative flex items-end justify-center" style={{ height: 265 }}>
                        <div
                          style={{ width: Math.max(56, Math.min(240, enemyDisplayPx * 0.95)) }}
                          className="pointer-events-none absolute bottom-0 h-3.5 rounded-full bg-black/30 blur-[1px]"
                        />
                        {enemySrc ? (
                          <img
                            src={enemySrc}
                            alt={selectedEnemy.name}
                            style={{ height: enemyDisplayPx, width: 'auto', maxWidth: 420 }}
                            className={`relative z-10 object-contain drop-shadow-[0_8px_14px_rgba(0,0,0,0.4)] ${
                              flipEnemy ? '-scale-x-100' : ''
                            }`}
                          />
                        ) : (
                          <EnemyAvatar
                            trait={selectedEnemy.trait}
                            spriteKey={selectedEnemy.spriteKey}
                            size={Math.min(250, enemyDisplayPx)}
                            sizePx={selectedEnemy.sizePx}
                            rigConfig={selectedEnemy.rigConfig}
                          />
                        )}
                      </div>
                      <div className="font-mono-num rounded-full border-2 border-[#241c29] bg-[#241c29] px-3.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-[#fdf6e7] shadow-[0_2px_0_rgba(0,0,0,0.45)]">
                        {selectedEnemy.name} · {enemyHeight}px
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
