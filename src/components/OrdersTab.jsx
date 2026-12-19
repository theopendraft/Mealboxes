import { useMemo } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Check,
  X,
  Plus,
  SlidersHorizontal,
  Sun,
  Moon,
  Package,
} from 'lucide-react';
import { formatINR, formatReadableDate, shiftDateISO } from '../lib/helpers';

export default function OrdersTab({
  dateISO,
  onChangeDate,
  mealSlot,
  onChangeSlot,
  customers,
  orders,
  settings,
  onMarkStatus,
  onOpenExtra,
  onOpenQuickOrder,
}) {
  const slotOrdersMap = useMemo(() => {
    const map = new Map();
    orders.forEach((o) => {
      if (o.order_date === dateISO && o.meal_slot === mealSlot) {
        map.set(o.customer_id, o);
      }
    });
    return map;
  }, [orders, dateISO, mealSlot]);

  // Show all active regulars for this slot + anyone who already has an order in this slot
  const visibleRows = useMemo(() => {
    const list = customers
      .filter((c) => {
        const hasOrder = slotOrdersMap.has(c.id);
        if (hasOrder) return true;
        if (c.status !== 'active') return false;
        return mealSlot === 'lunch' ? c.takes_lunch : c.takes_dinner;
      })
      .map((customer) => ({
        customer,
        order: slotOrdersMap.get(customer.id) || null,
      }));

    // Pending first, then delivered, then skipped
    const rank = { pending: 0, delivered: 1, skipped: 2 };
    return list.sort((a, b) => {
      const sa = a.order?.status || 'pending';
      const sb = b.order?.status || 'pending';
      if (rank[sa] !== rank[sb]) return rank[sa] - rank[sb];
      return a.customer.name.localeCompare(b.customer.name);
    });
  }, [customers, slotOrdersMap, mealSlot]);

  const stats = useMemo(() => {
    let plannedBoxes = 0;
    let deliveredBoxes = 0;
    let slotRevenue = 0;

    visibleRows.forEach(({ order }) => {
      const status = order?.status || 'pending';
      const qty = order?.quantity || 1;
      if (status !== 'skipped') {
        plannedBoxes += qty;
      }
      if (status === 'delivered') {
        deliveredBoxes += qty;
        slotRevenue += Number(order.total_amount || 0);
      }
    });

    const chapatisPerBox = Number(settings?.default_chapatis || 5);
    return {
      plannedBoxes,
      deliveredBoxes,
      chapatis: plannedBoxes * chapatisPerBox,
      slotRevenue,
    };
  }, [visibleRows, settings]);

  return (
    <div className="space-y-4">
      {/* Date + Meal Slot Bar */}
      <div className="bg-white rounded-2xl p-3 border border-stone-200/80 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => onChangeDate(shiftDateISO(dateISO, -1))}
            className="p-2 rounded-xl text-stone-500 hover:bg-stone-100 active:scale-95"
            aria-label="Previous day"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <span className="text-sm font-bold text-stone-900">{formatReadableDate(dateISO)}</span>
          <button
            type="button"
            onClick={() => onChangeDate(shiftDateISO(dateISO, 1))}
            className="p-2 rounded-xl text-stone-500 hover:bg-stone-100 active:scale-95"
            aria-label="Next day"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2 p-1 bg-stone-100 rounded-xl">
          <button
            type="button"
            onClick={() => onChangeSlot('lunch')}
            className={`flex items-center justify-center gap-1.5 py-2.5 rounded-lg text-sm font-bold transition ${
              mealSlot === 'lunch'
                ? 'bg-white text-orange-600 shadow-sm'
                : 'text-stone-500 hover:text-stone-700'
            }`}
          >
            <Sun className="w-4 h-4" />
            Lunch
          </button>
          <button
            type="button"
            onClick={() => onChangeSlot('dinner')}
            className={`flex items-center justify-center gap-1.5 py-2.5 rounded-lg text-sm font-bold transition ${
              mealSlot === 'dinner'
                ? 'bg-white text-indigo-600 shadow-sm'
                : 'text-stone-500 hover:text-stone-700'
            }`}
          >
            <Moon className="w-4 h-4" />
            Dinner
          </button>
        </div>
      </div>

      {/* Live Kitchen & Delivery Summary */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="bg-white rounded-2xl p-3 border border-stone-200/80">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-stone-400">Delivered</p>
          <p className="text-xl font-extrabold text-stone-900 mt-0.5">
            {stats.deliveredBoxes}
            <span className="text-sm font-semibold text-stone-400">/{stats.plannedBoxes}</span>
          </p>
        </div>
        <div className="bg-white rounded-2xl p-3 border border-stone-200/80">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-stone-400">Chapatis</p>
          <p className="text-xl font-extrabold text-orange-600 mt-0.5">{stats.chapatis}</p>
        </div>
        <div className="bg-white rounded-2xl p-3 border border-stone-200/80">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-stone-400">Billed</p>
          <p className="text-xl font-extrabold text-emerald-600 mt-0.5">{formatINR(stats.slotRevenue)}</p>
        </div>
      </div>

      {/* Section Header + Quick Order */}
      <div className="flex items-center justify-between pt-1">
        <h2 className="text-sm font-bold text-stone-700">
          {mealSlot === 'lunch' ? 'Lunch' : 'Dinner'} List ({visibleRows.length})
        </h2>
        <button
          type="button"
          onClick={onOpenQuickOrder}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-white bg-orange-600 hover:bg-orange-700 shadow-sm active:scale-95 transition"
        >
          <Plus className="w-4 h-4" />
          Quick Order
        </button>
      </div>

      {/* Orders List */}
      {visibleRows.length === 0 ? (
        <div className="bg-white rounded-2xl p-8 border border-dashed border-stone-300 text-center space-y-2">
          <p className="text-sm font-semibold text-stone-700">
            No {mealSlot} customers scheduled yet
          </p>
          <p className="text-xs text-stone-500">
            Add regular customers in the Customers tab, or tap <strong>Quick Order</strong> for a one-time tiffin.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {visibleRows.map(({ customer, order }) => {
            const status = order?.status || 'pending';
            const qty = order?.quantity || 1;
            const total = order ? order.total_amount : customer.meal_rate;
            const isDelivered = status === 'delivered';
            const isSkipped = status === 'skipped';

            return (
              <div
                key={customer.id}
                className={`rounded-2xl p-3.5 border transition ${
                  isDelivered
                    ? 'bg-emerald-50/60 border-emerald-200'
                    : isSkipped
                    ? 'bg-stone-100/80 border-stone-200 opacity-70'
                    : 'bg-white border-stone-200/90 shadow-sm'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-base font-bold text-stone-900 truncate">
                        {customer.name}
                      </h3>
                      <span
                        className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                          customer.billing_type === 'weekly'
                            ? 'bg-orange-100 text-orange-700'
                            : 'bg-sky-100 text-sky-700'
                        }`}
                      >
                        {customer.billing_type === 'weekly' ? 'Weekly' : 'Per-Meal'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-stone-500 mt-0.5 flex-wrap">
                      {customer.location && <span>{customer.location}</span>}
                      {customer.dabbas_out > 0 && (
                        <span className="inline-flex items-center gap-1 text-amber-700 font-semibold">
                          <Package className="w-3 h-3" />
                          {customer.dabbas_out} box
                        </span>
                      )}
                      {order?.extra_note && (
                        <span className="text-orange-700 font-semibold">{order.extra_note}</span>
                      )}
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <p className="text-base font-extrabold text-stone-900">
                      {isSkipped ? '₹0' : formatINR(total)}
                    </p>
                    {qty > 1 && !isSkipped && (
                      <span className="text-[11px] font-bold text-orange-600">{qty} boxes</span>
                    )}
                  </div>
                </div>

                {/* One-Tap Action Row */}
                <div className="grid grid-cols-12 gap-2 mt-3">
                  <button
                    type="button"
                    onClick={() => onMarkStatus(customer, order, isDelivered ? 'pending' : 'delivered')}
                    className={`col-span-6 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold transition active:scale-[0.98] ${
                      isDelivered
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                    }`}
                  >
                    <Check className="w-4 h-4" />
                    {isDelivered ? 'Delivered' : 'Mark Delivered'}
                  </button>

                  <button
                    type="button"
                    onClick={() => onMarkStatus(customer, order, isSkipped ? 'pending' : 'skipped')}
                    className={`col-span-3 flex items-center justify-center gap-1 py-2.5 rounded-xl text-xs font-bold transition active:scale-[0.98] ${
                      isSkipped
                        ? 'bg-stone-600 text-white'
                        : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                    }`}
                  >
                    <X className="w-3.5 h-3.5" />
                    Skip
                  </button>

                  <button
                    type="button"
                    onClick={() => onOpenExtra(customer, order)}
                    className="col-span-3 flex items-center justify-center gap-1 py-2.5 rounded-xl text-xs font-bold bg-white border border-stone-200 text-stone-700 hover:bg-stone-50 active:scale-[0.98]"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    Extra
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
