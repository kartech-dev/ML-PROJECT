import { useEffect, useRef } from 'react';
import { useSearchStore } from '../store/searchStore';

export function useSearch() {
  const store = useSearchStore();
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Keyboard shortcut: Cmd/Ctrl+K
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        document.getElementById('main-search-input')?.focus();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  const searchWithDebounce = (query: string, delayMs = 300) => {
    store.setQuery(query);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      if (query.trim().length >= 2) {
        store.executeSearch();
      }
    }, delayMs);
  };

  const searchImmediate = () => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    store.executeSearch();
  };

  return {
    ...store,
    searchWithDebounce,
    searchImmediate,
  };
}
