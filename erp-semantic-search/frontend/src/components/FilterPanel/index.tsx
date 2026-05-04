import React from 'react';
import { FileText, Users, ShoppingCart, ArrowUpDown, Calendar, DollarSign } from 'lucide-react';
import { useSearchStore } from '../../store/searchStore';
import { EntityType, SortOption } from '../../types';

const TYPE_FILTERS: Array<{ value: EntityType | undefined; label: string; icon: React.ReactNode }> = [
  { value: undefined, label: 'All', icon: null },
  { value: 'invoice', label: 'Invoices', icon: <FileText className="w-3.5 h-3.5" /> },
  { value: 'customer', label: 'Customers', icon: <Users className="w-3.5 h-3.5" /> },
  { value: 'order', label: 'Orders', icon: <ShoppingCart className="w-3.5 h-3.5" /> },
];

const SORT_OPTIONS: Array<{ value: SortOption; label: string; icon: React.ReactNode }> = [
  { value: 'relevance', label: 'Relevance', icon: <ArrowUpDown className="w-3.5 h-3.5" /> },
  { value: 'date', label: 'Date', icon: <Calendar className="w-3.5 h-3.5" /> },
  { value: 'amount', label: 'Amount', icon: <DollarSign className="w-3.5 h-3.5" /> },
];

export function FilterPanel() {
  const { filters, setFilter, executeSearch } = useSearchStore();

  const handleTypeChange = (type: EntityType | undefined) => {
    setFilter('type', type);
    executeSearch();
  };

  const handleSortChange = (sort: SortOption) => {
    setFilter('sort', sort);
    executeSearch();
  };

  return (
    <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
      {/* Type filter */}
      <div className="flex items-center gap-1.5">
        <span className="text-xs text-slate-500 font-medium mr-1 whitespace-nowrap">Filter by:</span>
        {TYPE_FILTERS.map(({ value, label, icon }) => (
          <button
            key={String(value ?? 'all')}
            onClick={() => handleTypeChange(value)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200
              ${filters.type === value
                ? 'bg-brand-600 text-white shadow-lg shadow-brand-900/30'
                : 'bg-white/5 text-slate-400 hover:text-slate-200 hover:bg-white/10 border border-white/5'
              }`}
          >
            {icon}
            {label}
          </button>
        ))}
      </div>

      {/* Sort */}
      <div className="flex items-center gap-1.5 ml-auto">
        <span className="text-xs text-slate-500 font-medium mr-1 whitespace-nowrap">Sort:</span>
        {SORT_OPTIONS.map(({ value, label, icon }) => (
          <button
            key={value}
            onClick={() => handleSortChange(value)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200
              ${filters.sort === value
                ? 'bg-surface-800 text-slate-200 border border-brand-500/40'
                : 'bg-white/5 text-slate-500 hover:text-slate-300 hover:bg-white/10 border border-white/5'
              }`}
          >
            {icon}
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}
