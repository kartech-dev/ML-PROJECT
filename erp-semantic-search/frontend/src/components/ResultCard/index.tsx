import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, ExternalLink, FileText, Users, ShoppingCart, TrendingUp } from 'lucide-react';
import { SearchResult, EntityType } from '../../types';

interface ResultCardProps {
  result: SearchResult;
  index: number;
}

const ENTITY_CONFIG: Record<EntityType, { icon: React.ReactNode; label: string; badgeClass: string; color: string }> = {
  invoice: {
    icon: <FileText className="w-4 h-4" />,
    label: 'Invoice',
    badgeClass: 'badge-invoice',
    color: 'from-amber-500/20 to-amber-600/5',
  },
  customer: {
    icon: <Users className="w-4 h-4" />,
    label: 'Customer',
    badgeClass: 'badge-customer',
    color: 'from-emerald-500/20 to-emerald-600/5',
  },
  order: {
    icon: <ShoppingCart className="w-4 h-4" />,
    label: 'Order',
    badgeClass: 'badge-order',
    color: 'from-cyan-500/20 to-cyan-600/5',
  },
};

function statusBadgeClass(status: string): string {
  const s = status.toLowerCase();
  if (s.includes('overdue')) return 'badge-overdue';
  if (s.includes('paid') && !s.includes('un') && !s.includes('partly')) return 'badge-paid';
  return 'badge-unpaid';
}

function formatCurrency(amount: unknown, currency = 'USD'): string {
  if (typeof amount !== 'number') return '—';
  return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(amount);
}

export function ResultCard({ result, index }: ResultCardProps) {
  const [expanded, setExpanded] = useState(false);
  const config = ENTITY_CONFIG[result.type];
  const meta = result.metadata;

  const scorePercent = Math.round(result.score * 100 * 10) / 10;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.05 }}
      className="glass-card-hover group cursor-pointer"
      onClick={() => setExpanded(!expanded)}
    >
      {/* Gradient top border based on entity type */}
      <div className={`h-0.5 w-full bg-gradient-to-r ${config.color} rounded-t-2xl`} />

      <div className="p-5">
        {/* Header row */}
        <div className="flex items-start gap-3">
          {/* Entity icon */}
          <div className={`flex-shrink-0 p-2.5 rounded-xl bg-gradient-to-br ${config.color} border border-white/5`}>
            {config.icon}
          </div>

          {/* Title & badges */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${config.badgeClass}`}>
                {config.label}
              </span>

              {meta.status != null && (
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusBadgeClass(String(meta.status))}`}>
                  {String(meta.status)}
                </span>
              )}
            </div>

            <h3 className="text-slate-100 font-semibold text-sm leading-tight truncate group-hover:text-brand-300 transition-colors">
              {result.title}
            </h3>

            {meta.customerName != null && result.type !== 'customer' && (
              <p className="text-slate-500 text-xs mt-0.5 truncate">
                {String(meta.customerName)}
              </p>
            )}
          </div>

          {/* Score + actions */}
          <div className="flex-shrink-0 flex flex-col items-end gap-2">
            <div className="flex items-center gap-1.5">
              <TrendingUp className="w-3 h-3 text-brand-400" />
              <span className="text-xs font-mono text-brand-400 tabular-nums">
                {scorePercent > 0 ? `${scorePercent}` : '—'}
              </span>
            </div>

            <div className="flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
              <a
                href={`${(import.meta as any).env?.VITE_ERPNEXT_URL ?? '#'}/app/${result.type === 'invoice' ? 'sales-invoice' : result.type === 'order' ? 'sales-order' : 'customer'}/${result.erpId}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="p-1.5 rounded-lg text-slate-500 hover:text-cyan-400 hover:bg-cyan-500/10 transition-colors"
                title="Open in ERPNext"
              >
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>

        {/* Key metadata pills */}
        <div className="flex items-center gap-3 mt-3 flex-wrap">
          {(meta.grandTotal != null || meta.outstandingAmount != null) && (
            <div className="flex items-center gap-3">
              {meta.grandTotal != null && (
                <div className="text-center">
                  <div className="text-xs text-slate-500 uppercase tracking-wide">Total</div>
                  <div className="text-sm font-semibold text-slate-200">
                    {formatCurrency(meta.grandTotal as number, String(meta.currency ?? 'USD'))}
                  </div>
                </div>
              )}
              {typeof meta.outstandingAmount === 'number' && meta.outstandingAmount > 0 && (
                <div className="text-center">
                  <div className="text-xs text-slate-500 uppercase tracking-wide">Outstanding</div>
                  <div className="text-sm font-semibold text-rose-400">
                    {formatCurrency(meta.outstandingAmount, String(meta.currency ?? 'USD'))}
                  </div>
                </div>
              )}
            </div>
          )}

          {meta.postingDate != null && (
            <div className="text-center">
              <div className="text-xs text-slate-500 uppercase tracking-wide">Date</div>
              <div className="text-sm text-slate-300">{String(meta.postingDate)}</div>
            </div>
          )}

          {meta.dueDate != null && (
            <div className="text-center">
              <div className="text-xs text-slate-500 uppercase tracking-wide">Due</div>
              <div className="text-sm text-slate-300">{String(meta.dueDate)}</div>
            </div>
          )}

          {meta.territory != null && (
            <div className="text-center">
              <div className="text-xs text-slate-500 uppercase tracking-wide">Region</div>
              <div className="text-sm text-slate-300">{String(meta.territory)}</div>
            </div>
          )}
        </div>

        {/* Expand toggle */}
        <div className="flex items-center justify-between mt-3 pt-3 border-t border-white/5">
          <p className="text-xs text-slate-600 line-clamp-1">{result.erpId}</p>
          <button className="text-slate-500 hover:text-slate-300 transition-colors">
            <ChevronDown
              className={`w-4 h-4 transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`}
            />
          </button>
        </div>

        {/* Expanded metadata */}
        <AnimatePresence>
          {expanded && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden"
            >
              <div className="pt-4 grid grid-cols-2 gap-2">
                {Object.entries(meta).map(([key, value]) => (
                  <div key={key} className="flex flex-col">
                    <span className="text-xs text-slate-600 capitalize">{key.replace(/([A-Z])/g, ' $1')}</span>
                    <span className="text-xs text-slate-300 truncate">{String(value ?? '—')}</span>
                  </div>
                ))}
              </div>

              {/* Relevance breakdown */}
              <div className="mt-3 pt-3 border-t border-white/5">
                <p className="text-xs text-slate-600 mb-2">Relevance breakdown</p>
                <div className="flex items-center gap-4">
                  <div className="flex-1">
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-slate-500">Semantic</span>
                      <span className="text-brand-400 font-mono">{(result.semanticScore * 100).toFixed(1)}%</span>
                    </div>
                    <div className="h-1 bg-surface-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-brand-500 to-violet-500 rounded-full"
                        style={{ width: `${Math.min(result.semanticScore * 100, 100)}%` }}
                      />
                    </div>
                  </div>
                  <div className="flex-1">
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-slate-500">Keyword</span>
                      <span className="text-cyan-400 font-mono">{(result.keywordScore * 10).toFixed(1)}</span>
                    </div>
                    <div className="h-1 bg-surface-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-cyan-500 to-teal-500 rounded-full"
                        style={{ width: `${Math.min(result.keywordScore * 20, 100)}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
