import { useState, useMemo } from 'react';
import { Search, Plus, Clock, ChevronRight } from 'lucide-react';
import { formatINR, formatTime12h } from '../lib/helpers';

export default function CustomersTab({
  customers,
  ledgers,
  onAddCustomer,
  onSelectCustomer,
}) {
  const [search, setSearch] = useState('');
  const [segment, setSegment] = useState('weekly'); // 'weekly' | 'per_meal'

  const regularCount = useMemo(
    () => customers.filter((c) => c.billing_type === 'weekly').length,
    [customers]
  );
  const occasionalCount = useMemo(
    () => customers.filter((c) => c.billing_type === 'per_meal').length,
    [customers]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers
      .filter((c) => {
        if (c.billing_type !== segment) return false;
        if (!q) return true;
        return (
          c.name.toLowerCase().includes(q) ||
          (c.phone || '').includes(q) ||
          (c.location || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [customers, search, segment]);

  return (
    <div className="space-y-4">
      {/* Segmented Switch: Regulars vs Occasional / History */}
      <div className="flex items-center gap-2">
        <div className="flex-1 grid grid-cols-2 gap-1 p-1 bg-stone-200/70 rounded-xl">
          <button
            type="button"
            onClick={() => setSegment('weekly')}
            className={`py-2 rounded-lg text-xs font-bold transition ${
              segment === 'weekly' ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-600'
            }`}
          >
            Regulars ({regularCount})
          </button>
          <button
            type="button"
            onClick={() => setSegment('per_meal')}
            className={`py-2 rounded-lg text-xs font-bold transition ${
              segment === 'per_meal' ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-600'
            }`}
          >
            Occasional ({occasionalCount})
          </button>
        </div>

        <button
          type="button"
          onClick={onAddCustomer}
          className="inline-flex items-center gap-1 px-3.5 py-2.5 rounded-xl text-xs font-bold text-white bg-orange-600 hover:bg-orange-700 shadow-sm active:scale-95 transition shrink-0"
        >
          <Plus className="w-4 h-4" />
          New
        </button>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          placeholder={`Search ${segment === 'weekly' ? 'regular' : 'occasional'} customers...`}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full bg-white rounded-xl border border-stone-200 pl-10 pr-4 py-2.5 text-sm focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-100"
        />
      </div>

      {/* Customer Cards — tap any card to open full Customer Page */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl p-8 border border-dashed border-stone-300 text-center space-y-1.5">
          <p className="text-sm font-semibold text-stone-700">
            No {segment === 'weekly' ? 'regular' : 'occasional'} customers yet
          </p>
          <p className="text-xs text-stone-500">
            {segment === 'weekly'
              ? 'Tap "+ New" to create a regular customer profile with default tiffins & previous due.'
              : 'New one-time buyers added via Quick Order automatically appear here.'}
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((c) => {
            const ledger = ledgers[c.id];
            const due = ledger?.due || 0;
            const defaultTiffins = Math.max(1, Number(c.default_tiffins || 1));
            const isPaused = c.status === 'paused';

            return (
              <button
                key={c.id}
                type="button"
                onClick={() => onSelectCustomer(c)}
                className={`w-full text-left bg-white rounded-2xl p-4 border shadow-sm hover:border-orange-300 active:scale-[0.99] transition flex items-center justify-between gap-3 ${
                  isPaused ? 'border-stone-200 opacity-70' : 'border-stone-200/90'
                }`}
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-base font-extrabold text-stone-900 truncate">{c.name}</h3>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-orange-50 text-orange-700 border border-orange-200/70">
                      {defaultTiffins} {defaultTiffins > 1 ? 'tiffins' : 'tiffin'}
                    </span>
                    {isPaused && (
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-stone-200 text-stone-600">
                        Paused
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2 text-xs text-stone-500 flex-wrap">
                    {c.location && <span>{c.location}</span>}
                    {c.preferred_time && (
                      <span className="inline-flex items-center gap-1 text-stone-600 font-semibold">
                        <Clock className="w-3 h-3 text-orange-500" />
                        {formatTime12h(c.preferred_time)}
                      </span>
                    )}
                    <span>
                      {c.takes_lunch && c.takes_dinner
                        ? 'Lunch + Dinner'
                        : c.takes_lunch
                        ? 'Lunch'
                        : c.takes_dinner
                        ? 'Dinner'
                        : 'On-Demand'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <div className="text-right">
                    <p
                      className={`text-sm font-extrabold ${
                        due > 0 ? 'text-rose-600' : 'text-emerald-600'
                      }`}
                    >
                      {due > 0 ? `${formatINR(due)}` : 'Settled'}
                    </p>
                    <p className="text-[10px] font-semibold text-stone-400">
                      {due > 0 ? 'overall due' : `${formatINR(c.meal_rate)}/box`}
                    </p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-stone-300" />
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
