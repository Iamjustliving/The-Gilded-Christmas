import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, BookOpen, Sparkles, Trash2, X } from 'lucide-react';
import type { SavedKeepsake } from '../utils/keepsakes';
import { SurpriseCard } from './SurpriseCard';

type ArchiveFilter = 'all' | 'notes' | 'postcards' | 'stories' | 'funny' | 'rare';

const FILTERS: { id: ArchiveFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'notes', label: 'Letters & Wishes' },
  { id: 'postcards', label: 'Postcards' },
  { id: 'stories', label: 'Stories & Poems' },
  { id: 'funny', label: 'Funny' },
  { id: 'rare', label: 'Rare' },
];

interface KeepsakeDrawerProps {
  open: boolean;
  keepsakes: SavedKeepsake[];
  onClose: () => void;
  onToggleSave: (item: SavedKeepsake) => void;
}

function formatSavedDate(ts: number): string {
  try {
    return new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  } catch {
    return '';
  }
}

export function KeepsakeDrawer({ open, keepsakes, onClose, onToggleSave }: KeepsakeDrawerProps) {
  const [filter, setFilter] = useState<ArchiveFilter>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const selected = useMemo(
    () => keepsakes.find((k) => k.id === selectedId) ?? null,
    [keepsakes, selectedId]
  );

  const filtered = useMemo(() => {
    switch (filter) {
      case 'notes':
        return keepsakes.filter((k) => k.category === 'wish' || k.category === 'letter' || k.category === 'invitation');
      case 'postcards':
        return keepsakes.filter((k) => k.category === 'postcard');
      case 'stories':
        return keepsakes.filter((k) => k.category === 'story' || k.category === 'poem' || k.category === 'quote');
      case 'funny':
        return keepsakes.filter((k) => k.category === 'funny');
      case 'rare':
        return keepsakes.filter((k) => k.rarity === 'rare' || k.rarity === 'tiny');
      default:
        return keepsakes;
    }
  }, [keepsakes, filter]);

  const handleClose = () => {
    setSelectedId(null);
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          className="fixed inset-0 z-40 flex items-stretch justify-end bg-[#020c09]/78"
          onClick={handleClose}
        >
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="Keepsake Memory Book"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative flex h-full w-full max-w-[540px] flex-col border-l border-[#d8ad52]/35 bg-[#062118] text-[#f5eee0] shadow-[-20px_0_70px_rgba(0,0,0,0.65)]"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[#d8ad52]/25 px-6 py-5 sm:px-7">
              <div className="flex items-center gap-3">
                <BookOpen className="h-5 w-5 text-[#e6c36c]" />
                <div>
                  <h2 className="font-display text-[24px] font-medium leading-none text-[#fff5dc]">
                    Memory Book
                  </h2>
                  <p className="mt-1 font-body text-[12px] italic text-[#cbb88c]">
                    {keepsakes.length === 0
                      ? 'Your winter collection awaits'
                      : `${keepsakes.length} ${keepsakes.length === 1 ? 'keepsake' : 'keepsakes'} tucked away`}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleClose}
                aria-label="Close memory book"
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#d8ad52]/28 text-[#eed596] transition-colors hover:border-[#e9c973]/70 hover:text-[#fff6dd]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {selected ? (
              <div className="flex flex-1 flex-col overflow-y-auto px-5 py-6 sm:px-7">
                <button
                  type="button"
                  onClick={() => setSelectedId(null)}
                  className="mb-5 inline-flex w-fit cursor-pointer items-center gap-1.5 font-body text-[12.5px] text-[#e0c276] transition-colors hover:text-[#fff3d2]"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Back to archive</span>
                </button>

                <div className="flex flex-1 items-start justify-center pb-6">
                  <SurpriseCard
                    surprise={selected}
                    isSaved={true}
                    onToggleSave={() => {
                      onToggleSave(selected);
                      setSelectedId(null);
                    }}
                    onAnother={() => setSelectedId(null)}
                    actionLabel="Back to archive"
                  />
                </div>
              </div>
            ) : (
              <>
                {/* Single-line filter bar */}
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-[#d8ad52]/18 px-6 py-2.5 sm:px-7">
                  {FILTERS.map((f) => {
                    const active = filter === f.id;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setFilter(f.id)}
                        className={`shrink-0 cursor-pointer border-b-2 px-1 py-1.5 font-body text-[12px] tracking-[0.02em] whitespace-nowrap transition-colors ${
                          active
                            ? 'border-[#e6c36c] text-[#fff4d6]'
                            : 'border-transparent text-[#bca97c] hover:text-[#f2dfb0]'
                        }`}
                      >
                        {f.label}
                      </button>
                    );
                  })}
                </div>

                {/* Saved keepsakes list */}
                <div className="flex-1 overflow-y-auto px-6 py-5 sm:px-7">
                  {filtered.length === 0 ? (
                    <div className="flex h-full flex-col items-center justify-center py-12 text-center">
                      <Sparkles className="mb-3 h-7 w-7 text-[#d8ad52]/55" />
                      <p className="font-display text-[22px] italic text-[#f2e2b8]">
                        {keepsakes.length === 0
                          ? 'No keepsakes saved yet'
                          : 'Nothing tucked under this chapter'}
                      </p>
                      <p className="mt-2 max-w-[290px] font-body text-[13.5px] leading-[1.6] text-[#c4b48f]">
                        {keepsakes.length === 0
                          ? 'When you open a present you would like to remember, tap Keep to preserve it here.'
                          : 'Try another filter above or unwrap another parcel under the tree.'}
                      </p>
                    </div>
                  ) : (
                    <ul className="divide-y divide-[#d8ad52]/18">
                      {filtered.map((item) => (
                        <li key={item.id} className="group flex items-start justify-between gap-4 py-4">
                          <button
                            type="button"
                            onClick={() => setSelectedId(item.id)}
                            className="min-w-0 flex-1 cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d8ad52]"
                          >
                            <p className="flex items-center gap-1.5 font-body text-[11.5px] italic text-[#dfc074]">
                              <span className="truncate">{item.label}</span>
                              {item.rarity === 'rare' && (
                                <Sparkles className="h-3 w-3 shrink-0 text-[#f4d884]" />
                              )}
                              {item.savedAt ? (
                                <span className="shrink-0 text-[#9c9278]">
                                  · {formatSavedDate(item.savedAt)}
                                </span>
                              ) : null}
                            </p>
                            <h3 className="mt-0.5 font-display text-[22px] font-medium leading-[1.15] text-[#faf1db] transition-colors group-hover:text-[#f6d98a]">
                              {item.title}
                            </h3>
                            <p className="mt-1 line-clamp-2 font-body text-[13px] leading-[1.5] text-[#c8bda2]">
                              {item.body}
                            </p>
                          </button>

                          <button
                            type="button"
                            onClick={() => onToggleSave(item)}
                            aria-label={`Remove ${item.title} from memory book`}
                            className="mt-1 inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-sm text-[#9c8c68] transition-colors hover:bg-[#d8ad52]/12 hover:text-[#f0c670]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </>
            )}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
