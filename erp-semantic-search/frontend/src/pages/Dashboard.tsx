import React from 'react';
import { motion } from 'framer-motion';
import { Brain, FileText, Users, ShoppingCart, TrendingUp, Zap } from 'lucide-react';
import { SearchBar } from '../components/SearchBar';
import { SyncStatus } from '../components/SyncStatus';
import { useSearchStore } from '../store/searchStore';
import { ResultCard } from '../components/ResultCard';
import { FilterPanel } from '../components/FilterPanel';
import { useSearch } from '../hooks/useSearch';
import { useSyncStatus } from '../hooks/useSyncStatus';
import { SearchResult, EntityType } from '../types';

// ─── Skeleton cards ────────────────────────────────────────────────
function SkeletonCard() {
  return (
    <div className="glass-card p-5 space-y-3">
      <div className="flex items-start gap-3">
        <div className="skeleton w-10 h-10 rounded-xl" />
        <div className="flex-1 space-y-2">
          <div className="skeleton h-3 w-20 rounded" />
          <div className="skeleton h-4 w-3/4 rounded" />
        </div>
      </div>
      <div className="flex gap-4">
        <div className="skeleton h-8 w-24 rounded-lg" />
        <div className="skeleton h-8 w-20 rounded-lg" />
      </div>
    </div>
  );
}

// ─── Stat card ────────────────────────────────────────────────────
interface StatCardProps {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  sub?: string;
  color: string;
}

function StatCard({ icon, label, value, sub, color }: StatCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="stat-card"
    >
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center bg-gradient-to-br ${color}`}>
        {icon}
      </div>
      <div>
        <p className="text-2xl font-bold text-slate-100 tabular-nums">{value}</p>
        <p className="text-xs text-slate-500 font-medium uppercase tracking-wide">{label}</p>
        {sub && <p className="text-xs text-slate-600 mt-0.5">{sub}</p>}
      </div>
    </motion.div>
  );
}

// ─── Group results by entity type ─────────────────────────────────
function groupResults(results: SearchResult[]): Record<string, SearchResult[]> {
  return results.reduce<Record<string, SearchResult[]>>((acc, r) => {
    if (!acc[r.type]) acc[r.type] = [];
    acc[r.type].push(r);
    return acc;
  }, {});
}

const TYPE_HEADERS: Record<EntityType, { label: string; icon: React.ReactNode; color: string }> = {
  invoice:  { label: 'Invoices',  icon: <FileText className="w-4 h-4" />,     color: 'text-amber-400' },
  customer: { label: 'Customers', icon: <Users className="w-4 h-4" />,         color: 'text-emerald-400' },
  order:    { label: 'Orders',    icon: <ShoppingCart className="w-4 h-4" />,  color: 'text-cyan-400' },
};

export function Dashboard() {
  const { query, response, isLoading, error } = useSearch();
  const { syncStatus } = useSyncStatus();

  const hasResults = response && response.results.length > 0;
  const showResults = query.trim().length > 0;
  const grouped = hasResults ? groupResults(response.results) : {};

  const docCounts = syncStatus?.documentCounts ?? [];
  const invoiceCount = docCounts.find(d => d._id === 'invoice')?.count ?? 0;
  const customerCount = docCounts.find(d => d._id === 'customer')?.count ?? 0;
  const orderCount = docCounts.find(d => d._id === 'order')?.count ?? 0;
  const vectorCount = syncStatus?.vectorCount ?? 0;
  const backendUnavailable = error === 'Cannot connect to backend on port 4000' || error === 'Backend request timed out';

  return (
    <div className="min-h-screen flex flex-col">
      {/* ── Navbar ───────────────────────────────────────────────── */}
      <header className="sticky top-0 z-50 border-b border-white/5 bg-surface-950/80 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-brand-500 to-violet-600 flex items-center justify-center">
              <Brain className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-slate-100 hidden sm:block">ERP<span className="gradient-text">Search</span></span>
          </div>

          <div className="flex-1 max-w-xl">
            {/* compact search in header when results exist */}
          </div>

          <SyncStatus />
        </div>
      </header>

      {/* ── Hero ─────────────────────────────────────────────────── */}
      {!showResults && (
        <section className="flex-1 flex flex-col items-center justify-center px-4 py-20 text-center">
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            {/* Animated icon */}
            <div className="relative mx-auto w-20 h-20 mb-8">
              <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-brand-500 to-violet-600 animate-pulse-glow" />
              <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-brand-500 to-violet-600 flex items-center justify-center">
                <Brain className="w-9 h-9 text-white" />
              </div>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight mb-4">
              Search ERP with{' '}
              <span className="gradient-text">plain English</span>
            </h1>
            <p className="text-slate-400 text-lg max-w-xl mx-auto mb-12">
              Semantic AI search across your Invoices, Customers, and Sales Orders — no filters, no dropdown hell.
            </p>
          </motion.div>

          {/* Search bar */}
          <motion.div
            className="w-full max-w-3xl mb-14"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <SearchBar />
          </motion.div>

          {/* Stats row */}
          <motion.div
            className="grid grid-cols-2 sm:grid-cols-4 gap-4 w-full max-w-3xl"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
          >
            <StatCard icon={<FileText className="w-4 h-4 text-amber-300" />} label="Invoices" value={invoiceCount || '—'} color="from-amber-500/20 to-amber-600/5" />
            <StatCard icon={<Users className="w-4 h-4 text-emerald-300" />} label="Customers" value={customerCount || '—'} color="from-emerald-500/20 to-emerald-600/5" />
            <StatCard icon={<ShoppingCart className="w-4 h-4 text-cyan-300" />} label="Orders" value={orderCount || '—'} color="from-cyan-500/20 to-cyan-600/5" />
            <StatCard icon={<Zap className="w-4 h-4 text-brand-300" />} label="Vectors" value={vectorCount || '—'} color="from-brand-500/20 to-brand-600/5" />
          </motion.div>
        </section>
      )}

      {/* ── Results view ─────────────────────────────────────────── */}
      {showResults && (
        <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 py-8">
          {/* Sticky search + filters */}
          <div className="sticky top-16 z-40 pb-4 bg-surface-950/80 backdrop-blur-md">
            <div className="pt-4">
              <SearchBar />
            </div>
          </div>

          {/* Filters & meta */}
          <div className="mt-8 mb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              {response && (
                <p className="text-sm text-slate-400">
                  <span className="text-slate-200 font-semibold">{response.total}</span> results in{' '}
                  <span className="text-brand-400 font-mono">{response.durationMs}ms</span>
                  {response.cached && (
                    <span className="ml-2 text-xs px-1.5 py-0.5 bg-brand-500/10 text-brand-400 rounded border border-brand-500/20">
                      cached
                    </span>
                  )}
                </p>
              )}
            </div>
            <FilterPanel />
          </div>

          {/* Error state */}
          {error && (
            <div className="glass-card p-6 border-rose-500/20 text-center">
              <p className="text-rose-400 font-medium">{error}</p>
              <p className="text-slate-500 text-sm mt-1">
                {backendUnavailable
                  ? 'Start the backend on port 4000 with npm run dev from the project root.'
                  : 'The backend responded with an error. Check the backend terminal output for details.'}
              </p>
            </div>
          )}

          {/* Loading skeletons */}
          {isLoading && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)}
            </div>
          )}

          {/* No results */}
          {!isLoading && !error && response && response.results.length === 0 && (
            <div className="text-center py-20">
              <div className="text-5xl mb-4">🔍</div>
              <p className="text-slate-400 text-lg font-medium">No results found</p>
              <p className="text-slate-600 text-sm mt-2">Try different keywords or trigger a sync to index more data</p>
            </div>
          )}

          {/* Grouped results */}
          {!isLoading && hasResults && (
            <div className="space-y-8">
              {(Object.entries(grouped) as [EntityType, SearchResult[]][]).map(([type, items]) => {
                const header = TYPE_HEADERS[type];
                return (
                  <section key={type}>
                    <div className={`flex items-center gap-2 mb-4 ${header.color}`}>
                      {header.icon}
                      <h2 className="text-sm font-semibold uppercase tracking-widest">{header.label}</h2>
                      <span className="text-xs bg-white/5 px-2 py-0.5 rounded-full text-slate-500 border border-white/5">
                        {items.length}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {items.map((result, i) => (
                        <ResultCard key={result.erpId} result={result} index={i} />
                      ))}
                    </div>
                  </section>
                );
              })}

              {/* Pagination */}
              {response && response.total > response.pageSize && (
                <div className="flex items-center justify-center gap-2 pt-4">
                  <button
                    disabled={response.page <= 1}
                    onClick={() => useSearchStore.getState().setFilter('page', response.page - 1)}
                    className="btn-ghost disabled:opacity-30 text-sm"
                  >
                    ← Previous
                  </button>
                  <span className="text-slate-500 text-sm">
                    Page {response.page} of {Math.ceil(response.total / response.pageSize)}
                  </span>
                  <button
                    disabled={response.page >= Math.ceil(response.total / response.pageSize)}
                    onClick={() => useSearchStore.getState().setFilter('page', response.page + 1)}
                    className="btn-ghost disabled:opacity-30 text-sm"
                  >
                    Next →
                  </button>
                </div>
              )}
            </div>
          )}
        </main>
      )}
    </div>
  );
}
