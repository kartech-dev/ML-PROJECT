import React from 'react';
import { RefreshCw, Zap } from 'lucide-react';
import { useSyncStatus } from '../../hooks/useSyncStatus';

export function SyncStatus() {
  const { syncStatus, health, loading, triggerSync } = useSyncStatus();

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-xs text-slate-600">
        <div className="w-1.5 h-1.5 rounded-full bg-slate-600 animate-pulse" />
        Connecting...
      </div>
    );
  }

  const isConnected = !!health;
  const isHealthy = health?.status === 'healthy';
  const isRunning = syncStatus?.queue.active && syncStatus.queue.active > 0;
  const totalIndexed = syncStatus?.documentCounts.reduce((acc, d) => acc + d.indexed, 0) ?? 0;
  const vectorCount = syncStatus?.vectorCount ?? 0;

  return (
    <div className="flex items-center gap-4">
      {/* Health dot */}
      <div className="flex items-center gap-2">
        <div
          className={`w-2 h-2 rounded-full ${
            isHealthy
              ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.6)]'
              : isConnected
                ? 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.5)]'
                : 'bg-rose-400'
          } ${isRunning ? 'animate-pulse' : ''}`}
        />
        <span
          className={`text-xs font-medium ${
            isHealthy ? 'text-emerald-400' : isConnected ? 'text-amber-400' : 'text-rose-400'
          }`}
        >
          {isConnected ? 'Connected' : 'Disconnected'}
        </span>
      </div>

      {/* Mode badges */}
      {health?.mockMode && (
        <span className="text-xs px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20">
          Mock Mode
        </span>
      )}

      {health?.embeddingProvider && (
        <span className="text-xs px-2 py-0.5 rounded-full bg-brand-500/10 text-brand-300 border border-brand-500/20 hidden sm:flex items-center gap-1">
          <Zap className="w-2.5 h-2.5" />
          {health.embeddingProvider === 'local' ? 'MiniLM' : 'OpenAI'}
        </span>
      )}

      {/* Doc count */}
      {totalIndexed > 0 && (
        <span className="text-xs text-slate-500 hidden md:block">
          {totalIndexed.toLocaleString()} docs · {vectorCount.toLocaleString()} vectors
        </span>
      )}

      {/* Sync button */}
      <button
        onClick={triggerSync}
        disabled={!!isRunning}
        className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-400 hover:text-slate-200 border border-white/5 hover:border-white/10 transition-all duration-200 disabled:opacity-50"
        title="Trigger manual sync"
      >
        <RefreshCw className={`w-3.5 h-3.5 ${isRunning ? 'animate-spin' : ''}`} />
        <span className="hidden sm:block">{isRunning ? 'Syncing…' : 'Sync'}</span>
      </button>
    </div>
  );
}
