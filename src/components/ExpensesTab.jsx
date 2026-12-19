import { useState, useMemo } from 'react';
import { Plus, Trash2, TrendingUp, Wallet, AlertCircle } from 'lucide-react';
import {
  formatINR,
  formatShortDate,
  getStartOfWeekISO,
  getStartOfMonthISO,
} from '../lib/helpers';

export const EXPENSE_CATEGORIES = [
  { id: 'vegetables', label: 'Vegetables', emoji: '🥬', badge: 'bg-emerald-100 text-emerald-800' },
  { id: 'groceries', label: 'Groceries', emoji: '🌾', badge: 'bg-amber-100 text-amber-800' },
  { id: 'gas', label: 'Gas / LPG', emoji: '🔥', badge: 'bg-orange-100 text-orange-800' },
  { id: 'delivery', label: 'Delivery', emoji: '🛵', badge: 'bg-sky-100 text-sky-800' },
  { id: 'dabbas', label: 'Dabbas / Pack', emoji: '🍱', badge: 'bg-violet-100 text-violet-800' },
  { id: 'other', label: 'Other', emoji: '🧾', badge: 'bg-stone-200 text-stone-700' },
];

const CAT_MAP = Object.fromEntries(EXPENSE_CATEGORIES.map((c) => [c.id, c]));

export default function ExpensesTab({
  orders,
  expenses,
  expensesReady = true,
  onAddExpense,
  onDeleteExpense,
}) {
  const [period, setPeriod] = useState('week'); // 'week' | 'month' | 'all'

  const periodStart = useMemo(() => {
    if (period === 'week') return getStartOfWeekISO();
    if (period === 'month') return getStartOfMonthISO();
    return '0000-00-00';
  }, [period]);

  const metrics = useMemo(() => {
    const filteredOrders = orders.filter(
      (o) => o.status === 'delivered' && o.order_date >= periodStart
    );
    const filteredExpenses = expenses.filter((e) => e.expense_date >= periodStart);

    const revenue = filteredOrders.reduce((s, o) => s + Number(o.total_amount || 0), 0);
    const tiffinCount = filteredOrders.reduce((s, o) => s + Number(o.quantity || 1), 0);
    const totalExpense = filteredExpenses.reduce((s, e) => s + Number(e.amount || 0), 0);
    const netProfit = revenue - totalExpense;
    const costPerTiffin = tiffinCount > 0 ? Math.round(totalExpense / tiffinCount) : 0;
    const marginPct = revenue > 0 ? Math.round((netProfit / revenue) * 100) : 0;

    const byCategory = {};
    filteredExpenses.forEach((e) => {
      byCategory[e.category] = (byCategory[e.category] || 0) + Number(e.amount || 0);
    });

    return {
      filteredExpenses,
      revenue,
      tiffinCount,
      totalExpense,
      netProfit,
      costPerTiffin,
      marginPct,
      byCategory,
    };
  }, [orders, expenses, periodStart]);

  return (
    <div className="space-y-4">
      {!expensesReady && (
        <div className="bg-amber-50 border border-amber-200 text-amber-900 rounded-2xl p-3.5 text-xs flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <span>
            Run <code className="font-mono font-bold">supabase/expenses_migration.sql</code> in your
            Supabase SQL Editor once to enable saving daily expenses.
          </span>
        </div>
      )}

      {/* Period Toggle */}
      <div className="grid grid-cols-3 gap-1.5 p-1 bg-stone-200/70 rounded-xl">
        {[
          { id: 'week', label: 'This Week' },
          { id: 'month', label: 'This Month' },
          { id: 'all', label: 'All Time' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setPeriod(tab.id)}
            className={`py-2 rounded-lg text-xs font-bold transition ${
              period === tab.id ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-600'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Real Net Profit Hero Card */}
      <div
        className={`rounded-2xl p-4 shadow-sm border ${
          metrics.netProfit >= 0
            ? 'bg-emerald-600 text-white border-emerald-700'
            : 'bg-red-600 text-white border-red-700'
        }`}
      >
        <div className="flex items-start justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-white/80">
              Real Net Profit
            </p>
            <p className="text-3xl font-extrabold mt-1">
              {metrics.netProfit < 0 ? '-' : ''}
              {formatINR(Math.abs(metrics.netProfit))}
            </p>
          </div>
          <div className="bg-white/15 px-2.5 py-1 rounded-full text-xs font-bold flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5" />
            {metrics.marginPct}% margin
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 mt-4 pt-3 border-t border-white/20 text-xs">
          <div>
            <p className="text-white/75 text-[10px] uppercase font-semibold">Billed</p>
            <p className="font-bold mt-0.5">{formatINR(metrics.revenue)}</p>
          </div>
          <div>
            <p className="text-white/75 text-[10px] uppercase font-semibold">Expenses</p>
            <p className="font-bold mt-0.5">{formatINR(metrics.totalExpense)}</p>
          </div>
          <div>
            <p className="text-white/75 text-[10px] uppercase font-semibold">Cost / Tiffin</p>
            <p className="font-bold mt-0.5">
              {metrics.tiffinCount > 0 ? `${formatINR(metrics.costPerTiffin)}` : '—'}
            </p>
          </div>
        </div>
      </div>

      {/* Category Breakdown Chips */}
      {Object.keys(metrics.byCategory).length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {Object.entries(metrics.byCategory)
            .sort((a, b) => b[1] - a[1])
            .map(([catId, amt]) => {
              const cat = CAT_MAP[catId] || CAT_MAP.other;
              return (
                <span
                  key={catId}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold ${cat.badge}`}
                >
                  <span>{cat.emoji}</span>
                  <span>{cat.label}:</span>
                  <span>{formatINR(amt)}</span>
                </span>
              );
            })}
        </div>
      )}

      {/* Header + Add Expense */}
      <div className="flex items-center justify-between pt-1">
        <h2 className="text-sm font-bold text-stone-700">
          Expense Log ({metrics.filteredExpenses.length})
        </h2>
        <button
          type="button"
          onClick={onAddExpense}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-white bg-orange-600 hover:bg-orange-700 shadow-sm active:scale-95 transition"
        >
          <Plus className="w-4 h-4" />
          Add Expense
        </button>
      </div>

      {/* Expense List */}
      {metrics.filteredExpenses.length === 0 ? (
        <div className="bg-white rounded-2xl p-8 border border-dashed border-stone-300 text-center space-y-1.5">
          <Wallet className="w-7 h-7 text-stone-400 mx-auto" />
          <p className="text-sm font-semibold text-stone-700">No expenses logged for this period</p>
          <p className="text-xs text-stone-500">
            Log daily veggies, atta/daal, gas, or petrol to see your real profit per tiffin.
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {metrics.filteredExpenses.map((exp) => {
            const cat = CAT_MAP[exp.category] || CAT_MAP.other;
            return (
              <div
                key={exp.id}
                className="bg-white rounded-2xl px-4 py-3 border border-stone-200/80 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-stone-100 flex items-center justify-center text-base shrink-0">
                    {cat.emoji}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-stone-900 truncate">
                      {exp.note || cat.label}
                    </p>
                    <p className="text-xs text-stone-500">
                      {formatShortDate(exp.expense_date)} · {cat.label}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-sm font-extrabold text-stone-900">
                    -{formatINR(exp.amount)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onDeleteExpense(exp)}
                    className="p-1.5 rounded-lg text-stone-400 hover:text-red-600 hover:bg-red-50"
                    aria-label="Delete expense"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
