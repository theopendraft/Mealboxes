import { useState, useMemo } from 'react';
import {
  ArrowLeft,
  Phone,
  Clock,
  Edit2,
  Plus,
  Minus,
  MessageCircle,
  IndianRupee,
  Sun,
  Moon,
  Trash2,
  Package,
  PauseCircle,
  PlayCircle,
  CheckCircle2,
} from 'lucide-react';
import { formatINR, formatShortDate, formatTime12h, buildWhatsAppDueUrl } from '../lib/helpers';

export default function CustomerDetailPage({
  customer,
  ledger,
  orders,
  payments,
  settings,
  onBack,
  onEdit,
  onTogglePause,
  onAdjustDabba,
  onAddPastOrder,
  onReceivePayment,
  onMarkOrderPaid,
  onDeleteOrder,
  onDeletePayment,
}) {
  const [subTab, setSubTab] = useState('orders'); // 'orders' | 'payments'
  const [orderFilter, setOrderFilter] = useState('all'); // 'all' | 'unpaid' | 'paid'

  const customerOrders = useMemo(() => {
    return orders
      .filter((o) => o.customer_id === customer.id)
      .sort((a, b) => {
        if (a.order_date !== b.order_date) return b.order_date.localeCompare(a.order_date);
        return a.meal_slot === 'dinner' ? -1 : 1;
      });
  }, [orders, customer.id]);

  const filteredOrders = useMemo(() => {
    return customerOrders.filter((o) => {
      if (orderFilter === 'all') return true;
      const payInfo = ledger?.orderPaymentMap?.[o.id];
      if (orderFilter === 'paid') return o.status === 'delivered' && payInfo?.status === 'paid';
      if (orderFilter === 'unpaid') return o.status === 'delivered' && payInfo?.status !== 'paid';
      return true;
    });
  }, [customerOrders, orderFilter, ledger]);

  const customerPayments = useMemo(() => {
    return payments
      .filter((p) => p.customer_id === customer.id)
      .sort((a, b) => b.payment_date.localeCompare(a.payment_date));
  }, [payments, customer.id]);

  const waDueUrl = buildWhatsAppDueUrl({
    customer,
    ledger,
    settings,
    isSaturday: false,
  });

  const isPaused = customer.status === 'paused';
  const defaultTiffins = Math.max(1, Number(customer.default_tiffins || 1));

  return (
    <div className="space-y-4">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-bold text-stone-700 hover:text-orange-600 py-1.5 pr-3"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Customers
        </button>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onTogglePause(customer)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold bg-white border border-stone-200 text-stone-700 hover:bg-stone-50"
          >
            {isPaused ? <PlayCircle className="w-3.5 h-3.5" /> : <PauseCircle className="w-3.5 h-3.5" />}
            {isPaused ? 'Resume' : 'Pause'}
          </button>
          <button
            type="button"
            onClick={() => onEdit(customer)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold bg-stone-900 text-white hover:bg-stone-800"
          >
            <Edit2 className="w-3.5 h-3.5" />
            Edit
          </button>
        </div>
      </div>

      {/* Customer Profile Card */}
      <div className="bg-white rounded-3xl p-4 border border-stone-200/90 shadow-sm space-y-3.5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-xl font-extrabold text-stone-900">{customer.name}</h2>
              <span
                className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                  customer.billing_type === 'weekly'
                    ? 'bg-orange-100 text-orange-700'
                    : 'bg-sky-100 text-sky-700'
                }`}
              >
                {customer.billing_type === 'weekly' ? 'Regular' : 'Occasional'}
              </span>
              {isPaused && (
                <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-stone-200 text-stone-600">
                  Paused
                </span>
              )}
            </div>

            <div className="flex items-center gap-2.5 text-xs text-stone-500 mt-1 flex-wrap">
              {customer.location && <span>📍 {customer.location}</span>}
              {customer.preferred_time && (
                <span className="inline-flex items-center gap-1 text-stone-700 font-semibold">
                  <Clock className="w-3.5 h-3.5 text-orange-500" />
                  {formatTime12h(customer.preferred_time)}
                </span>
              )}
            </div>
          </div>

          {customer.phone && (
            <a
              href={`tel:${customer.phone}`}
              className="w-10 h-10 rounded-2xl bg-orange-50 text-orange-600 flex items-center justify-center hover:bg-orange-100 shrink-0"
              aria-label="Call customer"
            >
              <Phone className="w-4 h-4" />
            </a>
          )}
        </div>

        {/* Profile Details Pills */}
        <div className="flex flex-wrap gap-1.5 text-xs">
          <span className="px-2.5 py-1 rounded-full bg-stone-100 text-stone-700 font-semibold">
            {defaultTiffins} {defaultTiffins > 1 ? 'tiffins' : 'tiffin'} / meal ·{' '}
            {formatINR(defaultTiffins * customer.meal_rate)}
          </span>
          <span className="px-2.5 py-1 rounded-full bg-stone-100 text-stone-700 font-semibold">
            {formatINR(customer.meal_rate)} / tiffin
          </span>
          <span className="px-2.5 py-1 rounded-full bg-stone-100 text-stone-700 font-semibold">
            {customer.takes_lunch && customer.takes_dinner
              ? '☀️ Lunch + 🌙 Dinner'
              : customer.takes_lunch
              ? '☀️ Lunch Only'
              : customer.takes_dinner
              ? '🌙 Dinner Only'
              : 'On-Demand'}
          </span>
        </div>

        {customer.notes && (
          <p className="text-xs text-stone-500 bg-stone-50 rounded-xl px-3 py-2 border border-stone-100">
            Note: {customer.notes}
          </p>
        )}

        {/* Financial Summary Strip */}
        <div className="grid grid-cols-3 gap-2 pt-1">
          <div className="rounded-2xl bg-rose-50/70 border border-rose-100 p-2.5 text-center">
            <p className="text-[10px] font-bold uppercase text-rose-500">Overall Due</p>
            <p className="text-base font-extrabold text-rose-700 mt-0.5">
              {formatINR(ledger?.due || 0)}
            </p>
          </div>
          <div className="rounded-2xl bg-emerald-50/70 border border-emerald-100 p-2.5 text-center">
            <p className="text-[10px] font-bold uppercase text-emerald-600">Total Paid</p>
            <p className="text-base font-extrabold text-emerald-700 mt-0.5">
              {formatINR(ledger?.totalPaid || 0)}
            </p>
          </div>
          <div className="rounded-2xl bg-stone-50 border border-stone-200/70 p-2.5 text-center">
            <p className="text-[10px] font-bold uppercase text-stone-500">Total Meals</p>
            <p className="text-base font-extrabold text-stone-900 mt-0.5">
              {ledger?.deliveredCount || 0}
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => onAddPastOrder(customer)}
            className="flex items-center justify-center gap-1 py-2.5 px-2 rounded-xl text-xs font-bold bg-orange-600 text-white hover:bg-orange-700 active:scale-[0.98]"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Order
          </button>
          <button
            type="button"
            onClick={() => onReceivePayment(customer, ledger?.due || 0)}
            className="flex items-center justify-center gap-1 py-2.5 px-2 rounded-xl text-xs font-bold bg-stone-900 text-white hover:bg-stone-800 active:scale-[0.98]"
          >
            <IndianRupee className="w-3.5 h-3.5" />
            Receive ₹
          </button>
          <a
            href={waDueUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-1 py-2.5 px-2 rounded-xl text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 active:scale-[0.98]"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            WhatsApp
          </a>
        </div>

        {/* Optional Separate Empty Steel Box Counter */}
        <div className="flex items-center justify-between pt-2.5 border-t border-stone-100">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-stone-500">
            <Package className="w-3.5 h-3.5 text-amber-600" />
            <span>Empty Steel Boxes to Collect:</span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onAdjustDabba(customer, -1)}
              disabled={Number(customer.dabbas_out || 0) <= 0}
              className="w-7 h-7 rounded-lg bg-stone-100 text-stone-700 flex items-center justify-center hover:bg-stone-200 disabled:opacity-35"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="w-6 text-center text-xs font-extrabold text-stone-900">
              {customer.dabbas_out || 0}
            </span>
            <button
              type="button"
              onClick={() => onAdjustDabba(customer, 1)}
              className="w-7 h-7 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center hover:bg-amber-200"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Sub-Tabs: Order History vs Payments */}
      <div className="grid grid-cols-2 gap-1.5 p-1 bg-stone-200/70 rounded-xl">
        <button
          type="button"
          onClick={() => setSubTab('orders')}
          className={`py-2 rounded-lg text-xs font-bold transition ${
            subTab === 'orders' ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-600'
          }`}
        >
          Order History ({customerOrders.length})
        </button>
        <button
          type="button"
          onClick={() => setSubTab('payments')}
          className={`py-2 rounded-lg text-xs font-bold transition ${
            subTab === 'payments' ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-600'
          }`}
        >
          Payments ({customerPayments.length})
        </button>
      </div>

      {subTab === 'orders' ? (
        <div className="space-y-2.5">
          {/* Paid/Unpaid Filter Pills */}
          <div className="flex items-center gap-1.5">
            {[
              { id: 'all', label: 'All Orders' },
              { id: 'unpaid', label: `Unpaid (${ledger?.unpaidOrdersCount || 0})` },
              { id: 'paid', label: 'Paid' },
            ].map((pill) => (
              <button
                key={pill.id}
                type="button"
                onClick={() => setOrderFilter(pill.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold transition ${
                  orderFilter === pill.id
                    ? 'bg-stone-900 text-white'
                    : 'bg-white border border-stone-200 text-stone-600'
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>

          {/* Previous / Opening Balance Card */}
          {Number(customer.opening_balance || 0) > 0 && (
            <div className="bg-amber-50/70 border border-amber-200 rounded-2xl px-4 py-3 flex items-center justify-between">
              <div>
                <p className="text-xs font-extrabold text-amber-950">Previous / Opening Balance</p>
                <p className="text-[11px] text-amber-800">
                  Added from previous paper register
                </p>
              </div>
              <div className="text-right">
                <p className="text-sm font-extrabold text-amber-950">
                  {formatINR(customer.opening_balance)}
                </p>
                <span
                  className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                    (ledger?.openingUnpaid || 0) === 0
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-rose-100 text-rose-700'
                  }`}
                >
                  {(ledger?.openingUnpaid || 0) === 0
                    ? 'Paid'
                    : `${formatINR(ledger.openingUnpaid)} Unpaid`}
                </span>
              </div>
            </div>
          )}

          {filteredOrders.length === 0 ? (
            <div className="bg-white rounded-2xl p-8 border border-dashed border-stone-300 text-center space-y-1.5">
              <CheckCircle2 className="w-7 h-7 text-stone-300 mx-auto" />
              <p className="text-sm font-semibold text-stone-700">No orders in this view</p>
              <p className="text-xs text-stone-400">
                Tap <strong>Add Order</strong> above to add past or today&apos;s meals for {customer.name}.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {filteredOrders.map((o) => {
                const isSkipped = o.status === 'skipped';
                const payInfo = ledger?.orderPaymentMap?.[o.id];
                const payStatus = isSkipped ? 'skipped' : payInfo?.status || 'unpaid';

                return (
                  <div
                    key={o.id}
                    className={`rounded-2xl px-3.5 py-3 border flex items-center justify-between gap-2 ${
                      isSkipped
                        ? 'bg-stone-50 border-stone-200 opacity-70'
                        : 'bg-white border-stone-200/90 shadow-sm'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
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
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <p className="text-xs font-extrabold text-stone-900">
                            {formatShortDate(o.order_date)} ·{' '}
                            {o.meal_slot === 'lunch' ? 'Lunch' : 'Dinner'}
                          </p>
                          <span
                            className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                              payStatus === 'paid'
                                ? 'bg-emerald-100 text-emerald-800'
                                : payStatus === 'partial'
                                ? 'bg-amber-100 text-amber-800'
                                : payStatus === 'skipped'
                                ? 'bg-stone-200 text-stone-600'
                                : 'bg-rose-100 text-rose-700'
                            }`}
                          >
                            {payStatus}
                          </span>
                        </div>
                        <p className="text-[11px] text-stone-500 truncate mt-0.5">
                          {o.quantity} {o.quantity > 1 ? 'tiffins' : 'tiffin'} ×{' '}
                          {formatINR(o.unit_price)}
                          {o.extra_amount > 0
                            ? ` + ${formatINR(o.extra_amount)} ${o.extra_note || ''}`
                            : ''}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <div className="text-right">
                        <p className="text-sm font-extrabold text-stone-900">
                          {isSkipped ? '₹0' : formatINR(o.total_amount)}
                        </p>
                        {payStatus === 'partial' && (
                          <p className="text-[10px] font-semibold text-rose-600">
                            {formatINR(payInfo.unpaidAmount)} due
                          </p>
                        )}
                      </div>

                      {!isSkipped && payStatus !== 'paid' && (
                        <button
                          type="button"
                          onClick={() => onMarkOrderPaid(customer, o, payInfo?.unpaidAmount ?? o.total_amount)}
                          className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-emerald-600 text-white hover:bg-emerald-700"
                        >
                          Paid
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => onDeleteOrder(o)}
                        className="p-1.5 rounded-lg text-stone-400 hover:text-red-600 hover:bg-red-50"
                        aria-label="Delete order"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* Payments Log */
        customerPayments.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 border border-dashed border-stone-300 text-center">
            <p className="text-sm font-semibold text-stone-700">No payments recorded yet</p>
          </div>
        ) : (
          <div className="space-y-2">
            {customerPayments.map((p) => (
              <div
                key={p.id}
                className="bg-emerald-50/50 rounded-2xl px-4 py-3 border border-emerald-200 flex items-center justify-between gap-2"
              >
                <div>
                  <p className="text-xs font-extrabold text-emerald-950">
                    Paid via {p.payment_mode.toUpperCase()}
                  </p>
                  <p className="text-[11px] text-emerald-700 mt-0.5">
                    {formatShortDate(p.payment_date)}
                    {p.note ? ` · ${p.note}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-extrabold text-emerald-700">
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
            ))}
          </div>
        )
      )}
    </div>
  );
}
