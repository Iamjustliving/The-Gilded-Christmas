import type { Surprise } from '../data/surprises';

const STORAGE_KEY = 'gilded_christmas_keepsakes_v1';

export interface SavedKeepsake extends Surprise {
  savedAt: number;
}

export function loadKeepsakes(): SavedKeepsake[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is SavedKeepsake =>
        typeof item === 'object' && item !== null && typeof item.id === 'string' && typeof item.title === 'string'
    );
  } catch {
    return [];
  }
}

export function saveKeepsakes(items: SavedKeepsake[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Graceful fallback if storage quota is reached or unavailable
  }
}

export function toggleKeepsake(items: SavedKeepsake[], surprise: Surprise): SavedKeepsake[] {
  const exists = items.some((i) => i.id === surprise.id);
  const next = exists
    ? items.filter((i) => i.id !== surprise.id)
    : [{ ...surprise, savedAt: Date.now() }, ...items];
  saveKeepsakes(next);
  return next;
}
