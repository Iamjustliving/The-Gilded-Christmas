import { useCallback, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { BookOpen, Volume2, VolumeX } from 'lucide-react';
import { GiftCanvas, type DiscoveryKind, type SequenceStage } from './components/GiftCanvas';
import { SurpriseCard } from './components/SurpriseCard';
import { KeepsakeDrawer } from './components/KeepsakeDrawer';
import {
  EASTER_EGG_SURPRISES,
  surpriseDeck,
  type Surprise,
  type SurpriseRarity,
} from './data/surprises';
import { GIFT_WRAP_THEMES, pickNextThemeIndex, type GiftRarity } from './data/themes';
import { loadKeepsakes, toggleKeepsake, type SavedKeepsake } from './utils/keepsakes';
import { festiveAudio } from './utils/sound';

function mapThemeRarity(rarity: GiftRarity): SurpriseRarity | undefined {
  if (rarity === 'rare') return 'rare';
  if (rarity === 'tiny') return 'tiny';
  if (rarity === 'mischief') return 'mischief';
  if (rarity === 'classic') return 'common';
  return undefined;
}

function getIdleWhisper(hovered: boolean, rarity: GiftRarity): string {
  if (hovered) {
    if (rarity === 'rare') return 'Something rare gleams inside...';
    if (rarity === 'mischief') return 'It seems to be shaking...';
    if (rarity === 'tiny') return 'A tiny wonder waits inside...';
    if (rarity === 'nested') return 'Perhaps there is more than one layer...';
    return 'A little something awaits...';
  }
  if (rarity === 'rare') return 'A rare golden parcel has arrived';
  if (rarity === 'mischief') return 'Something restless sits beneath the ribbon';
  if (rarity === 'tiny') return 'Select the tiny parcel to unwrap';
  return 'Select the present to unwrap';
}

export default function App() {
  const [stage, setStage] = useState<SequenceStage>('idle');
  const [hovered, setHovered] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [activeSurprise, setActiveSurprise] = useState<Surprise>(() => surpriseDeck.next('common'));
  const pendingSurpriseRef = useRef<Surprise | null>(null);
  const [themeIndex, setThemeIndex] = useState(0);
  const [totalOpened, setTotalOpened] = useState(0);
  const [openSignal, setOpenSignal] = useState(0);
  const [resetSignal, setResetSignal] = useState(0);

  // Keepsake archive (localStorage memory book)
  const [keepsakes, setKeepsakes] = useState<SavedKeepsake[]>(() => loadKeepsakes());
  const [archiveOpen, setArchiveOpen] = useState(false);

  // Easter egg secret card overlay (dismissible without forcing a rewrap)
  const [easterEggCard, setEasterEggCard] = useState<Surprise | null>(null);

  const currentTheme = GIFT_WRAP_THEMES[themeIndex % GIFT_WRAP_THEMES.length];

  const handleToggleSound = useCallback(() => {
    festiveAudio.unlock();
    setSoundEnabled((prev) => {
      const next = !prev;
      festiveAudio.setEnabled(next);
      return next;
    });
  }, []);

  const handleToggleSave = useCallback((surprise: Surprise) => {
    setKeepsakes((prev) => toggleKeepsake(prev, surprise));
  }, []);

  const handleStageChange = useCallback((nextStage: SequenceStage) => {
    setStage(nextStage);
    if (nextStage === 'idle' && pendingSurpriseRef.current) {
      setActiveSurprise(pendingSurpriseRef.current);
      pendingSurpriseRef.current = null;
    }
  }, []);

  const handleRequestOpen = useCallback(() => {
    if (stage !== 'idle') return;
    setEasterEggCard(null);
    festiveAudio.unlock();
    setOpenSignal((n) => n + 1);
  }, [stage]);

  const handleRequestRewrap = useCallback(() => {
    if (stage !== 'discovery') return;
    const nextTotal = totalOpened + 1;
    setTotalOpened(nextTotal);
    const nextThemeIdx = pickNextThemeIndex(themeIndex, nextTotal);
    const nextTheme = GIFT_WRAP_THEMES[nextThemeIdx];
    pendingSurpriseRef.current = surpriseDeck.next(mapThemeRarity(nextTheme.rarity));
    setThemeIndex(nextThemeIdx);
    setResetSignal((n) => n + 1);
  }, [stage, themeIndex, totalOpened]);

  const handleEasterEggFound = useCallback((kind: DiscoveryKind) => {
    setEasterEggCard(EASTER_EGG_SURPRISES[kind]);
  }, []);

  const showHint = stage === 'idle' && !easterEggCard && !archiveOpen;
  const showSurprise = stage === 'discovery' && !archiveOpen;
  const activeSaved = keepsakes.some((k) => k.id === activeSurprise.id);
  const eggSaved = easterEggCard ? keepsakes.some((k) => k.id === easterEggCard.id) : false;

  return (
    <main className="relative h-[100svh] w-screen overflow-hidden bg-[#04140f] text-[#f5eee0]">
      {/* Dedicated Full-Viewport 3D Stage */}
      <div className="absolute inset-0 z-0">
        <GiftCanvas
          activeSurprise={activeSurprise}
          themeIndex={themeIndex}
          resetSignal={resetSignal}
          openSignal={openSignal}
          onStageChange={handleStageChange}
          onHoverChange={setHovered}
          onRequestOpen={handleRequestOpen}
          onRequestRewrap={handleRequestRewrap}
          onEasterEggFound={handleEasterEggFound}
        />
      </div>

      {/* Subtle corner vignette so the emerald center glows effortlessly */}
      <div
        className="pointer-events-none absolute inset-0 z-[1]"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(4,20,15,0) 48%, rgba(2,10,7,0.58) 100%)',
        }}
      />

      {/* Minimal Top Bar: Quiet Title + Archive & Sound Controls */}
      <header className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center justify-between px-6 py-5 sm:px-9 sm:py-6">
        <h1 className="font-display text-[22px] font-medium tracking-[0.04em] text-[#f3e6c4] sm:text-[26px]">
          The Gilded Christmas
        </h1>

        <div className="pointer-events-auto flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              festiveAudio.unlock();
              setArchiveOpen(true);
            }}
            aria-label={
              keepsakes.length > 0
                ? `Open memory book (${keepsakes.length} saved)`
                : 'Open memory book'
            }
            className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full border border-[#d8ad52]/30 bg-[#062017]/82 px-3 text-[#eed596] transition-colors duration-200 hover:border-[#e9c973]/70 hover:text-[#fff6dd] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d8ad52]"
          >
            <BookOpen className="h-[17px] w-[17px]" />
            {keepsakes.length > 0 && (
              <span className="font-body text-[12px] tabular-nums leading-none">
                {keepsakes.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={handleToggleSound}
            aria-label={soundEnabled ? 'Mute sound' : 'Unmute sound'}
            aria-pressed={soundEnabled}
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#d8ad52]/30 bg-[#062017]/82 text-[#eed596] transition-colors duration-200 hover:border-[#e9c973]/70 hover:text-[#fff6dd] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d8ad52]"
          >
            {soundEnabled ? <Volume2 className="h-[18px] w-[18px]" /> : <VolumeX className="h-[18px] w-[18px]" />}
          </button>
        </div>
      </header>

      {/* Keyboard accessible invisible trigger for the present */}
      {stage === 'idle' && !archiveOpen && !easterEggCard && (
        <button
          type="button"
          onClick={handleRequestOpen}
          className="sr-only focus:not-sr-only focus:fixed focus:bottom-16 focus:left-1/2 focus:z-30 focus:-translate-x-1/2 focus:rounded-sm focus:border focus:border-[#e9c973] focus:bg-[#08291e] focus:px-5 focus:py-2.5 focus:text-sm focus:text-[#fff4d4]"
        >
          Open the present
        </button>
      )}

      {/* Contextual Bottom Whisper Hint (zero chunky buttons!) */}
      <div className="pointer-events-none absolute inset-x-0 bottom-6 z-20 flex justify-center px-6 sm:bottom-8">
        <AnimatePresence mode="wait">
          {showHint && (
            <motion.p
              key={`${currentTheme.id}-${hovered ? 'hover' : 'idle'}`}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: hovered ? 0.96 : 0.64, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              className="text-center font-display text-[19px] italic tracking-[0.03em] text-[#f2dfb0] sm:text-[21px]"
            >
              {getIdleWhisper(hovered, currentTheme.rarity)}
            </motion.p>
          )}
        </AnimatePresence>
      </div>

      {/* Keepsake Surprise Reveal Overlay (emerges gracefully from the box center) */}
      <AnimatePresence>
        {showSurprise && (
          <motion.section
            key={activeSurprise.id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45 }}
            aria-live="polite"
            className="pointer-events-auto absolute inset-0 z-30 flex items-center justify-center overflow-y-auto px-5 py-20"
            style={{
              background:
                'radial-gradient(ellipse at center, rgba(4,20,15,0.42) 0%, rgba(2,10,7,0.68) 100%)',
            }}
          >
            <SurpriseCard
              surprise={activeSurprise}
              isSaved={activeSaved}
              onToggleSave={() => handleToggleSave(activeSurprise)}
              onAnother={handleRequestRewrap}
            />
          </motion.section>
        )}
      </AnimatePresence>

      {/* Hidden Easter Egg Secret Discovery Overlay */}
      <AnimatePresence>
        {easterEggCard && !archiveOpen && (
          <motion.section
            key={easterEggCard.id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.32 }}
            aria-live="polite"
            onClick={() => setEasterEggCard(null)}
            className="pointer-events-auto absolute inset-0 z-30 flex items-center justify-center overflow-y-auto px-5 py-20"
            style={{
              background:
                'radial-gradient(ellipse at center, rgba(4,20,15,0.38) 0%, rgba(2,10,7,0.68) 100%)',
            }}
          >
            <div onClick={(e) => e.stopPropagation()} className="flex w-full justify-center">
              <SurpriseCard
                surprise={easterEggCard}
                isSaved={eggSaved}
                onToggleSave={() => handleToggleSave(easterEggCard)}
                onAnother={() => setEasterEggCard(null)}
                onClose={() => setEasterEggCard(null)}
                actionLabel="Return to the present"
              />
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Christmas Memory Book Archive Drawer */}
      <KeepsakeDrawer
        open={archiveOpen}
        keepsakes={keepsakes}
        onClose={() => setArchiveOpen(false)}
        onToggleSave={handleToggleSave}
      />
    </main>
  );
}
