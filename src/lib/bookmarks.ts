import { useSyncExternalStore } from 'react';

/**
 * Local Lab bookmarks/pins, persisted in localStorage as a list of
 * `owner/name` repository identifiers. Shared by Lab cards and the repo
 * detail drawer so bookmark state stays in sync everywhere.
 */
export const BOOKMARK_STORAGE_KEY = 'antherLabBookmarks:v1';

const EMPTY: string[] = [];

function readBookmarks(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(BOOKMARK_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    const result: string[] = [];
    for (const item of parsed) {
      if (typeof item !== 'string') continue;
      const trimmed = item.trim();
      if (!trimmed || seen.has(trimmed.toLowerCase())) continue;
      seen.add(trimmed.toLowerCase());
      result.push(trimmed);
    }
    return result;
  } catch {
    return [];
  }
}

let bookmarks: string[] = readBookmarks();
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key !== null && event.key !== BOOKMARK_STORAGE_KEY) return;
    bookmarks = readBookmarks();
    emit();
  });
}

function write(next: string[]) {
  bookmarks = next;
  try {
    localStorage.setItem(BOOKMARK_STORAGE_KEY, JSON.stringify(next));
  } catch {
    /* storage unavailable — bookmarks remain for this visit */
  }
  emit();
}

/** Returns true when the repository is bookmarked after the toggle. */
export function toggleBookmark(fullName: string): boolean {
  const needle = fullName.toLowerCase();
  const exists = bookmarks.some((item) => item.toLowerCase() === needle);
  if (exists) {
    write(bookmarks.filter((item) => item.toLowerCase() !== needle));
    return false;
  }
  write([...bookmarks, fullName]);
  return true;
}

export function isBookmarked(fullName: string): boolean {
  const needle = fullName.toLowerCase();
  return bookmarks.some((item) => item.toLowerCase() === needle);
}

export function useBookmarks() {
  const list = useSyncExternalStore(
    subscribe,
    () => bookmarks,
    () => EMPTY,
  );
  return {
    bookmarks: list,
    isBookmarked,
    toggleBookmark,
  };
}
