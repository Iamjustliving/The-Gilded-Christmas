export type GiftRarity = 'classic' | 'rare' | 'tiny' | 'nested' | 'mischief';
export type BowStyle = 'rosette' | 'classic' | 'pom';

export interface GiftWrapTheme {
  id: string;
  name: string;
  rarity: GiftRarity;
  paperBase: string;
  paperShadow: string;
  paperHighlight: string;
  foilColor: string;
  sheenColor: number;
  ribbonColor: number;
  ribbonEdgeColor: number;
  interiorColor: number;
  pattern: 'damask' | 'starburst' | 'holly' | 'diamond';
  roughnessBase: number;
  metalnessPaper: number;
  metalnessRibbon: number;
  clearcoatPaper: number;
  bowStyle: BowStyle;
  hasBells: boolean;
  hasWaxSeal: boolean;
  boxScale: [number, number, number];
  tagLine: string;
  tagSub: string;
}

export const GIFT_WRAP_THEMES: GiftWrapTheme[] = [
  {
    id: 'royal-crimson',
    name: 'Royal Crimson',
    rarity: 'classic',
    paperBase: '#841320',
    paperShadow: '#460810',
    paperHighlight: '#b01e2f',
    foilColor: '#dfb458',
    sheenColor: 0xc93b4b,
    ribbonColor: 0xdfba60,
    ribbonEdgeColor: 0xf4dc96,
    interiorColor: 0x3b2a10,
    pattern: 'damask',
    roughnessBase: 0.76,
    metalnessPaper: 0.08,
    metalnessRibbon: 0.92,
    clearcoatPaper: 0.05,
    bowStyle: 'rosette',
    hasBells: false,
    hasWaxSeal: true,
    boxScale: [1.0, 1.0, 1.0],
    tagLine: 'For You',
    tagSub: 'open gently',
  },
  {
    id: 'imperial-emerald',
    name: 'Imperial Emerald Velvet',
    rarity: 'classic',
    paperBase: '#0a4d38',
    paperShadow: '#05291d',
    paperHighlight: '#136b4f',
    foilColor: '#e1bc62',
    sheenColor: 0x28966f,
    ribbonColor: 0xe6c368,
    ribbonEdgeColor: 0xf6e2a2,
    interiorColor: 0x3b2a10,
    pattern: 'starburst',
    roughnessBase: 0.82,
    metalnessPaper: 0.08,
    metalnessRibbon: 0.93,
    clearcoatPaper: 0.0,
    bowStyle: 'pom',
    hasBells: true,
    hasWaxSeal: false,
    boxScale: [1.04, 0.94, 1.04],
    tagLine: 'With Warmth',
    tagSub: 'unfold slowly',
  },
  {
    id: 'glossy-forest',
    name: 'Glossy Forest Satin',
    rarity: 'nested',
    paperBase: '#093c2e',
    paperShadow: '#041f18',
    paperHighlight: '#145b47',
    foilColor: '#d9ae54',
    sheenColor: 0x2d8a6c,
    ribbonColor: 0xdcb45c,
    ribbonEdgeColor: 0xf2dba0,
    interiorColor: 0x33240d,
    pattern: 'holly',
    roughnessBase: 0.34,
    metalnessPaper: 0.18,
    metalnessRibbon: 0.94,
    clearcoatPaper: 0.72,
    bowStyle: 'classic',
    hasBells: true,
    hasWaxSeal: true,
    boxScale: [1.08, 0.88, 1.08],
    tagLine: 'Look Closer',
    tagSub: 'layer by layer',
  },
  {
    id: 'rare-golden',
    name: 'Heirloom Antique Gold',
    rarity: 'rare',
    paperBase: '#b3852d',
    paperShadow: '#664810',
    paperHighlight: '#e8c468',
    foilColor: '#fff1c4',
    sheenColor: 0xffe49c,
    ribbonColor: 0x8d1524,
    ribbonEdgeColor: 0xd94858,
    interiorColor: 0x4c3712,
    pattern: 'starburst',
    roughnessBase: 0.28,
    metalnessPaper: 0.86,
    metalnessRibbon: 0.38,
    clearcoatPaper: 0.85,
    bowStyle: 'rosette',
    hasBells: true,
    hasWaxSeal: true,
    boxScale: [1.02, 1.02, 1.02],
    tagLine: 'Rare Edition',
    tagSub: 'a golden keep',
  },
  {
    id: 'tall-burgundy',
    name: 'Vintage Burgundy Tower',
    rarity: 'classic',
    paperBase: '#630e1b',
    paperShadow: '#32060d',
    paperHighlight: '#8e1b2d',
    foilColor: '#e2bd64',
    sheenColor: 0xb03042,
    ribbonColor: 0xebd088,
    ribbonEdgeColor: 0xfbf2d6,
    interiorColor: 0x2f210d,
    pattern: 'diamond',
    roughnessBase: 0.72,
    metalnessPaper: 0.1,
    metalnessRibbon: 0.9,
    clearcoatPaper: 0.12,
    bowStyle: 'classic',
    hasBells: false,
    hasWaxSeal: true,
    boxScale: [0.82, 1.24, 0.82],
    tagLine: 'For You',
    tagSub: 'sent by snow',
  },
  {
    id: 'petite-jewel',
    name: 'Petite Emerald Jewel',
    rarity: 'tiny',
    paperBase: '#0f543e',
    paperShadow: '#062b1f',
    paperHighlight: '#1b7a5b',
    foilColor: '#f0ce74',
    sheenColor: 0x3fa882,
    ribbonColor: 0xefd07a,
    ribbonEdgeColor: 0xfff3d0,
    interiorColor: 0x453214,
    pattern: 'diamond',
    roughnessBase: 0.62,
    metalnessPaper: 0.16,
    metalnessRibbon: 0.95,
    clearcoatPaper: 0.3,
    bowStyle: 'pom',
    hasBells: true,
    hasWaxSeal: false,
    boxScale: [0.68, 0.68, 0.68],
    tagLine: 'Tiny & True',
    tagSub: 'small wonders',
  },
  {
    id: 'mischief-ruby',
    name: 'Restless Ruby Parcel',
    rarity: 'mischief',
    paperBase: '#911623',
    paperShadow: '#4a0810',
    paperHighlight: '#bd2636',
    foilColor: '#e4c174',
    sheenColor: 0xd94b5b,
    ribbonColor: 0xd8ad52,
    ribbonEdgeColor: 0xf4dca0,
    interiorColor: 0x3b2a10,
    pattern: 'holly',
    roughnessBase: 0.7,
    metalnessPaper: 0.08,
    metalnessRibbon: 0.9,
    clearcoatPaper: 0.2,
    bowStyle: 'classic',
    hasBells: true,
    hasWaxSeal: false,
    boxScale: [0.96, 0.92, 0.96],
    tagLine: 'Do Not Shake',
    tagSub: '(too late)',
  },
  {
    id: 'midnight-sapphire-pine',
    name: 'Midnight Pine Foil',
    rarity: 'classic',
    paperBase: '#072f29',
    paperShadow: '#031714',
    paperHighlight: '#125046',
    foilColor: '#e6c26a',
    sheenColor: 0x267e70,
    ribbonColor: 0xe6c36c,
    ribbonEdgeColor: 0xfaf0cd,
    interiorColor: 0x2d210d,
    pattern: 'damask',
    roughnessBase: 0.48,
    metalnessPaper: 0.3,
    metalnessRibbon: 0.94,
    clearcoatPaper: 0.45,
    bowStyle: 'rosette',
    hasBells: false,
    hasWaxSeal: true,
    boxScale: [1.0, 0.96, 1.0],
    tagLine: 'Winter Post',
    tagSub: 'from afar',
  },
];

// Choose next gift wrapping thoughtfully — Royal Crimson always opens first,
// every 5th opening guarantees a Rare Golden heirloom gift, otherwise balanced variety!
export function pickNextThemeIndex(currentIndex: number, totalOpened: number): number {
  if (totalOpened === 5) {
    return GIFT_WRAP_THEMES.findIndex((t) => t.rarity === 'rare');
  }

  const roll = Math.random();
  let pool: GiftWrapTheme[];
  if (roll < 0.14) {
    pool = GIFT_WRAP_THEMES.filter((t) => t.rarity === 'rare');
  } else if (roll < 0.28) {
    pool = GIFT_WRAP_THEMES.filter((t) => t.rarity === 'nested');
  } else if (roll < 0.42) {
    pool = GIFT_WRAP_THEMES.filter((t) => t.rarity === 'tiny');
  } else if (roll < 0.56) {
    pool = GIFT_WRAP_THEMES.filter((t) => t.rarity === 'mischief');
  } else {
    pool = GIFT_WRAP_THEMES.filter((t) => t.rarity === 'classic');
  }

  const currentId = GIFT_WRAP_THEMES[currentIndex % GIFT_WRAP_THEMES.length]?.id;
  const candidates = pool.filter((t) => t.id !== currentId);
  const chosen = (candidates.length > 0 ? candidates : pool)[
    Math.floor(Math.random() * (candidates.length > 0 ? candidates.length : pool.length))
  ];
  const idx = GIFT_WRAP_THEMES.findIndex((t) => t.id === chosen.id);
  return idx >= 0 ? idx : (currentIndex + 1) % GIFT_WRAP_THEMES.length;
}
