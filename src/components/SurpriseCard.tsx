import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Bookmark, Check, Sparkles, X } from 'lucide-react';
import type { Surprise } from '../data/surprises';

interface SurpriseCardProps {
  surprise: Surprise;
  onAnother: () => void;
  isSaved: boolean;
  onToggleSave: () => void;
  actionLabel?: string;
  onClose?: () => void;
}

// Bespoke inline heirloom SVG motifs matching each surprise mood
function MotifArt({ motif = 'star', className = 'w-8 h-8' }: { motif?: Surprise['motif']; className?: string }) {
  switch (motif) {
    case 'pine':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <path d="M24 6L15 21H20L12 34H36L28 21H33L24 6Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M24 34V42" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="24" cy="4" r="1.5" fill="currentColor" />
        </svg>
      );
    case 'moon':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <path d="M31.5 31.8A13 13 0 0 1 16.2 12a13 13 0 1 0 15.3 19.8Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M31 11L32.1 14.2L35.3 15.3L32.1 16.4L31 19.6L29.9 16.4L26.7 15.3L29.9 14.2L31 11Z" fill="currentColor" />
        </svg>
      );
    case 'candle':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <rect x="18" y="21" width="12" height="19" rx="1" stroke="currentColor" strokeWidth="1.5" />
          <path d="M24 9C24 9 29 14 29 17.5C29 20 26.8 21 24 21C21.2 21 19 20 19 17.5C19 14 24 9 24 9Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M13 40H35" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case 'cottage':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <path d="M8 24L24 10L40 24" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M13 21V38H35V21" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
          <rect x="21" y="28" width="6" height="10" stroke="currentColor" strokeWidth="1.5" />
          <path d="M31 11V17" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case 'cup':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <path d="M11 21H33V31C33 36.5 28.5 39 22 39C15.5 39 11 36.5 11 31V21Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M33 24H37C39 24 40.5 25.5 40.5 27.5C40.5 29.5 39 31 37 31H33" stroke="currentColor" strokeWidth="1.5" />
          <path d="M17 15C17 13 19 12 19 10" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          <path d="M24 15C24 13 26 12 26 10" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );
    case 'ribbon':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <path d="M24 22C18 12 8 13 11 20C13 24 20 23 24 22Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M24 22C30 12 40 13 37 20C35 24 28 23 24 22Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M24 22L16 39L21 35L24 27L27 35L32 39L24 22Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
        </svg>
      );
    case 'quill':
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <path d="M38 10C26 12 17 21 12 38C25 33 36 22 38 10Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M10 40L32 16" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
          <path d="M24 6L27.5 20.5L42 24L27.5 27.5L24 42L20.5 27.5L6 24L20.5 20.5L24 6Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
        </svg>
      );
  }
}

// Illustrated vintage postcard vignettes drawn with layered emerald, gold, and ivory vectors
function PostcardSceneArt({ scene = 'harbour' }: { scene?: Surprise['scene'] }) {
  const skyGradId = `pc-sky-${scene}`;
  const glowGradId = `pc-glow-${scene}`;
  return (
    <svg viewBox="0 0 320 148" className="h-full w-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id={skyGradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#072219" />
          <stop offset="62%" stopColor="#0f4434" />
          <stop offset="100%" stopColor="#1b5944" />
        </linearGradient>
        <radialGradient id={glowGradId} cx="50%" cy="40%" r="52%">
          <stop offset="0%" stopColor="#f8df94" stopOpacity="0.82" />
          <stop offset="55%" stopColor="#d8ad52" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#d8ad52" stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width="320" height="148" fill={`url(#${skyGradId})`} />
      {/* Distant winter stars */}
      <g fill="#f7e8b8" opacity="0.72">
        <circle cx="38" cy="24" r="1.2" />
        <circle cx="88" cy="18" r="0.9" />
        <circle cx="142" cy="30" r="1.1" />
        <circle cx="204" cy="16" r="1.4" />
        <circle cx="256" cy="26" r="1" />
        <circle cx="294" cy="40" r="1.1" />
        <circle cx="58" cy="46" r="0.8" />
        <circle cx="176" cy="44" r="0.8" />
      </g>

      {scene === 'harbour' && (
        <>
          <circle cx="242" cy="40" r="46" fill={`url(#${glowGradId})`} />
          <circle cx="242" cy="40" r="14" fill="#f7e5b0" opacity="0.92" />
          <path d="M0 98 Q80 86 160 94 T320 90 L320 148 L0 148 Z" fill="#061e16" />
          <path d="M0 108 L320 108 L320 148 L0 148 Z" fill="#092c21" />
          {/* Lighthouse */}
          <rect x="64" y="54" width="12" height="50" fill="#efe2c4" />
          <path d="M61 54 L70 42 L79 54 Z" fill="#9c212c" />
          <rect x="66" y="49" width="8" height="6" fill="#ffdf80" />
          <path d="M74 52 L176 34 L176 70 Z" fill="#f8df94" opacity="0.16" />
          {/* Lantern reflections */}
          <g fill="#efd07a" opacity="0.65">
            <rect x="233" y="114" width="18" height="2" rx="1" />
            <rect x="228" y="120" width="28" height="2" rx="1" opacity="0.7" />
            <rect x="236" y="126" width="14" height="1.5" rx="0.75" opacity="0.5" />
            <rect x="62" y="116" width="16" height="1.8" rx="0.9" />
          </g>
          {/* Mooring boat silhouette */}
          <path d="M148 112 L192 112 L184 120 L156 120 Z" fill="#04150f" />
          <line x1="170" y1="88" x2="170" y2="112" stroke="#d8ad52" strokeWidth="1.2" />
          <circle cx="170" cy="87" r="2.4" fill="#ffdf80" />
        </>
      )}

      {scene === 'train' && (
        <>
          <circle cx="80" cy="36" r="42" fill={`url(#${glowGradId})`} />
          <path d="M0 92 L76 48 L152 88 L236 52 L320 92 L320 148 L0 148 Z" fill="#0b3527" />
          <path d="M0 102 Q90 92 190 98 T320 96 L320 148 L0 148 Z" fill="#ede4cf" opacity="0.88" />
          {/* Viaduct arches */}
          <rect x="0" y="96" width="320" height="8" fill="#17382c" />
          <g fill="#08241a">
            <rect x="18" y="104" width="12" height="44" />
            <rect x="76" y="104" width="12" height="44" />
            <rect x="134" y="104" width="12" height="44" />
            <rect x="192" y="104" width="12" height="44" />
            <rect x="250" y="104" width="12" height="44" />
          </g>
          {/* Glowing steam train */}
          <g fill="#1c1814">
            <rect x="64" y="83" width="34" height="13" rx="2" />
            <rect x="104" y="84" width="44" height="12" rx="1.5" />
            <rect x="154" y="84" width="44" height="12" rx="1.5" />
            <rect x="204" y="84" width="44" height="12" rx="1.5" />
          </g>
          <path d="M68 83 C62 72 80 62 96 66 C114 58 144 62 162 56" stroke="#f5eee0" strokeWidth="6" strokeLinecap="round" opacity="0.32" fill="none" />
          {/* Golden carriage windows */}
          <g fill="#ffdf82">
            <rect x="110" y="87" width="6" height="5" rx="0.8" />
            <rect x="120" y="87" width="6" height="5" rx="0.8" />
            <rect x="130" y="87" width="6" height="5" rx="0.8" />
            <rect x="160" y="87" width="6" height="5" rx="0.8" />
            <rect x="170" y="87" width="6" height="5" rx="0.8" />
            <rect x="180" y="87" width="6" height="5" rx="0.8" />
            <rect x="210" y="87" width="6" height="5" rx="0.8" />
            <rect x="220" y="87" width="6" height="5" rx="0.8" />
            <rect x="230" y="87" width="6" height="5" rx="0.8" />
            <circle cx="62" cy="89" r="3" />
          </g>
        </>
      )}

      {scene === 'cottage' && (
        <>
          <circle cx="162" cy="96" r="56" fill={`url(#${glowGradId})`} />
          <path d="M0 112 Q80 96 160 104 T320 98 L320 148 L0 148 Z" fill="#efe6d3" opacity="0.92" />
          {/* Pine silhouettes */}
          <path d="M56 108 L70 72 L84 108 Z M80 112 L94 82 L108 112 Z M234 110 L250 70 L266 110 Z M262 114 L276 82 L290 114 Z" fill="#093023" />
          {/* Timber cottage */}
          <rect x="132" y="78" width="64" height="36" fill="#3a291a" />
          <path d="M122 80 L164 52 L206 80 Z" fill="#faf3e3" />
          <path d="M126 80 L164 56 L202 80 Z" fill="#8b2029" />
          <rect x="180" y="54" width="9" height="18" fill="#4f3926" />
          <path d="M185 52 C188 42 198 38 206 30" stroke="#f7eedc" strokeWidth="4" strokeLinecap="round" opacity="0.35" fill="none" />
          {/* Warm glowing windows & doorway */}
          <rect x="142" y="88" width="12" height="12" fill="#ffdd7a" />
          <rect x="174" y="88" width="12" height="12" fill="#ffdd7a" />
          <rect x="159" y="92" width="10" height="22" fill="#6b3e1b" />
          <path d="M148 88 V100 M142 94 H154 M180 88 V100 M174 94 H186" stroke="#3a291a" strokeWidth="1" />
        </>
      )}

      {scene === 'observatory' && (
        <>
          <circle cx="222" cy="40" r="54" fill={`url(#${glowGradId})`} />
          <path d="M0 108 Q100 84 185 96 T320 90 L320 148 L0 148 Z" fill="#062118" />
          {/* Brass observatory dome */}
          <rect x="116" y="76" width="54" height="34" fill="#d8c8a6" />
          <path d="M114 78 A29 29 0 0 1 172 78 Z" fill="#c99d44" />
          <path d="M150 54 L236 22" stroke="#f6e6b4" strokeWidth="3.5" strokeLinecap="round" opacity="0.88" />
          <rect x="137" y="88" width="12" height="22" fill="#2d1f0d" />
          <circle cx="143" cy="95" r="4.5" fill="#ffdf82" opacity="0.9" />
          {/* Constellation lines */}
          <g stroke="#f0d484" strokeWidth="0.8" opacity="0.65">
            <line x1="210" y1="30" x2="236" y2="22" />
            <line x1="236" y1="22" x2="258" y2="38" />
            <line x1="258" y1="38" x2="244" y2="56" />
          </g>
        </>
      )}

      {scene === 'forest' && (
        <>
          <circle cx="160" cy="46" r="58" fill={`url(#${glowGradId})`} />
          <path d="M0 118 Q160 100 320 118 L320 148 L0 148 Z" fill="#efe6d3" opacity="0.9" />
          <path d="M12 122 L38 42 L64 122 Z M52 122 L82 28 L112 122 Z M208 122 L238 30 L268 122 Z M254 122 L282 46 L310 122 Z" fill="#07281d" />
          {/* Winding lantern path */}
          <path d="M148 148 Q164 126 154 102 Q148 86 168 72" stroke="#d8ad52" strokeWidth="2.5" strokeDasharray="3 5" fill="none" opacity="0.6" />
          <circle cx="140" cy="108" r="3" fill="#ffdf80" />
          <circle cx="182" cy="96" r="2.8" fill="#ffdf80" />
          <circle cx="160" cy="78" r="2.4" fill="#ffdf80" />
          {/* Soft aurora ribbon */}
          <path d="M30 48 Q120 16 184 42 T300 28" stroke="#6be0b5" strokeWidth="10" opacity="0.16" fill="none" strokeLinecap="round" />
        </>
      )}

      {scene === 'bakery' && (
        <>
          <circle cx="160" cy="94" r="64" fill={`url(#${glowGradId})`} />
          <path d="M0 122 L320 122 L320 148 L0 148 Z" fill="#ebe0c9" opacity="0.92" />
          {/* Festive shopfronts */}
          <rect x="38" y="48" width="90" height="74" fill="#23473a" />
          <rect x="132" y="36" width="102" height="86" fill="#6b1a24" />
          <rect x="238" y="54" width="58" height="68" fill="#1e3c31" />
          {/* Glowing bow windows */}
          <rect x="52" y="76" width="62" height="32" rx="4" fill="#ffdf84" />
          <rect x="148" y="68" width="70" height="38" rx="6" fill="#ffe492" />
          <rect x="248" y="80" width="38" height="28" rx="3" fill="#ffdf84" />
          {/* Candy awnings */}
          <rect x="44" y="68" width="78" height="10" rx="2" fill="#9c242e" />
          <rect x="140" y="58" width="86" height="12" rx="2" fill="#c99e44" />
          {/* String lights */}
          <path d="M24 34 Q160 62 296 32" stroke="#d8ad52" strokeWidth="1" fill="none" />
          <g fill="#ffea9c">
            <circle cx="70" cy="42" r="2.2" />
            <circle cx="115" cy="46" r="2.2" />
            <circle cx="160" cy="48" r="2.5" />
            <circle cx="205" cy="46" r="2.2" />
            <circle cx="250" cy="40" r="2.2" />
          </g>
        </>
      )}

      {/* Subtle drifting snowflakes */}
      <g fill="#fff8e8" opacity="0.6">
        <circle cx="22" cy="60" r="1.4" />
        <circle cx="118" cy="28" r="1.2" />
        <circle cx="192" cy="68" r="1.5" />
        <circle cx="282" cy="72" r="1.3" />
        <circle cx="96" cy="112" r="1.1" />
        <circle cx="218" cy="128" r="1.2" />
      </g>
    </svg>
  );
}

function CornerFiligree({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
      <path d="M2 26V8C2 4.7 4.7 2 8 2H26" stroke="currentColor" strokeWidth="1" strokeOpacity="0.6" />
      <path d="M6 26V11C6 8.2 8.2 6 11 6H26" stroke="currentColor" strokeWidth="0.7" strokeOpacity="0.35" />
      <circle cx="8" cy="8" r="1.4" fill="currentColor" fillOpacity="0.7" />
    </svg>
  );
}

function CardActions({
  onAnother,
  isSaved,
  onToggleSave,
  tone,
  actionLabel = 'Unwrap another present',
}: {
  onAnother: () => void;
  isSaved: boolean;
  onToggleSave: () => void;
  tone: 'light' | 'dark';
  actionLabel?: string;
}) {
  const primaryClasses =
    tone === 'light'
      ? 'text-[#164132] border-[#b98b34]/55 hover:border-[#164132] hover:bg-[#164132]/5'
      : 'text-[#f2deaa] border-[#d8ad52]/50 hover:border-[#f2deaa] hover:bg-[#d8ad52]/10';

  const saveClasses =
    tone === 'light'
      ? isSaved
        ? 'border-[#164132]/60 bg-[#164132]/8 text-[#103226]'
        : 'border-[#b98b34]/35 text-[#6e521c] hover:border-[#164132]/50 hover:text-[#103226]'
      : isSaved
        ? 'border-[#e8c56b]/70 bg-[#d8ad52]/16 text-[#fff0c4]'
        : 'border-[#d8ad52]/30 text-[#d4bc84] hover:border-[#e8c56b]/60 hover:text-[#fff0c4]';

  return (
    <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
      <button
        type="button"
        onClick={onAnother}
        className={`inline-flex min-h-[42px] cursor-pointer items-center justify-center rounded-sm border px-5 py-2 font-body text-[13px] tracking-[0.05em] whitespace-nowrap transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d8ad52] ${primaryClasses}`}
      >
        {actionLabel}
      </button>

      <button
        type="button"
        onClick={onToggleSave}
        aria-pressed={isSaved}
        className={`inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-sm border px-3.5 py-2 font-body text-[12.5px] tracking-[0.04em] whitespace-nowrap transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d8ad52] ${saveClasses}`}
      >
        {isSaved ? <Check className="h-3.5 w-3.5" /> : <Bookmark className="h-3.5 w-3.5" />}
        <span>{isSaved ? 'Saved' : 'Keep'}</span>
      </button>
    </div>
  );
}

function CloseButton({ onClose, tone }: { onClose: () => void; tone: 'light' | 'dark' }) {
  return (
    <button
      type="button"
      onClick={onClose}
      aria-label="Close card"
      className={`absolute top-3 right-3 z-10 inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full transition-colors ${
        tone === 'light'
          ? 'text-[#6e521c] hover:bg-[#164132]/8 hover:text-[#103226]'
          : 'text-[#d8be7d] hover:bg-[#d8ad52]/15 hover:text-[#fff3d2]'
      }`}
    >
      <X className="h-4 w-4" />
    </button>
  );
}

function RarityTag({ rarity, tone }: { rarity?: Surprise['rarity']; tone: 'light' | 'dark' }) {
  if (!rarity || rarity === 'common') return null;
  const text =
    rarity === 'rare'
      ? 'Rare golden keep'
      : rarity === 'tiny'
        ? 'Tiny wonder'
        : 'Mischievous parcel';
  return (
    <span
      className={`ml-2 inline-flex items-center gap-1 text-[11px] italic tracking-[0.04em] ${
        tone === 'light' ? 'text-[#8c6419]' : 'text-[#f0cf78]'
      }`}
    >
      <span aria-hidden="true">·</span>
      {rarity === 'rare' && <Sparkles className="h-3 w-3" />}
      {text}
    </span>
  );
}

export function SurpriseCard({
  surprise,
  onAnother,
  isSaved,
  onToggleSave,
  actionLabel,
  onClose,
}: SurpriseCardProps) {
  const [riddleRevealed, setRiddleRevealed] = useState(false);
  const [mischiefRevealed, setMischiefRevealed] = useState(false);

  useEffect(() => {
    setRiddleRevealed(false);
    setMischiefRevealed(false);
  }, [surprise.id]);

  const isRare = surprise.rarity === 'rare';
  const isTiny = surprise.rarity === 'tiny';

  // Category-suited physical emergence animations (transform & opacity only)
  const defaultEntrance = {
    initial: { opacity: 0, y: 42, scale: 0.9 },
    animate: { opacity: 1, y: 0, scale: 1 },
    exit: { opacity: 0, y: 22, scale: 0.94 },
    transition: { duration: 0.66, ease: [0.16, 1, 0.3, 1] as const },
  };

  const letterUnfold = {
    initial: { opacity: 0, y: 38, scaleY: 0.25, rotateX: 48 },
    animate: { opacity: 1, y: 0, scaleY: 1, rotateX: 0 },
    exit: { opacity: 0, y: 20, scaleY: 0.85 },
    transition: { duration: 0.78, ease: [0.16, 1, 0.3, 1] as const },
    style: { transformOrigin: '50% 0%', perspective: 900 },
  };

  const postcardGlide = {
    initial: { opacity: 0, y: 48, rotate: -6, scale: 0.88 },
    animate: { opacity: 1, y: 0, rotate: -0.6, scale: 1 },
    exit: { opacity: 0, y: 26, rotate: 2, scale: 0.92 },
    transition: { duration: 0.72, ease: [0.16, 1, 0.3, 1] as const },
  };

  const scrollUnfurl = {
    initial: { opacity: 0, y: 30, scaleY: 0.14 },
    animate: { opacity: 1, y: 0, scaleY: 1 },
    exit: { opacity: 0, y: 18, scaleY: 0.25 },
    transition: { duration: 0.74, ease: [0.16, 1, 0.3, 1] as const },
    style: { transformOrigin: '50% 50%' },
  };

  const bookOpen = {
    initial: { opacity: 0, y: 34, scaleX: 0.35, scaleY: 0.92 },
    animate: { opacity: 1, y: 0, scaleX: 1, scaleY: 1 },
    exit: { opacity: 0, y: 18, scaleX: 0.75 },
    transition: { duration: 0.72, ease: [0.16, 1, 0.3, 1] as const },
  };

  const rareFrameClass = isRare
    ? 'ring-1 ring-[#f2d47b]/65 shadow-[0_30px_90px_rgba(0,0,0,0.72),0_0_46px_rgba(232,193,96,0.22)]'
    : 'shadow-[0_28px_80px_rgba(0,0,0,0.66)]';

  // =========================================================================
  // 1. HANDWRITTEN LETTER — Cotton stationery unfolding vertically with wax seal
  // =========================================================================
  if (surprise.category === 'letter') {
    return (
      <motion.article
        {...letterUnfold}
        className={`relative w-full ${isTiny ? 'max-w-[390px]' : 'max-w-[465px]'} rounded-[3px] border border-[#b98b34]/60 bg-gradient-to-b from-[#fcf7ec] via-[#f7efe0] to-[#ede0c5] px-7 py-8 text-left text-[#1a2e25] sm:px-10 sm:py-10 ${rareFrameClass}`}
      >
        {onClose && <CloseButton onClose={onClose} tone="light" />}
        <div className="pointer-events-none absolute inset-3 border border-[#b98b34]/22" />

        <div className="mb-4 flex items-center justify-between gap-3 border-b border-[#b98b34]/30 pb-3">
          <p className="min-w-0 font-body text-[12px] italic leading-[1.4] tracking-[0.04em] text-[#7c5c1e]">
            {surprise.label}
            <RarityTag rarity={surprise.rarity} tone="light" />
          </p>
          {/* Miniature crimson wax seal */}
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#c98b3a]/50 bg-gradient-to-br from-[#a31d2b] via-[#7c121e] to-[#4e0a12] text-[#f4d88c] shadow-sm">
            <MotifArt motif={surprise.motif} className="h-4.5 w-4.5" />
          </div>
        </div>

        <h2
          className="font-display text-[26px] font-medium leading-[1.16] text-[#113126] sm:text-[29px]"
          style={{ textWrap: 'balance' }}
        >
          {surprise.title}
        </h2>

        {surprise.salutation && (
          <p className="mt-4 font-display text-[20px] italic text-[#5e4415]">
            {surprise.salutation}
          </p>
        )}

        <p className="mt-3 whitespace-pre-line font-body text-[15px] leading-[1.76] text-[#243d32]">
          {surprise.body}
        </p>

        {surprise.signoff && (
          <p className="mt-5 whitespace-pre-line font-display text-[19px] italic leading-[1.3] text-[#5e4415]">
            {surprise.signoff}
          </p>
        )}

        {surprise.detail && (
          <p className="mt-3 font-body text-[11.5px] italic text-[#7a5d26]">
            {surprise.detail}
          </p>
        )}

        <CardActions
          onAnother={onAnother}
          isSaved={isSaved}
          onToggleSave={onToggleSave}
          tone="light"
          actionLabel={actionLabel}
        />
      </motion.article>
    );
  }

  // =========================================================================
  // 2. ILLUSTRATED POSTCARD — Vintage split postcard from an imaginary place
  // =========================================================================
  if (surprise.category === 'postcard') {
    return (
      <motion.article
        {...postcardGlide}
        className={`relative w-full max-w-[500px] overflow-hidden rounded-[3px] border border-[#c89d47]/60 bg-gradient-to-b from-[#faf4e8] to-[#eee1c7] text-[#173428] ${rareFrameClass}`}
      >
        {onClose && <CloseButton onClose={onClose} tone="light" />}
        {/* Illustrated front vista */}
        <div className="relative h-[168px] w-full overflow-hidden border-b border-[#b98b34]/40 bg-[#072219]">
          <PostcardSceneArt scene={surprise.scene} />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#04140f]/94 via-[#04140f]/60 to-transparent px-5 pt-10 pb-3">
            <p className="font-body text-[11px] italic tracking-[0.06em] text-[#ecd18a]">
              {surprise.location || 'Greetings from afar'}
            </p>
            <h2 className="font-display text-[25px] font-medium leading-[1.08] text-[#fff6e0] sm:text-[27px]">
              {surprise.title}
            </h2>
          </div>
        </div>

        {/* Written reverse with postage stamp & postmark */}
        <div className="px-6 py-6 sm:px-8 sm:py-7">
          <div className="mb-3 flex items-start justify-between gap-4 border-b border-[#b98b34]/25 pb-3">
            <div className="min-w-0">
              <p className="font-body text-[11.5px] italic text-[#7a5a1e]">
                {surprise.label}
                <RarityTag rarity={surprise.rarity} tone="light" />
              </p>
              {surprise.postmark && (
                <p className="mt-0.5 font-body text-[11px] tracking-[0.05em] text-[#6d5932]">
                  {surprise.postmark}
                </p>
              )}
            </div>
            {/* Decorative postage stamp */}
            <div className="flex h-12 w-10 shrink-0 flex-col items-center justify-center border border-dashed border-[#a67b2a]/70 bg-[#0c3c2c] text-[#f2d686]">
              <MotifArt motif={surprise.motif} className="h-5 w-5" />
            </div>
          </div>

          <p className="font-body text-[14.5px] leading-[1.72] text-[#233d32] sm:text-[15px]">
            {surprise.body}
          </p>

          {surprise.detail && (
            <p className="mt-3 font-display text-[17px] italic text-[#76561b]">
              {surprise.detail}
            </p>
          )}

          <CardActions
            onAnother={onAnother}
            isSaved={isSaved}
            onToggleSave={onToggleSave}
            tone="light"
            actionLabel={actionLabel}
          />
        </div>
      </motion.article>
    );
  }

  // =========================================================================
  // 3. POEM — Unfurling parchment scroll with golden rollers
  // =========================================================================
  if (surprise.category === 'poem') {
    return (
      <motion.article {...scrollUnfurl} className="relative w-full max-w-[430px]">
        {/* Top scroll roller */}
        <div className="relative z-10 -mb-2 flex items-center justify-between px-0.5">
          <div className="h-3.5 w-3.5 rounded-full bg-gradient-to-br from-[#f2d47c] to-[#87601c] shadow" />
          <div className="h-3 flex-1 rounded-full bg-gradient-to-b from-[#d9b25a] via-[#f5de9a] to-[#7c591a] shadow-md" />
          <div className="h-3.5 w-3.5 rounded-full bg-gradient-to-br from-[#f2d47c] to-[#87601c] shadow" />
        </div>

        <div
          className={`relative mx-3 border-x border-[#c4973c]/60 bg-gradient-to-b from-[#f4e8ce] via-[#faf2df] to-[#ecdcba] px-7 py-8 text-center text-[#1a3328] sm:px-9 sm:py-9 ${rareFrameClass}`}
        >
          {onClose && <CloseButton onClose={onClose} tone="light" />}
          <div className="mx-auto mb-3 text-[#9a7122]">
            <MotifArt motif={surprise.motif} className="mx-auto h-6 w-6" />
          </div>

          <p className="font-body text-[12px] italic tracking-[0.04em] text-[#7a5a1e]">
            {surprise.label}
            <RarityTag rarity={surprise.rarity} tone="light" />
          </p>

          <h2
            className="mt-1.5 font-display text-[29px] font-medium leading-[1.12] text-[#113125] sm:text-[32px]"
            style={{ textWrap: 'balance' }}
          >
            {surprise.title}
          </h2>

          <div className="mx-auto my-4 h-px w-14 bg-[#b98b34]/45" />

          <p className="whitespace-pre-line font-display text-[21px] italic leading-[1.48] text-[#1f3d30] sm:text-[22px]">
            {surprise.body}
          </p>

          {surprise.detail && (
            <p className="mt-5 font-body text-[12px] tracking-[0.04em] text-[#785a20]">
              {surprise.detail}
            </p>
          )}

          <CardActions
            onAnother={onAnother}
            isSaved={isSaved}
            onToggleSave={onToggleSave}
            tone="light"
            actionLabel={actionLabel}
          />
        </div>

        {/* Bottom scroll roller */}
        <div className="relative z-10 -mt-2 flex items-center justify-between px-0.5">
          <div className="h-3.5 w-3.5 rounded-full bg-gradient-to-br from-[#f2d47c] to-[#87601c] shadow" />
          <div className="h-3 flex-1 rounded-full bg-gradient-to-b from-[#d9b25a] via-[#f5de9a] to-[#7c591a] shadow-md" />
          <div className="h-3.5 w-3.5 rounded-full bg-gradient-to-br from-[#f2d47c] to-[#87601c] shadow" />
        </div>
      </motion.article>
    );
  }

  // =========================================================================
  // 4. FICTIONAL INVITATION — Engraved emerald & antique gold winter soirée card
  // =========================================================================
  if (surprise.category === 'invitation') {
    return (
      <motion.article
        {...defaultEntrance}
        className={`relative w-full max-w-[455px] rounded-sm border border-[#e3be68]/70 bg-gradient-to-b from-[#0b3426] via-[#07241a] to-[#051a13] px-8 py-9 text-center text-[#f7f0df] sm:px-10 sm:py-10 ${rareFrameClass}`}
      >
        {onClose && <CloseButton onClose={onClose} tone="dark" />}
        <div className="pointer-events-none absolute inset-2.5 border border-[#e3be68]/30" />
        <CornerFiligree className="pointer-events-none absolute top-4 left-4 h-6 w-6 text-[#e3be68]" />
        <CornerFiligree className="pointer-events-none absolute top-4 right-4 h-6 w-6 rotate-90 text-[#e3be68]" />
        <CornerFiligree className="pointer-events-none absolute bottom-4 left-4 h-6 w-6 -rotate-90 text-[#e3be68]" />
        <CornerFiligree className="pointer-events-none absolute right-4 bottom-4 h-6 w-6 rotate-180 text-[#e3be68]" />

        <p className="font-body text-[11.5px] italic tracking-[0.07em] text-[#e2c272]">
          {surprise.label}
          <RarityTag rarity={surprise.rarity} tone="dark" />
        </p>

        <div className="mx-auto my-3.5 flex h-11 w-11 items-center justify-center rounded-full border border-[#e3be68]/50 text-[#f4d786]">
          <MotifArt motif={surprise.motif} className="h-6 w-6" />
        </div>

        <h2
          className="font-display text-[30px] font-medium leading-[1.12] text-[#fff6df] sm:text-[34px]"
          style={{ textWrap: 'balance' }}
        >
          {surprise.title}
        </h2>

        <div className="mx-auto my-4 h-px w-16 bg-[#e3be68]/45" />

        <p className="font-body text-[15px] leading-[1.72] text-[#e8dfcb] sm:text-[15.5px]">
          {surprise.body}
        </p>

        {surprise.detail && (
          <p className="mt-5 font-display text-[17.5px] italic text-[#ecd080]">
            {surprise.detail}
          </p>
        )}

        <CardActions
          onAnother={onAnother}
          isSaved={isSaved}
          onToggleSave={onToggleSave}
          tone="dark"
          actionLabel={actionLabel}
        />
      </motion.article>
    );
  }

  // =========================================================================
  // 5. WISH — Warm ivory folded Christmas card with antique gold seal
  // =========================================================================
  if (surprise.category === 'wish') {
    return (
      <motion.article
        {...defaultEntrance}
        className={`relative w-full ${isTiny ? 'max-w-[390px]' : 'max-w-[440px]'} rounded-sm border border-[#c89d47]/55 bg-gradient-to-b from-[#faf4e8] via-[#f6eedc] to-[#eee2ca] px-7 py-8 text-center text-[#133529] sm:px-10 sm:py-10 ${rareFrameClass}`}
      >
        {onClose && <CloseButton onClose={onClose} tone="light" />}
        <CornerFiligree className="pointer-events-none absolute top-3 left-3 h-7 w-7 text-[#a87b29]" />
        <CornerFiligree className="pointer-events-none absolute top-3 right-3 h-7 w-7 rotate-90 text-[#a87b29]" />
        <CornerFiligree className="pointer-events-none absolute bottom-3 left-3 h-7 w-7 -rotate-90 text-[#a87b29]" />
        <CornerFiligree className="pointer-events-none absolute right-3 bottom-3 h-7 w-7 rotate-180 text-[#a87b29]" />

        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-[#a87b29]/45 bg-gradient-to-br from-[#e9c86f] via-[#c79940] to-[#986e22] text-[#faf3e2] shadow-sm">
          <MotifArt motif={surprise.motif} className="h-6 w-6" />
        </div>

        <p className="font-body text-[12px] italic tracking-[0.04em] text-[#7a5a1e]">
          {surprise.label}
          <RarityTag rarity={surprise.rarity} tone="light" />
        </p>

        <h2
          className="mt-2 font-display text-[30px] font-medium leading-[1.12] text-[#103226] sm:text-[34px]"
          style={{ textWrap: 'balance' }}
        >
          {surprise.title}
        </h2>

        <div className="mx-auto my-4 h-px w-16 bg-[#b98b34]/45" />

        <p className="font-body text-[15px] leading-[1.7] text-[#244236] sm:text-[16px]">
          {surprise.body}
        </p>

        {surprise.detail && (
          <p className="mt-5 font-display text-[17px] italic text-[#7a5a1e]">
            {surprise.detail}
          </p>
        )}

        <CardActions
          onAnother={onAnother}
          isSaved={isSaved}
          onToggleSave={onToggleSave}
          tone="light"
          actionLabel={actionLabel}
        />
      </motion.article>
    );
  }

  // =========================================================================
  // 6. FORTUNE — Elongated gilded deckle-edged fortune slip
  // =========================================================================
  if (surprise.category === 'fortune') {
    return (
      <motion.article
        {...defaultEntrance}
        className={`relative w-full ${isTiny ? 'max-w-[400px]' : 'max-w-[460px]'} rounded-[2px] border border-[#e3be68]/70 bg-gradient-to-r from-[#2c210b] via-[#3c2d0f] to-[#2c210b] px-7 py-7 text-center text-[#f7ebd0] sm:px-10 sm:py-8 ${rareFrameClass}`}
      >
        {onClose && <CloseButton onClose={onClose} tone="dark" />}
        <div className="pointer-events-none absolute inset-2.5 border border-[#e3be68]/28" />

        <div className="mx-auto mb-3 flex items-center justify-center gap-3 text-[#e7c46a]">
          <span className="h-px w-8 bg-[#e7c46a]/45" />
          <MotifArt motif={surprise.motif} className="h-6 w-6" />
          <span className="h-px w-8 bg-[#e7c46a]/45" />
        </div>

        <p className="font-body text-[12px] tracking-[0.06em] text-[#dfbe74]">
          {surprise.label}
          <RarityTag rarity={surprise.rarity} tone="dark" />
        </p>

        <h2
          className="mt-2 font-display text-[28px] font-medium leading-[1.15] text-[#fff6df] sm:text-[32px]"
          style={{ textWrap: 'balance' }}
        >
          {surprise.title}
        </h2>

        <p className="mt-4 font-body text-[16px] italic leading-[1.68] text-[#f3e4be]">
          {surprise.body}
        </p>

        {surprise.detail && (
          <p className="mt-5 font-body text-[12px] tracking-[0.04em] text-[#d5b368]">
            {surprise.detail}
          </p>
        )}

        <CardActions
          onAnother={onAnother}
          isSaved={isSaved}
          onToggleSave={onToggleSave}
          tone="dark"
          actionLabel={actionLabel}
        />
      </motion.article>
    );
  }

  // =========================================================================
  // 7. QUOTE — Refined open typographic composition in emerald & fine gold
  // =========================================================================
  if (surprise.category === 'quote') {
    return (
      <motion.article
        {...defaultEntrance}
        className={`relative w-full max-w-[490px] rounded-sm border border-[#d8ad52]/40 bg-[#07231a]/96 px-8 py-9 text-center text-[#f5eee0] sm:px-12 sm:py-11 ${rareFrameClass}`}
      >
        {onClose && <CloseButton onClose={onClose} tone="dark" />}
        <p className="font-body text-[12px] italic tracking-[0.05em] text-[#dfc078]">
          {surprise.label}
          <span className="mx-2 opacity-50" aria-hidden="true">·</span>
          {surprise.title}
          <RarityTag rarity={surprise.rarity} tone="dark" />
        </p>

        <blockquote
          className="mt-6 font-display text-[27px] font-normal italic leading-[1.32] text-[#faf4e4] sm:text-[32px]"
          style={{ textWrap: 'balance' }}
        >
          {surprise.body}
        </blockquote>

        <div className="mx-auto mt-6 h-px w-12 bg-[#d8ad52]/55" />

        {surprise.detail && (
          <p className="mt-4 font-body text-[12px] tracking-[0.04em] text-[#c7b999]">
            {surprise.detail}
          </p>
        )}

        <CardActions
          onAnother={onAnother}
          isSaved={isSaved}
          onToggleSave={onToggleSave}
          tone="dark"
          actionLabel={actionLabel}
        />
      </motion.article>
    );
  }

  // =========================================================================
  // 8. STORY — Miniature illustrated storybook opening horizontally with drop cap
  // =========================================================================
  if (surprise.category === 'story') {
    const firstChar = surprise.body.charAt(0);
    const restText = surprise.body.slice(1);
    return (
      <motion.article
        {...bookOpen}
        className={`relative w-full max-w-[485px] rounded-sm border border-[#b98b34]/55 bg-gradient-to-b from-[#faf4e7] to-[#efe3cb] px-7 py-7 text-[#16362b] sm:px-10 sm:py-9 ${rareFrameClass}`}
      >
        {onClose && <CloseButton onClose={onClose} tone="light" />}
        <div className="mb-4 flex items-center justify-between border-b border-[#b98b34]/30 pb-3 pr-7 text-[12px] text-[#7a5a1e]">
          <span className="italic">
            {surprise.label}
            <RarityTag rarity={surprise.rarity} tone="light" />
          </span>
          <span>{surprise.detail}</span>
        </div>

        <div className="mb-4 flex items-center gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-sm border border-[#b98b34]/35 bg-[#0e3f30] text-[#edd080]">
            <MotifArt motif={surprise.motif} className="h-7 w-7" />
          </div>
          <h2
            className="font-display text-[28px] font-medium leading-[1.12] text-[#0f3024] sm:text-[31px]"
            style={{ textWrap: 'balance' }}
          >
            {surprise.title}
          </h2>
        </div>

        <p className="font-body text-[15px] leading-[1.72] text-[#223c31] sm:text-[15.5px]">
          <span className="float-left mr-2.5 mt-0.5 font-display text-[48px] font-semibold leading-[0.82] text-[#9b7122]">
            {firstChar}
          </span>
          {restText}
        </p>

        <CardActions
          onAnother={onAnother}
          isSaved={isSaved}
          onToggleSave={onToggleSave}
          tone="light"
          actionLabel={actionLabel}
        />
      </motion.article>
    );
  }

  // =========================================================================
  // 9. FUNNY / MISCHIEVOUS — Vintage festive decree (supports revealNote)
  // =========================================================================
  if (surprise.category === 'funny') {
    return (
      <motion.article
        {...defaultEntrance}
        className={`relative w-full max-w-[445px] rounded-sm border-2 border-dashed border-[#c4953b]/70 bg-[#faf2df] px-7 py-8 text-center text-[#163428] sm:px-9 sm:py-9 ${rareFrameClass}`}
      >
        {onClose && <CloseButton onClose={onClose} tone="light" />}
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-[#b98b34]/45 bg-[#0d4231] text-[#f0d07a]">
          <MotifArt motif={surprise.motif} className="h-6 w-6" />
        </div>

        <p className="font-body text-[12px] tracking-[0.06em] text-[#8d661e]">
          {surprise.label}
          <RarityTag rarity={surprise.rarity} tone="light" />
        </p>

        <h2
          className="mt-1.5 font-display text-[30px] font-semibold leading-[1.12] text-[#0f3124] sm:text-[34px]"
          style={{ textWrap: 'balance' }}
        >
          {surprise.title}
        </h2>

        <p className="mt-4 font-body text-[15px] leading-[1.68] text-[#223e32] sm:text-[16px]">
          {surprise.body}
        </p>

        {surprise.revealNote && (
          <div className="mt-5">
            {!mischiefRevealed ? (
              <button
                type="button"
                onClick={() => setMischiefRevealed(true)}
                className="cursor-pointer border-b border-[#8e6318]/65 pb-0.5 font-body text-[13px] italic text-[#7a5210] transition-colors hover:border-[#103226] hover:text-[#103226]"
              >
                Peek underneath the tissue paper
              </button>
            ) : (
              <motion.p
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-sm border border-[#c4953b]/40 bg-[#f2e5c6] px-4 py-3 font-body text-[14px] italic leading-[1.6] text-[#173528]"
              >
                {surprise.revealNote}
              </motion.p>
            )}
          </div>
        )}

        {surprise.detail && (
          <p className="mt-5 border-t border-[#c4953b]/30 pt-3 font-body text-[12px] italic text-[#77581f]">
            {surprise.detail}
          </p>
        )}

        <CardActions
          onAnother={onAnother}
          isSaved={isSaved}
          onToggleSave={onToggleSave}
          tone="light"
          actionLabel={actionLabel}
        />
      </motion.article>
    );
  }

  // =========================================================================
  // 10. IMAGINARY GIFT — Gilded keepsake deed floating below the 3D miniature
  // =========================================================================
  if (surprise.category === 'gift') {
    return (
      <motion.article
        {...defaultEntrance}
        className={`relative w-full ${isTiny ? 'max-w-[395px]' : 'max-w-[450px]'} rounded-sm border border-[#e0b95f]/65 bg-gradient-to-b from-[#0a3325] to-[#062118] px-7 py-8 text-center text-[#f7f0e0] sm:px-10 sm:py-9 ${rareFrameClass}`}
      >
        {onClose && <CloseButton onClose={onClose} tone="dark" />}
        <CornerFiligree className="pointer-events-none absolute top-3 left-3 h-6 w-6 text-[#e0b95f]" />
        <CornerFiligree className="pointer-events-none absolute top-3 right-3 h-6 w-6 rotate-90 text-[#e0b95f]" />
        <CornerFiligree className="pointer-events-none absolute bottom-3 left-3 h-6 w-6 -rotate-90 text-[#e0b95f]" />
        <CornerFiligree className="pointer-events-none absolute right-3 bottom-3 h-6 w-6 rotate-180 text-[#e0b95f]" />

        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-[#e0b95f]/50 bg-[#124b37] text-[#f4d786]">
          <MotifArt motif={surprise.motif} className="h-6 w-6" />
        </div>

        <p className="font-body text-[12px] tracking-[0.06em] text-[#e3c270]">
          {surprise.label}
          <RarityTag rarity={surprise.rarity} tone="dark" />
        </p>

        <h2
          className="mt-2 font-display text-[30px] font-medium leading-[1.12] text-[#fff6e2] sm:text-[34px]"
          style={{ textWrap: 'balance' }}
        >
          {surprise.title}
        </h2>

        <p className="mt-4 font-body text-[15px] leading-[1.7] text-[#e6decb] sm:text-[15.5px]">
          {surprise.body}
        </p>

        {surprise.detail && (
          <p className="mt-5 font-body text-[12px] italic text-[#d8b86a]">
            {surprise.detail}
          </p>
        )}

        <CardActions
          onAnother={onAnother}
          isSaved={isSaved}
          onToggleSave={onToggleSave}
          tone="dark"
          actionLabel={actionLabel}
        />
      </motion.article>
    );
  }

  // =========================================================================
  // 11. RANDOM DELIGHTS — Tailored surprise card (supports interactive riddles)
  // =========================================================================
  return (
    <motion.article
      {...defaultEntrance}
      className={`relative w-full ${isTiny ? 'max-w-[395px]' : 'max-w-[450px]'} rounded-sm border border-[#c89d47]/55 bg-gradient-to-b from-[#0c3125] to-[#071f17] px-7 py-8 text-center text-[#f5eee0] sm:px-10 sm:py-9 ${rareFrameClass}`}
    >
      {onClose && <CloseButton onClose={onClose} tone="dark" />}
      <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center text-[#ebc972]">
        <MotifArt motif={surprise.motif} className="h-7 w-7" />
      </div>

      <p className="font-body text-[12px] italic tracking-[0.04em] text-[#dfc074]">
        {surprise.label}
        <RarityTag rarity={surprise.rarity} tone="dark" />
      </p>

      <h2
        className="mt-1.5 font-display text-[29px] font-medium leading-[1.14] text-[#fff6e2] sm:text-[33px]"
        style={{ textWrap: 'balance' }}
      >
        {surprise.title}
      </h2>

      <p className="mt-4 font-body text-[15px] leading-[1.7] text-[#e7dfcd] sm:text-[15.5px]">
        {surprise.body}
      </p>

      {surprise.riddleAnswer && (
        <div className="mt-5">
          {!riddleRevealed ? (
            <button
              type="button"
              onClick={() => setRiddleRevealed(true)}
              className="cursor-pointer border-b border-[#e5c26c]/60 pb-0.5 font-body text-[13px] italic text-[#f0d280] transition-colors hover:border-[#fff3cb] hover:text-[#fff3cb]"
            >
              Reveal the answer
            </button>
          ) : (
            <motion.p
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="border-t border-[#d8ad52]/25 pt-3 font-display text-[20px] italic text-[#f4d888]"
            >
              {surprise.riddleAnswer}
            </motion.p>
          )}
        </div>
      )}

      {!surprise.riddleAnswer && surprise.detail && (
        <p className="mt-5 font-body text-[12px] italic text-[#cbb88c]">
          {surprise.detail}
        </p>
      )}

      <CardActions
        onAnother={onAnother}
        isSaved={isSaved}
        onToggleSave={onToggleSave}
        tone="dark"
        actionLabel={actionLabel}
      />
    </motion.article>
  );
}
