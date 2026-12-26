import { useState, useMemo, useEffect } from 'react';
import { MessageCircle, IndianRupee, Trash2, CheckCircle2, ChevronRight } from 'lucide-react';
import {
  formatINR,
  formatShortDate,
  getStartOfWeekISO,
  getStartOfMonthISO,
  buildWhatsAppDueUrl,
  isSaturdayToday,
} from '../lib/helpers';
import ExpensesTab from './ExpensesTab';

export default function PaymentsTab({
  initialView = 'dues',
  customers,
  orders,
  payments,
  expenses,
  expensesReady,
  ledgers,
  settings,
  onSelectCustomer,
  onReceivePayment,
  onDeletePayment,
  onAddExpense,
  onDeleteExpense,
}) {
  const [view, setView] = useState(initialView); // 'dues' | 'payments' | 'profit'
  const saturday = isSaturdayToday();

  useEffect(() => {
    setView(initialView);
  }, [initialView]);

  const summary = useMemo(() => {
    const weekStart = getStartOfWeekISO();
    const monthStart = getStartOfMonthISO();

    let totalPending = 0;
    let pendingCount = 0;
    Object.values(ledgers).forEach((l) => {
      if (l.due > 0) {
        totalPending += l.due;
        pendingCount += 1;
      }
    });

    let collectedWeek = 0;
    let collectedMonth = 0;
    payments.forEach((p) => {
      if (p.payment_date >= weekStart) collectedWeek += Number(p.amount || 0);
      if (p.payment_date >= monthStart) collectedMonth += Number(p.amount || 0);
    });

    return { totalPending, pendingCount, collectedWeek, collectedMonth };
  }, [ledgers, payments]);

  const customerMap = useMemo(
    () => Object.fromEntries(customers.map((c) => [c.id, c])),
    [customers]
  );

  const dueList = useMemo(() => {
    return customers
      .map((c) => ({
        customer: c,
        ledger: ledgers[c.id] || {
          openingUnpaid: 0,
          unpaidOrdersCount: 0,
          totalBilled: 0,
          totalPaid: 0,
          due: 0,
          deliveredCount: 0,
        },
      }))
      .filter((item) => item.ledger.due > 0)
      .sort((a, b) => b.ledger.due - a.ledger.due);
  }, [customers, ledgers]);

  return (
    <div className="space-y-4">
      {/* Top Financial Summary (Overall Dues across all dates) */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-gradient-to-br from-rose-600 to-orange-600 text-white rounded-2xl p-4 shadow-sm">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-rose-100">
            Overall Pending
          </p>
          <p className="text-2xl font-extrabold mt-1">{formatINR(summary.totalPending)}</p>
          <p className="text-[11px] text-rose-100 mt-1">
            {summary.pendingCount} customers · all dates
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
          { id: 'dues', label: `Overall Dues (${dueList.length})` },
          { id: 'payments', label: 'Payments' },
          { id: 'profit', label: 'Profit' },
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

      {/* Overall Dues + Saturday WhatsApp List */}
      {view === 'dues' && (
        dueList.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 border border-dashed border-stone-300 text-center space-y-1.5">
            <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto" />
            <p className="text-sm font-bold text-stone-800">All payments settled!</p>
            <p className="text-xs text-stone-500">Zero pending dues across all customers.</p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {dueList.map(({ customer, ledger }) => {
              const waUrl = buildWhatsAppDueUrl({
                customer,
                ledger,
                settings,
                isSaturday: saturday,
              });

              const breakdown = [];
              if (ledger.openingUnpaid > 0) {
                breakdown.push(`${formatINR(ledger.openingUnpaid)} prev due`);
              }
              if (ledger.unpaidOrdersCount > 0) {
                breakdown.push(
                  `${ledger.unpaidOrdersCount} unpaid ${
                    ledger.unpaidOrdersCount > 1 ? 'meals' : 'meal'
                  }`
                );
              }

              return (
                <div
                  key={customer.id}
                  className="bg-white rounded-2xl p-4 border border-stone-200/90 shadow-sm space-y-3"
                >
                  <button
                    type="button"
                    onClick={() => onSelectCustomer(customer)}
                    className="w-full flex items-start justify-between gap-2 text-left"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h3 className="text-base font-extrabold text-stone-900 truncate">
                          {customer.name}
                        </h3>
                        <span
                          className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                            customer.billing_type === 'weekly'
                              ? 'bg-orange-100 text-orange-700'
                              : 'bg-sky-100 text-sky-700'
                          }`}
                        >
                          {customer.billing_type === 'weekly' ? 'Regular' : 'Occasional'}
                        </span>
                      </div>
                      <p className="text-xs text-stone-500 mt-0.5">
                        {breakdown.join(' + ') || `Billed ${formatINR(ledger.totalBilled)}`}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <div className="text-right">
                        <p className="text-lg font-extrabold text-rose-600">
                          {formatINR(ledger.due)}
                        </p>
                        <span className="text-[10px] font-semibold uppercase text-stone-400">
                          Overall Due
                        </span>
                      </div>
                      <ChevronRight className="w-4 h-4 text-stone-300" />
                    </div>
                  </button>

                  <div className="grid grid-cols-2 gap-2">
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 active:scale-[0.98] transition"
                    >
                      <MessageCircle className="w-4 h-4" />
                      {saturday ? 'Saturday Due WA' : 'WhatsApp Due'}
                    </a>
                    <button
                      type="button"
                      onClick={() => onReceivePayment(customer, ledger.due)}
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
      )}

      {/* Payment History */}
      {view === 'payments' && (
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

      {/* Expenses & Real Profit */}
      {view === 'profit' && (
        <ExpensesTab
          orders={orders}
          expenses={expenses}
          expensesReady={expensesReady}
          onAddExpense={onAddExpense}
          onDeleteExpense={onDeleteExpense}
        />
      )}
    </div>
  );
}
