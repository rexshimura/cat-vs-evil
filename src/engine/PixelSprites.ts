export interface PixelSprite {
  size: number;
  rows: string[];
  palette: Record<string, string>;
}

export function drawPixelSprite(
  ctx: CanvasRenderingContext2D,
  sprite: PixelSprite,
  cx: number,
  cy: number,
  pxSize: number,
  flipX = false,
  flashWhite = false
): void {
  const half = (sprite.size * pxSize) / 2;
  const startX = Math.round(cx - half);
  const startY = Math.round(cy - half);

  for (let y = 0; y < sprite.rows.length; y++) {
    const row = sprite.rows[y];
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      if (ch === '.') continue;
      const color = flashWhite ? '#ffffff' : sprite.palette[ch];
      if (!color) continue;
      const drawX = flipX ? startX + (sprite.size - 1 - x) * pxSize : startX + x * pxSize;
      const drawY = startY + y * pxSize;
      ctx.fillStyle = color;
      ctx.fillRect(drawX, drawY, pxSize, pxSize);
    }
  }
}

// ==========================================
// CAT TOWER SPRITES (16x16)
// ==========================================

export const SCOUT_CAT_SPRITE: PixelSprite = {
  size: 16,
  palette: {
    o: '#0f172a', // outline
    c: '#0284c7', // blue cap
    C: '#38bdf8', // cap highlight
    f: '#f59e0b', // ginger cat fur
    F: '#fcd34d', // light fur / muzzle
    p: '#fda4af', // inner ear pink
    e: '#0f172a', // eyes
    b: '#1e293b', // vest
    g: '#94a3b8', // pistol metal
    G: '#e2e8f0', // pistol highlight
  },
  rows: [
    '....oo....oo....',
    '...ofpo..opfo...',
    '...ofccccccfo...',
    '...ocCCCCCCCoo..',
    '..ooffffffffo...',
    '..ofefFFfefeof..',
    '..offfFFffffo...',
    '...ooffffffo....',
    '...oobbbbooo....',
    '..oobbbbbboo....',
    '..offbbbbggGGoo.',
    '...oobbbbgggo...',
    '...oobbbbooo....',
    '....ooffoo......',
    '....oo..oo......',
    '................',
  ],
};

export const SNIPER_CAT_SPRITE: PixelSprite = {
  size: 16,
  palette: {
    o: '#0f172a', // outline
    h: '#581c87', // sniper hood dark
    H: '#9333ea', // hood highlight
    f: '#334155', // tuxedo dark fur
    F: '#f8fafc', // white muzzle/chest
    p: '#c084fc', // inner ear
    e: '#38bdf8', // glowing scope eye
    g: '#475569', // rifle body
    G: '#cbd5e1', // rifle barrel
    s: '#22d3ee', // scope lens
  },
  rows: [
    '...oo......oo...',
    '..ohpo....opho..',
    '..ohHHHHHHHHho..',
    '..ohhhhhhhhhho..',
    '..offffFFffffo..',
    '..offefFFfeso...',
    '..offfFFFFffo...',
    '...ooFFFFFFoo...',
    '..oohhhhhhhhoo..',
    '..oohhhFFhhhoo..',
    '..oohgggggggGGGo',
    '...oogggssggo...',
    '...oohhhhhhho...',
    '....ooffffoo....',
    '....oo....oo....',
    '................',
  ],
};

export const DEMOMAN_CAT_SPRITE: PixelSprite = {
  size: 16,
  palette: {
    o: '#0f172a', // outline
    h: '#9a3412', // blast helmet
    H: '#f97316', // helmet stripe
    v: '#facc15', // visor / fuse spark
    f: '#ea580c', // orange tabby fur
    F: '#fed7aa', // cream muzzle
    p: '#fb7185', // ear pink
    e: '#0f172a', // eyes
    b: '#27272a', // armor vest
    g: '#52525b', // launcher
    G: '#a1a1aa', // launcher rim
  },
  rows: [
    '...oo......oo...',
    '..ofpo....opfo..',
    '..ohhhhhhhhhho..',
    '..ohHHHHHHvvho..',
    '..offfffffffo...',
    '..ofefFFfefo....',
    '..offfFFfffo....',
    '...ooFFFFoo.....',
    '..oobbbbbbbbo...',
    '..oobbbHHbbbo...',
    '..offbbggggGGo..',
    '...oobggggggo...',
    '...oobbbbbbbo...',
    '....ooffffoo....',
    '....oo....oo....',
    '................',
  ],
};

// ==========================================
// ENEMY SPRITES (16x16, Boss 20x20)
// ==========================================

export const ENEMY_SPRITES: Record<string, PixelSprite> = {
  normal: {
    size: 16,
    palette: {
      o: '#052e16',
      g: '#22c55e',
      G: '#86efac',
      d: '#15803d',
      e: '#fef08a',
      r: '#ef4444',
    },
    rows: [
      '................',
      '.....oooooo.....',
      '...oogGGGGgoo...',
      '..ogGGGGGGGGgo..',
      '..oggggggggggo..',
      '..oggeeggggego..',
      '..oggrgggggrgo..',
      '..oddddddddddo..',
      '...odggggggdo...',
      '..ooddddddddoo..',
      '..ogddddddddgo..',
      '...ooddddddoo...',
      '....ooddddoo....',
      '....oo....oo....',
      '................',
      '................',
    ],
  },
  quick: {
    size: 16,
    palette: {
      o: '#422006',
      y: '#eab308',
      Y: '#fef08a',
      d: '#a16207',
      e: '#ef4444',
      w: '#ffffff',
    },
    rows: [
      '................',
      '..oo........oo..',
      '.oyYo......oYyo.',
      '..oyyoooooooyyo.',
      '...oyYYYYYYyo...',
      '..oyyeyyyyeyyo..',
      '..oyyywwwwyyyo..',
      '...oddddddddo...',
      '..oodyyyyyydoo..',
      '..oyyyyyyyyyyo..',
      '...ooddddddoo...',
      '....oyy..yyo....',
      '...oyyo..oyyo...',
      '................',
      '................',
      '................',
    ],
  },
  heavy: {
    size: 16,
    palette: {
      o: '#0f172a',
      m: '#64748b',
      M: '#94a3b8',
      d: '#334155',
      e: '#f97316',
      r: '#cbd5e1',
    },
    rows: [
      '...oooooooooo...',
      '..omMMMMMMMMmo..',
      '.omMMmmmmmmMMmo.',
      '.ommmddddddmmmo.',
      '.ommdeddddedmmo.',
      '.ommddddddddmmo.',
      '.oommrrrrrrmmoo.',
      'oomMMMMMMMMMMmoo',
      'omMMddddddddMMmo',
      'ommmddddddddmmmo',
      'ommmddddddddmmmo',
      '.ooddddddddddoo.',
      '..ooddd..dddoo..',
      '..ooddd..dddoo..',
      '..oooo....oooo..',
      '................',
    ],
  },
  split: {
    size: 16,
    palette: {
      o: '#500724',
      p: '#ec4899',
      P: '#f9a8d4',
      d: '#be185d',
      w: '#ffffff',
    },
    rows: [
      '................',
      '....ooo..ooo....',
      '...opPPooPPpo...',
      '..opPPPPPPPPpo..',
      '..oppppppppppo..',
      '..opwpoppopwpo..',
      '..oppppppppppo..',
      '..odddppppdddo..',
      '..oddddddddddo..',
      '...oddddddddo...',
      '..ooddd..dddoo..',
      '..odddo..odddo..',
      '...ooo....ooo...',
      '................',
      '................',
      '................',
    ],
  },
  boxed: {
    size: 16,
    palette: {
      o: '#271300',
      b: '#b45309',
      B: '#d97706',
      l: '#f59e0b',
      d: '#78350f',
      e: '#fef08a',
    },
    rows: [
      '................',
      '.oooooooooooooo.',
      '.oBBBBBBBBBBBBo.',
      '.oBllllllllllBo.',
      '.oBlddddddddlBo.',
      '.oBlddddddddlBo.',
      '.oBldeedddedlBo.',
      '.oBlddddddddlBo.',
      '.oBlddddddddlBo.',
      '.oBlddddddddlBo.',
      '.oBllllllllllBo.',
      '.obbbbbbbbbbbbo.',
      '.oooooooooooooo.',
      '....oo....oo....',
      '....oo....oo....',
      '................',
    ],
  },
  necromancer: {
    size: 16,
    palette: {
      o: '#1e1b4b',
      p: '#7e22ce',
      P: '#a855f7',
      d: '#3b0764',
      k: '#09090b',
      e: '#e879f9',
      s: '#cbd5e1',
      g: '#c084fc',
    },
    rows: [
      '.....oooooo.....',
      '....oPPPPPPo....',
      '...oPppppppPo...',
      '...opkkkkkkpo...',
      '...opkeekekpo...',
      '...opkkkkkkpo...',
      '..ooppppppppoo..',
      '..opddddddddpo..',
      '.sopddddddddpo..',
      '.gopddPPPPddpo..',
      '.sopddddddddpo..',
      '.oopddddddddpo..',
      '.o..oddddddo....',
      '.o..oo....oo....',
      '................',
      '................',
    ],
  },
  shield: {
    size: 16,
    palette: {
      o: '#083344',
      b: '#0e7490',
      B: '#06b6d4',
      s: '#22d3ee',
      S: '#a5f3fc',
      e: '#fef08a',
      d: '#164e63',
    },
    rows: [
      '.....oooooo.....',
      '....oBBBBBBoo...',
      '...oBbbbbbbbo...',
      '...obbeebbbbo...',
      '..ooobbbbbboo...',
      '.oSSSSoooooo....',
      '.oSssSbbbbbo....',
      '.oSssSbBBbbo....',
      '.oSssSbbbbbo....',
      '.oSssSdddddo....',
      '.oSSSSdddddo....',
      '..oSSoddddoo....',
      '...oo.oo..oo....',
      '......oo..oo....',
      '................',
      '................',
    ],
  },
  boss: {
    size: 20,
    palette: {
      o: '#180404',
      y: '#facc15',
      Y: '#fef08a',
      r: '#dc2626',
      R: '#f87171',
      d: '#7f1d1d',
      k: '#1f2937',
      e: '#fde047',
      p: '#a855f7',
    },
    rows: [
      '....oo...oo...oo....',
      '....oy...yY...yo....',
      '....oyYyyYYyyYyo....',
      '....oooooooooooo....',
      '...orRRRRRRRRRRro...',
      '..orRrrrrrrrrrrRro..',
      '..orrddddddddddrrro.',
      '..orrdkkkkkkkkdrrro.',
      '..orrdkekkkkeko.rro.',
      '..orrdkkkkkkkkdrrro.',
      '.oorrrddddddddrrroo.',
      'oRRRRrrrrrrrrrrRRRRo',
      'orRRddppppppppddRRro',
      'orrrddpddddddpddrrro',
      'orrrddddddddddddrrro',
      '.oorrddddddddddrrro.',
      '..oooddddddddddooo..',
      '...oodddd..ddddoo...',
      '...oodddd..ddddoo...',
      '...oooooo..oooooo...',
    ],
  },
};

export function getTowerSprite(towerId: string): PixelSprite {
  if (towerId === 'tower-sniper') return SNIPER_CAT_SPRITE;
  if (towerId === 'tower-demoman') return DEMOMAN_CAT_SPRITE;
  return SCOUT_CAT_SPRITE;
}
