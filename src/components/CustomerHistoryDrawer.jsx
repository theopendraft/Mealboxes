import { useState, useMemo } from 'react';
import {
  X,
  Phone,
  MessageCircle,
  IndianRupee,
  Edit2,
  Trash2,
  Sun,
  Moon,
  Package,
} from 'lucide-react';
import { formatINR, formatShortDate, buildWhatsAppBillUrl } from '../lib/helpers';

export default function CustomerHistoryDrawer({
  customer,
  stats,
  orders,
  payments,
  settings,
  onClose,
  onEdit,
  onReceivePayment,
  onDeleteOrder,
  onDeletePayment,
}) {
  const [filter, setFilter] = useState('all'); // 'all' | 'meals' | 'payments'

  const customerOrders = useMemo(
    () => orders.filter((o) => o.customer_id === customer.id),
    [orders, customer.id]
  );

  const customerPayments = useMemo(
    () => payments.filter((p) => p.customer_id === customer.id),
    [payments, customer.id]
  );

  const timeline = useMemo(() => {
    const items = [];

    if (filter === 'all' || filter === 'meals') {
      customerOrders.forEach((o) => {
        items.push({
          kind: 'meal',
          id: `meal_${o.id}`,
          date: o.order_date,
          sortKey: `${o.order_date}_${o.meal_slot === 'dinner' ? '2' : '1'}_${o.created_at || ''}`,
          data: o,
        });
      });
    }

    if (filter === 'all' || filter === 'payments') {
      customerPayments.forEach((p) => {
        items.push({
          kind: 'payment',
          id: `pay_${p.id}`,
          date: p.payment_date,
          sortKey: `${p.payment_date}_3_${p.created_at || ''}`,
          data: p,
        });
      });
    }

    return items.sort((a, b) => b.sortKey.localeCompare(a.sortKey));
  }, [customerOrders, customerPayments, filter]);

  const waUrl = buildWhatsAppBillUrl({
    customer,
    balanceDue: stats?.due || 0,
    recentOrders: customerOrders,
    settings,
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-stone-950/45 backdrop-blur-[2px] p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white rounded-t-3xl sm:rounded-2xl shadow-2xl max-h-[90vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 pt-5 pb-3.5 border-b border-stone-100 flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg font-extrabold text-stone-900 truncate">{customer.name}</h2>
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
            <div className="flex items-center gap-2.5 text-xs text-stone-500 mt-1 flex-wrap">
              {customer.location && <span>{customer.location}</span>}
              {customer.phone && (
                <a
                  href={`tel:${customer.phone}`}
                  className="inline-flex items-center gap-1 text-orange-600 font-semibold"
                >
                  <Phone className="w-3 h-3" />
                  {customer.phone}
                </a>
              )}
              {customer.dabbas_out > 0 && (
                <span className="inline-flex items-center gap-1 text-amber-700 font-semibold">
                  <Package className="w-3 h-3" />
                  {customer.dabbas_out} dabba out
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 -mr-1 rounded-full text-stone-400 hover:text-stone-700 hover:bg-stone-100"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Balance + Action Strip */}
        <div className="px-5 py-3.5 bg-stone-50 border-b border-stone-100 space-y-3">
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="bg-white rounded-xl py-2 px-2 border border-stone-200/70">
              <p className="text-[10px] font-semibold uppercase text-stone-400">Meals</p>
              <p className="text-sm font-extrabold text-stone-900">{stats?.deliveredCount || 0}</p>
            </div>
            <div className="bg-white rounded-xl py-2 px-2 border border-stone-200/70">
              <p className="text-[10px] font-semibold uppercase text-stone-400">Paid</p>
              <p className="text-sm font-extrabold text-emerald-600">{formatINR(stats?.paid || 0)}</p>
            </div>
            <div className="bg-white rounded-xl py-2 px-2 border border-stone-200/70">
              <p className="text-[10px] font-semibold uppercase text-stone-400">Due</p>
              <p
                className={`text-sm font-extrabold ${
                  (stats?.due || 0) > 0 ? 'text-orange-600' : 'text-emerald-600'
                }`}
              >
                {formatINR(stats?.due || 0)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-12 gap-2">
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="col-span-5 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700"
            >
              <MessageCircle className="w-4 h-4" />
              WhatsApp Bill
            </a>
            <button
              type="button"
              onClick={() => onReceivePayment(customer, stats?.due || 0)}
              className="col-span-5 flex items-center justify-center gap-1 py-2.5 rounded-xl text-xs font-bold bg-stone-900 text-white hover:bg-stone-800"
            >
              <IndianRupee className="w-3.5 h-3.5" />
              Receive ₹
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onEdit(customer);
              }}
              className="col-span-2 flex items-center justify-center py-2.5 rounded-xl text-xs font-bold bg-white border border-stone-200 text-stone-700 hover:bg-stone-100"
              aria-label="Edit customer"
            >
              <Edit2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Filter Pills */}
        <div className="px-5 pt-3 pb-2 flex items-center gap-1.5">
          {[
            { id: 'all', label: `All (${customerOrders.length + customerPayments.length})` },
            { id: 'meals', label: `Meals (${customerOrders.length})` },
            { id: 'payments', label: `Payments (${customerPayments.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold transition ${
                filter === tab.id
                  ? 'bg-stone-900 text-white'
                  : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Scrollable Timeline */}
        <div className="px-5 pb-6 pt-1 overflow-y-auto flex-1 space-y-2">
          {timeline.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm font-semibold text-stone-600">No history yet</p>
              <p className="text-xs text-stone-400 mt-1">
                Delivered meals and payments for {customer.name} will show up here.
              </p>
            </div>
          ) : (
            timeline.map((item) => {
              if (item.kind === 'meal') {
                const o = item.data;
                const isSkipped = o.status === 'skipped';
                return (
                  <div
                    key={item.id}
                    className={`rounded-xl px-3.5 py-2.5 border flex items-center justify-between gap-2 ${
                      isSkipped
                        ? 'bg-stone-50 border-stone-200 opacity-70'
                        : 'bg-white border-stone-200/80'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                          o.meal_slot === 'lunch'
                            ? 'bg-amber-50 text-amber-600'
                            : 'bg-indigo-50 text-indigo-600'
                        }`}
                      >
                        {o.meal_slot === 'lunch' ? (
                          <Sun className="w-4 h-4" />
                        ) : (
                          <Moon className="w-4 h-4" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-stone-900">
                          {formatShortDate(o.order_date)} ·{' '}
                          {o.meal_slot === 'lunch' ? 'Lunch' : 'Dinner'}
                          {o.quantity > 1 ? ` ×${o.quantity}` : ''}
                        </p>
                        <p className="text-[11px] text-stone-500 truncate">
                          {isSkipped
                            ? 'Skipped'
                            : o.extra_note
                            ? `Delivered · ${o.extra_note}`
                            : 'Delivered'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`text-xs font-extrabold ${
                          isSkipped ? 'text-stone-400 line-through' : 'text-stone-900'
                        }`}
                      >
                        {isSkipped ? '₹0' : formatINR(o.total_amount)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onDeleteOrder(o)}
                        className="p-1.5 rounded-lg text-stone-400 hover:text-red-600 hover:bg-red-50"
                        aria-label="Delete meal record"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              }

              const p = item.data;
              return (
                <div
                  key={item.id}
                  className="rounded-xl px-3.5 py-2.5 border border-emerald-200 bg-emerald-50/50 flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                      <IndianRupee className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-emerald-950">
                        Payment ({p.payment_mode.toUpperCase()})
                      </p>
                      <p className="text-[11px] text-emerald-700 truncate">
                        {formatShortDate(p.payment_date)}
                        {p.note ? ` · ${p.note}` : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs font-extrabold text-emerald-700">
                      +{formatINR(p.amount)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onDeletePayment(p)}
                      className="p-1.5 rounded-lg text-emerald-600/60 hover:text-red-600 hover:bg-red-50"
                      aria-label="Delete payment"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
