import { create } from 'zustand';
import { SearchResponse, SearchFilters, EntityType, SortOption } from '../types';
import { apiClient } from '../api/client';

interface SearchState {
  query: string;
  filters: SearchFilters;
  response: SearchResponse | null;
  isLoading: boolean;
  error: string | null;
  history: string[];

  setQuery: (q: string) => void;
  setFilter: <K extends keyof SearchFilters>(key: K, value: SearchFilters[K]) => void;
  executeSearch: () => Promise<void>;
  clearResults: () => void;
}

export const useSearchStore = create<SearchState>((set, get) => ({
  query: '',
  filters: {
    type: undefined,
    sort: 'relevance',
    page: 1,
    pageSize: 10,
  },
  response: null,
  isLoading: false,
  error: null,
  history: [],

  setQuery: (q) => set({ query: q }),

  setFilter: (key, value) =>
    set((state) => ({
      filters: { ...state.filters, [key]: value, page: key === 'page' ? (value as number) : 1 },
    })),

  executeSearch: async () => {
    const { query, filters } = get();
    if (!query.trim()) return;

    set({ isLoading: true, error: null });

    try {
      const params = new URLSearchParams({
        q: query.trim(),
        sort: filters.sort,
        page: String(filters.page),
        pageSize: String(filters.pageSize),
        ...(filters.type ? { type: filters.type } : {}),
      });

      const { data } = await apiClient.get<SearchResponse>(`/search?${params}`);

      set((state) => ({
        response: data,
        isLoading: false,
        history: state.history.includes(query)
          ? state.history
          : [query, ...state.history].slice(0, 10),
      }));
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : 'Search failed',
        isLoading: false,
      });
    }
  },

  clearResults: () => set({ response: null, query: '', error: null }),
}));
