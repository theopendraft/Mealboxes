import { useState, useMemo } from 'react';
import { MessageCircle, IndianRupee, Trash2, CheckCircle2 } from 'lucide-react';
import {
  formatINR,
  formatShortDate,
  getStartOfWeekISO,
  getStartOfMonthISO,
  buildWhatsAppBillUrl,
} from '../lib/helpers';

export default function PaymentsTab({
  customers,
  orders,
  payments,
  balancesByCustomer,
  settings,
  onReceivePayment,
  onDeletePayment,
}) {
  const [view, setView] = useState('pending');

  const summary = useMemo(() => {
    const weekStart = getStartOfWeekISO();
    const monthStart = getStartOfMonthISO();

    let totalPending = 0;
    Object.values(balancesByCustomer).forEach((b) => {
      if (b.due > 0) totalPending += b.due;
    });

    let collectedWeek = 0;
    let collectedMonth = 0;
    payments.forEach((p) => {
      if (p.payment_date >= weekStart) collectedWeek += Number(p.amount || 0);
      if (p.payment_date >= monthStart) collectedMonth += Number(p.amount || 0);
    });

    return { totalPending, collectedWeek, collectedMonth };
  }, [balancesByCustomer, payments]);

  const customerMap = useMemo(
    () => Object.fromEntries(customers.map((c) => [c.id, c])),
    [customers]
  );

  const dueList = useMemo(() => {
    return customers
      .map((c) => ({
        customer: c,
        stats: balancesByCustomer[c.id] || { billed: 0, paid: 0, due: 0, deliveredCount: 0 },
      }))
      .filter((item) => (view === 'pending' ? item.stats.due > 0 : true))
      .sort((a, b) => b.stats.due - a.stats.due);
  }, [customers, balancesByCustomer, view]);

  return (
    <div className="space-y-4">
      {/* Top Financial Summary */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-orange-600 text-white rounded-2xl p-4 shadow-sm">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-orange-100">
            Total Pending
          </p>
          <p className="text-2xl font-extrabold mt-1">{formatINR(summary.totalPending)}</p>
          <p className="text-[11px] text-orange-100 mt-1">
            {Object.values(balancesByCustomer).filter((b) => b.due > 0).length} customers due
          </p>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-stone-200/90 shadow-sm">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-stone-400">
            Collected (Week)
          </p>
          <p className="text-2xl font-extrabold text-emerald-600 mt-1">
            {formatINR(summary.collectedWeek)}
          </p>
          <p className="text-[11px] text-stone-500 mt-1">
            Month: <strong className="text-stone-700">{formatINR(summary.collectedMonth)}</strong>
          </p>
        </div>
      </div>

      {/* Sub-Navigation */}
      <div className="grid grid-cols-3 gap-1.5 p-1 bg-stone-200/70 rounded-xl">
        {[
          { id: 'pending', label: 'Pending Dues' },
          { id: 'all', label: 'All Khata' },
          { id: 'history', label: 'Payments' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setView(tab.id)}
            className={`py-2 rounded-lg text-xs font-bold transition ${
              view === tab.id ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-600'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Pending / All Khata List */}
      {view !== 'history' ? (
        dueList.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 border border-dashed border-stone-300 text-center space-y-1.5">
            <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
            <p className="text-sm font-bold text-stone-800">All payments settled!</p>
            <p className="text-xs text-stone-500">No pending dues right now.</p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {dueList.map(({ customer, stats }) => {
              const customerOrders = orders.filter((o) => o.customer_id === customer.id);
              const waUrl = buildWhatsAppBillUrl({
                customer,
                balanceDue: stats.due,
                recentOrders: customerOrders,
                settings,
              });

              return (
                <div
                  key={customer.id}
                  className="bg-white rounded-2xl p-4 border border-stone-200/90 shadow-sm space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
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
                      <p className="text-xs text-stone-500 mt-0.5">
                        {stats.deliveredCount} meals delivered · Billed {formatINR(stats.billed)} · Paid{' '}
                        {formatINR(stats.paid)}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p
                        className={`text-lg font-extrabold ${
                          stats.due > 0 ? 'text-orange-600' : 'text-emerald-600'
                        }`}
                      >
                        {stats.due > 0 ? formatINR(stats.due) : '₹0'}
                      </p>
                      <span className="text-[10px] font-semibold uppercase text-stone-400">
                        {stats.due > 0 ? 'Due' : 'Settled'}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 active:scale-[0.98] transition"
                    >
                      <MessageCircle className="w-4 h-4" />
                      WhatsApp Bill
                    </a>
                    <button
                      type="button"
                      onClick={() => onReceivePayment(customer, stats.due)}
                      className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold bg-stone-900 text-white hover:bg-stone-800 active:scale-[0.98] transition"
                    >
                      <IndianRupee className="w-3.5 h-3.5" />
                      Receive Payment
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : (
        /* Payment History List */
        payments.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 border border-dashed border-stone-300 text-center">
            <p className="text-sm font-semibold text-stone-700">No payments recorded yet</p>
          </div>
        ) : (
          <div className="space-y-2">
            {payments.map((p) => {
              const cust = customerMap[p.customer_id];
              return (
                <div
                  key={p.id}
                  className="bg-white rounded-2xl px-4 py-3 border border-stone-200/80 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-stone-900 truncate">
                      {cust?.name || 'Customer'}
                    </p>
                    <p className="text-xs text-stone-500">
                      {formatShortDate(p.payment_date)} ·{' '}
                      <span className="uppercase font-semibold">{p.payment_mode}</span>
                      {p.note ? ` · ${p.note}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-sm font-extrabold text-emerald-600">
                      +{formatINR(p.amount)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onDeletePayment(p)}
                      className="p-1.5 rounded-lg text-stone-400 hover:text-red-600 hover:bg-red-50"
                      aria-label="Delete payment"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )
      )}
    </div>
  );
}
