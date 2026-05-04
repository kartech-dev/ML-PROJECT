import React, { useRef, KeyboardEvent } from 'react';
import { Search, Mic, X, Loader2, Sparkles } from 'lucide-react';
import { useSearch } from '../../hooks/useSearch';

export function SearchBar() {
  const { query, isLoading, searchWithDebounce, searchImmediate, clearResults } = useSearch();
  const inputRef = useRef<HTMLInputElement>(null);

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') searchImmediate();
    if (e.key === 'Escape') {
      clearResults();
      inputRef.current?.blur();
    }
  };

  const handleVoice = () => {
    if (!('webkitSpeechRecognition' in window)) return;
    const recognition = new (window as any).webkitSpeechRecognition();
    recognition.lang = 'en-US';
    recognition.onresult = (e: any) => {
      const transcript = e.results[0][0].transcript;
      searchWithDebounce(transcript, 0);
    };
    recognition.start();
  };

  const SUGGESTIONS = [
    'Overdue invoices from Acme Corp',
    'Customers in Europe',
    'Pending orders over $50,000',
    'Partly paid invoices this quarter',
  ];

  return (
    <div className="relative w-full max-w-3xl mx-auto">
      {/* Glow ring */}
      <div className="absolute -inset-0.5 bg-gradient-to-r from-brand-600 via-violet-600 to-cyan-600 rounded-2xl opacity-30 blur group-focus-within:opacity-60 transition-opacity duration-500 animate-pulse-glow" />

      {/* Input wrapper */}
      <div className="relative flex items-center gap-3 bg-surface-900/90 border border-white/10 rounded-2xl px-5 py-3.5 focus-within:border-brand-500/50 transition-all duration-300 backdrop-blur-md">
        {isLoading ? (
          <Loader2 className="w-5 h-5 text-brand-400 flex-shrink-0 animate-spin" />
        ) : (
          <Search className="w-5 h-5 text-slate-500 flex-shrink-0" />
        )}

        <input
          id="main-search-input"
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => searchWithDebounce(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Search in plain English… e.g. 'overdue invoices from Acme'"
          className="flex-1 bg-transparent text-slate-100 placeholder-slate-500 outline-none text-base"
          autoComplete="off"
          spellCheck={false}
        />

        <div className="flex items-center gap-2">
          {query && (
            <button
              onClick={() => clearResults()}
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-300 hover:bg-white/5 transition-colors"
              aria-label="Clear search"
            >
              <X className="w-4 h-4" />
            </button>
          )}

          <button
            onClick={handleVoice}
            className="p-1.5 rounded-lg text-slate-500 hover:text-brand-400 hover:bg-brand-500/10 transition-colors"
            title="Voice search"
            aria-label="Voice search"
          >
            <Mic className="w-4 h-4" />
          </button>

          <button
            onClick={searchImmediate}
            disabled={!query.trim() || isLoading}
            className="btn-primary flex items-center gap-1.5 text-sm py-2 px-4"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Search
          </button>
        </div>
      </div>

      {/* Suggestions (when empty) */}
      {!query && (
        <div className="mt-3 flex flex-wrap gap-2 justify-center">
          {SUGGESTIONS.map((s) => (
            <button
              key={s}
              onClick={() => searchWithDebounce(s, 0)}
              className="text-xs px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-slate-400 hover:text-slate-200 hover:bg-white/10 hover:border-brand-500/30 transition-all duration-200"
            >
              {s}
            </button>
          ))}
        </div>
      )}

      {/* Keyboard hint */}
      <div className="absolute -bottom-7 right-0 text-xs text-slate-600">
        Press <kbd className="px-1.5 py-0.5 bg-surface-800 rounded border border-surface-700 font-mono text-slate-500">⌘K</kbd> to focus
      </div>
    </div>
  );
}
