import { useMemo } from 'react';
import {
  Sun,
  Moon,
  Plus,
  ChevronRight,
  IndianRupee,
  TrendingUp,
  Calendar,
  Flame,
} from 'lucide-react';
import {
  formatINR,
  formatShortDate,
  getTodayISO,
  getStartOfWeekISO,
  isSaturdayToday,
} from '../lib/helpers';

export default function DashboardTab({
  customers,
  orders,
  expenses,
  ledgers,
  settings,
  onJumpToOrders,
  onJumpToBills,
  onOpenQuickOrder,
}) {
  const today = getTodayISO();
  const weekStart = getStartOfWeekISO();
  const chapatisPerBox = Number(settings?.default_chapatis || 5);
  const saturday = isSaturdayToday();

  const todayStats = useMemo(() => {
    const activeRegulars = customers.filter((c) => c.status === 'active');
    const todayOrdersMap = new Map();
    orders.forEach((o) => {
      if (o.order_date === today) {
        todayOrdersMap.set(`${o.customer_id}_${o.meal_slot}`, o);
      }
    });

    const calcSlot = (slot) => {
      let planned = 0;
      let delivered = 0;
      let revenue = 0;
      const seen = new Set();

      activeRegulars.forEach((c) => {
        const takes = slot === 'lunch' ? c.takes_lunch : c.takes_dinner;
        const ord = todayOrdersMap.get(`${c.id}_${slot}`);
        if (!takes && !ord) return;
        seen.add(c.id);
        if (ord?.status === 'skipped') return;
        const qty = ord ? Number(ord.quantity || 1) : Number(c.default_tiffins || 1);
        planned += qty;
        if (ord?.status === 'delivered') {
          delivered += qty;
          revenue += Number(ord.total_amount || 0);
        }
      });

      // Include occasional / quick orders for today
      orders.forEach((o) => {
        if (o.order_date !== today || o.meal_slot !== slot) return;
        if (seen.has(o.customer_id) || o.status === 'skipped') return;
        const qty = Number(o.quantity || 1);
        planned += qty;
        if (o.status === 'delivered') {
          delivered += qty;
          revenue += Number(o.total_amount || 0);
        }
      });

      return { planned, delivered, revenue };
    };

    const lunch = calcSlot('lunch');
    const dinner = calcSlot('dinner');
    const totalPlanned = lunch.planned + dinner.planned;
    const totalDelivered = lunch.delivered + dinner.delivered;
    const totalRevenue = lunch.revenue + dinner.revenue;

    return {
      lunch,
      dinner,
      totalPlanned,
      totalDelivered,
      totalChapatis: totalPlanned * chapatisPerBox,
      totalRevenue,
    };
  }, [customers, orders, today, chapatisPerBox]);

  const financeStats = useMemo(() => {
    let totalPending = 0;
    let pendingCustomers = 0;
    Object.values(ledgers).forEach((l) => {
      if (l.due > 0) {
        totalPending += l.due;
        pendingCustomers += 1;
      }
    });

    const weekRevenue = orders
      .filter((o) => o.status === 'delivered' && o.order_date >= weekStart)
      .reduce((s, o) => s + Number(o.total_amount || 0), 0);
    const weekExpense = expenses
      .filter((e) => e.expense_date >= weekStart)
      .reduce((s, e) => s + Number(e.amount || 0), 0);

    return {
      totalPending,
      pendingCustomers,
      weekProfit: weekRevenue - weekExpense,
      weekRevenue,
    };
  }, [ledgers, orders, expenses, weekStart]);

  // Date-wise revenue & daily meal records (last 14 active dates)
  const dateWiseRecords = useMemo(() => {
    const byDate = new Map();
    orders.forEach((o) => {
      if (o.status !== 'delivered') return;
      if (!byDate.has(o.order_date)) {
        byDate.set(o.order_date, {
          date: o.order_date,
          lunchCount: 0,
          dinnerCount: 0,
          totalTiffins: 0,
          revenue: 0,
        });
      }
      const row = byDate.get(o.order_date);
      const qty = Number(o.quantity || 1);
      if (o.meal_slot === 'lunch') row.lunchCount += qty;
      else row.dinnerCount += qty;
      row.totalTiffins += qty;
      row.revenue += Number(o.total_amount || 0);
    });

    return Array.from(byDate.values())
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 14);
  }, [orders]);

  return (
    <div className="space-y-4">
      {/* Zomato/Swiggy-style Hero Kitchen Card */}
      <div className="rounded-3xl bg-gradient-to-br from-orange-600 via-orange-600 to-rose-600 text-white p-5 shadow-lg shadow-orange-600/20 space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider bg-white/15 px-2.5 py-1 rounded-full">
              <Flame className="w-3.5 h-3.5" />
              Today&apos;s Kitchen
            </span>
            <div className="flex items-baseline gap-2 mt-2">
              <p className="text-4xl font-extrabold tracking-tight">{todayStats.totalPlanned}</p>
              <p className="text-sm font-semibold text-orange-100">
                tiffins ({todayStats.totalDelivered} delivered)
              </p>
            </div>
          </div>
          <div className="text-right bg-white/15 rounded-2xl px-3.5 py-2 backdrop-blur-sm">
            <p className="text-[10px] font-bold uppercase text-orange-100">Chapatis</p>
            <p className="text-2xl font-extrabold">{todayStats.totalChapatis}</p>
          </div>
        </div>

        {/* Lunch / Dinner Quick Split */}
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => onJumpToOrders(today, 'lunch')}
            className="bg-white/15 hover:bg-white/20 active:scale-[0.98] transition rounded-2xl p-3 text-left"
          >
            <div className="flex items-center justify-between text-xs font-bold text-orange-100">
              <span className="inline-flex items-center gap-1">
                <Sun className="w-3.5 h-3.5" /> Lunch
              </span>
              <ChevronRight className="w-3.5 h-3.5" />
            </div>
            <p className="text-lg font-extrabold mt-1">
              {todayStats.lunch.delivered}
              <span className="text-xs font-semibold text-orange-100">
                /{todayStats.lunch.planned} boxes
              </span>
            </p>
          </button>

          <button
            type="button"
            onClick={() => onJumpToOrders(today, 'dinner')}
            className="bg-white/15 hover:bg-white/20 active:scale-[0.98] transition rounded-2xl p-3 text-left"
          >
            <div className="flex items-center justify-between text-xs font-bold text-orange-100">
              <span className="inline-flex items-center gap-1">
                <Moon className="w-3.5 h-3.5" /> Dinner
              </span>
              <ChevronRight className="w-3.5 h-3.5" />
            </div>
            <p className="text-lg font-extrabold mt-1">
              {todayStats.dinner.delivered}
              <span className="text-xs font-semibold text-orange-100">
                /{todayStats.dinner.planned} boxes
              </span>
            </p>
          </button>
        </div>

        {/* Quick Order CTA */}
        <div className="flex items-center justify-between pt-1">
          <div>
            <p className="text-[11px] font-semibold text-orange-100">Today&apos;s Revenue</p>
            <p className="text-base font-extrabold">{formatINR(todayStats.totalRevenue)}</p>
          </div>
          <button
            type="button"
            onClick={onOpenQuickOrder}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white text-orange-600 text-xs font-extrabold shadow-sm hover:bg-orange-50 active:scale-95 transition"
          >
            <Plus className="w-4 h-4" />
            Quick Order
          </button>
        </div>
      </div>

      {/* Saturday Due Reminder Strip (Highlights automatically on Saturdays) */}
      {saturday && financeStats.pendingCustomers > 0 && (
        <button
          type="button"
          onClick={() => onJumpToBills('dues')}
          className="w-full bg-amber-50 border border-amber-300 rounded-2xl p-3.5 flex items-center justify-between text-left hover:bg-amber-100/70 transition"
        >
          <div>
            <p className="text-xs font-extrabold text-amber-900">
              📢 Saturday Weekly Bill Day!
            </p>
            <p className="text-[11px] text-amber-800 mt-0.5">
              Send WhatsApp dues to {financeStats.pendingCustomers} customers ({formatINR(financeStats.totalPending)} pending)
            </p>
          </div>
          <ChevronRight className="w-5 h-5 text-amber-700 shrink-0" />
        </button>
      )}

      {/* Overall Pending & Weekly Profit Cards */}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => onJumpToBills('dues')}
          className="bg-white rounded-2xl p-4 border border-stone-200/90 shadow-sm text-left hover:border-orange-300 active:scale-[0.99] transition"
        >
          <div className="flex items-center justify-between">
            <span className="w-8 h-8 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
              <IndianRupee className="w-4 h-4" />
            </span>
            <ChevronRight className="w-4 h-4 text-stone-300" />
          </div>
          <p className="text-[11px] font-semibold text-stone-500 mt-2.5">Overall Pending</p>
          <p className="text-xl font-extrabold text-rose-600 mt-0.5">
            {formatINR(financeStats.totalPending)}
          </p>
          <p className="text-[11px] text-stone-400 mt-0.5">
            {financeStats.pendingCustomers} customers due
          </p>
        </button>

        <button
          type="button"
          onClick={() => onJumpToBills('profit')}
          className="bg-white rounded-2xl p-4 border border-stone-200/90 shadow-sm text-left hover:border-emerald-300 active:scale-[0.99] transition"
        >
          <div className="flex items-center justify-between">
            <span className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </span>
            <ChevronRight className="w-4 h-4 text-stone-300" />
          </div>
          <p className="text-[11px] font-semibold text-stone-500 mt-2.5">Week Net Profit</p>
          <p
            className={`text-xl font-extrabold mt-0.5 ${
              financeStats.weekProfit >= 0 ? 'text-emerald-600' : 'text-red-600'
            }`}
          >
            {financeStats.weekProfit < 0 ? '-' : ''}
            {formatINR(Math.abs(financeStats.weekProfit))}
          </p>
          <p className="text-[11px] text-stone-400 mt-0.5">
            Billed {formatINR(financeStats.weekRevenue)}
          </p>
        </button>
      </div>

      {/* Date-Wise Revenue & Daily Meal Records */}
      <div className="space-y-2.5 pt-1">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-extrabold text-stone-800 flex items-center gap-1.5">
            <Calendar className="w-4 h-4 text-orange-600" />
            Date-Wise Revenue & Meals
          </h2>
          <span className="text-[11px] font-semibold text-stone-400">Tap a date to view</span>
        </div>

        {dateWiseRecords.length === 0 ? (
          <div className="bg-white rounded-2xl p-6 border border-dashed border-stone-300 text-center">
            <p className="text-sm font-semibold text-stone-700">No delivered meals yet</p>
            <p className="text-xs text-stone-500 mt-1">
              Mark orders delivered in the Orders tab to see daily revenue here.
            </p>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-stone-200/90 shadow-sm divide-y divide-stone-100 overflow-hidden">
            {dateWiseRecords.map((row) => (
              <button
                key={row.date}
                type="button"
                onClick={() => onJumpToOrders(row.date, row.lunchCount >= row.dinnerCount ? 'lunch' : 'dinner')}
                className="w-full px-4 py-3 flex items-center justify-between hover:bg-stone-50 active:bg-stone-100 transition text-left"
              >
                <div>
                  <p className="text-sm font-bold text-stone-900">
                    {row.date === today ? `Today (${formatShortDate(row.date)})` : formatShortDate(row.date)}
                  </p>
                  <div className="flex items-center gap-2 text-[11px] text-stone-500 mt-0.5">
                    <span>☀️ {row.lunchCount} Lunch</span>
                    <span>·</span>
                    <span>🌙 {row.dinnerCount} Dinner</span>
                    <span>·</span>
                    <span className="font-semibold text-orange-700">
                      {row.totalTiffins * chapatisPerBox} roti
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <div className="text-right">
                    <p className="text-sm font-extrabold text-emerald-600">
                      {formatINR(row.revenue)}
                    </p>
                    <p className="text-[10px] font-semibold text-stone-400">
                      {row.totalTiffins} tiffins
                    </p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-stone-300" />
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
