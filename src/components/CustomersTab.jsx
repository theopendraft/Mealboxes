import { useState, useMemo } from 'react';
import { Search, Plus, Phone, Package, Edit2, Minus, PauseCircle, PlayCircle, History } from 'lucide-react';
import { formatINR } from '../lib/helpers';

export default function CustomersTab({
  customers,
  balancesByCustomer,
  settings,
  onAddCustomer,
  onEditCustomer,
  onOpenHistory,
  onAdjustDabba,
  onTogglePause,
}) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');

  const totalDabbasOut = useMemo(
    () => customers.reduce((sum, c) => sum + Number(c.dabbas_out || 0), 0),
    [customers]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers.filter((c) => {
      if (filter === 'weekly' && c.billing_type !== 'weekly') return false;
      if (filter === 'per_meal' && c.billing_type !== 'per_meal') return false;
      if (filter === 'dabba' && Number(c.dabbas_out || 0) <= 0) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        (c.phone || '').includes(q) ||
        (c.location || '').toLowerCase().includes(q)
      );
    });
  }, [customers, search, filter]);

  return (
    <div className="space-y-4">
      {/* Steel Dabba Tracker Banner */}
      <div className="bg-amber-50 border border-amber-200/80 rounded-2xl p-3.5 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
            <Package className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-semibold text-amber-800">Steel Dabbas Out</p>
            <p className="text-sm font-extrabold text-amber-950">
              {totalDabbasOut} <span className="font-semibold text-amber-700">of {settings?.total_dabbas || 15} boxes</span>
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onAddCustomer}
          className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-bold text-white bg-orange-600 hover:bg-orange-700 shadow-sm active:scale-95 transition"
        >
          <Plus className="w-4 h-4" />
          Add Customer
        </button>
      </div>

      {/* Search + Filter Pills */}
      <div className="space-y-2.5">
        <div className="relative">
          <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by name, phone, or workplace..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-white rounded-xl border border-stone-200 pl-10 pr-4 py-2.5 text-sm focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-100"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {[
            { id: 'all', label: `All (${customers.length})` },
            { id: 'weekly', label: 'Weekly' },
            { id: 'per_meal', label: 'Per-Meal' },
            { id: 'dabba', label: 'Dabba Out' },
          ].map((pill) => (
            <button
              key={pill.id}
              type="button"
              onClick={() => setFilter(pill.id)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition ${
                filter === pill.id
                  ? 'bg-stone-900 text-white'
                  : 'bg-white border border-stone-200 text-stone-600 hover:bg-stone-50'
              }`}
            >
              {pill.label}
            </button>
          ))}
        </div>
      </div>

      {/* Customer Cards */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl p-8 border border-dashed border-stone-300 text-center">
          <p className="text-sm font-semibold text-stone-700">No customers found</p>
          <p className="text-xs text-stone-500 mt-1">Tap "Add Customer" to add your regulars or buyers.</p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((c) => {
            const bal = balancesByCustomer[c.id]?.due || 0;
            const isPaused = c.status === 'paused';

            return (
              <div
                key={c.id}
                className={`bg-white rounded-2xl p-4 border shadow-sm space-y-3 ${
                  isPaused ? 'border-stone-200 opacity-75' : 'border-stone-200/90'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-base font-bold text-stone-900 truncate">{c.name}</h3>
                      <span
                        className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                          c.billing_type === 'weekly'
                            ? 'bg-orange-100 text-orange-700'
                            : 'bg-sky-100 text-sky-700'
                        }`}
                      >
                        {c.billing_type === 'weekly' ? 'Weekly' : 'Per-Meal'}
                      </span>
                      {isPaused && (
                        <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-stone-200 text-stone-600">
                          Paused
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-stone-500 mt-0.5">
                      {[
                        c.location,
                        c.takes_lunch && c.takes_dinner
                          ? 'Lunch + Dinner'
                          : c.takes_lunch
                          ? 'Lunch'
                          : c.takes_dinner
                          ? 'Dinner'
                          : 'On-Demand',
                        `${formatINR(c.meal_rate)}/tiffin`,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  </div>

                  <div className="text-right shrink-0">
                    <p
                      className={`text-sm font-extrabold ${
                        bal > 0 ? 'text-orange-600' : 'text-emerald-600'
                      }`}
                    >
                      {bal > 0 ? `${formatINR(bal)} due` : 'Settled'}
                    </p>
                    {c.phone && (
                      <a
                        href={`tel:${c.phone}`}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-stone-500 hover:text-orange-600 mt-0.5"
                      >
                        <Phone className="w-3 h-3" />
                        {c.phone}
                      </a>
                    )}
                  </div>
                </div>

                {/* Bottom Controls: Dabba Counter + Pause + Edit */}
                <div className="flex items-center justify-between pt-2 border-t border-stone-100 gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-semibold text-stone-500 mr-1">Dabbas:</span>
                    <button
                      type="button"
                      onClick={() => onAdjustDabba(c, -1)}
                      disabled={Number(c.dabbas_out || 0) <= 0}
                      className="w-7 h-7 rounded-lg bg-stone-100 text-stone-700 flex items-center justify-center hover:bg-stone-200 disabled:opacity-35"
                      aria-label="Dabba returned"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-6 text-center text-xs font-extrabold text-stone-900">
                      {c.dabbas_out || 0}
                    </span>
                    <button
                      type="button"
                      onClick={() => onAdjustDabba(c, 1)}
                      className="w-7 h-7 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center hover:bg-amber-200"
                      aria-label="Dabba given"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onOpenHistory(c)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-orange-50 text-orange-700 hover:bg-orange-100"
                    >
                      <History className="w-3.5 h-3.5" />
                      History
                    </button>
                    <button
                      type="button"
                      onClick={() => onTogglePause(c)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-stone-100 text-stone-700 hover:bg-stone-200"
                    >
                      {isPaused ? <PlayCircle className="w-3.5 h-3.5" /> : <PauseCircle className="w-3.5 h-3.5" />}
                      {isPaused ? 'Resume' : 'Pause'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onEditCustomer(c)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-stone-100 text-stone-700 hover:bg-stone-200"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                      Edit
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
