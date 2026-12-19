import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  UtensilsCrossed,
  Users,
  IndianRupee,
  Wallet,
  Settings,
  Database,
  RefreshCw,
} from 'lucide-react';
import { dataService } from './lib/dataService';
import { supabase, isSupabaseConfigured } from './lib/supabase';
import { getTodayISO, getDefaultMealSlot, formatINR } from './lib/helpers';
import LoginScreen from './components/LoginScreen';
import OrdersTab from './components/OrdersTab';
import CustomersTab from './components/CustomersTab';
import PaymentsTab from './components/PaymentsTab';
import ExpensesTab from './components/ExpensesTab';
import CustomerHistoryDrawer from './components/CustomerHistoryDrawer';
import {
  CustomerModal,
  QuickOrderModal,
  OrderExtraModal,
  PaymentModal,
  ExpenseModal,
  SettingsModal,
} from './components/Modals';

export default function App() {
  const [session, setSession] = useState(null);
  const [authReady, setAuthReady] = useState(!isSupabaseConfigured);

  const [activeTab, setActiveTab] = useState('orders');
  const [dateISO, setDateISO] = useState(getTodayISO);
  const [mealSlot, setMealSlot] = useState(getDefaultMealSlot);

  const [settings, setSettings] = useState(null);
  const [customers, setCustomers] = useState([]);
  const [orders, setOrders] = useState([]);
  const [payments, setPayments] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [expensesReady, setExpensesReady] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  // Modal state
  const [customerModal, setCustomerModal] = useState(null); // null | { customer }
  const [historyCustomerId, setHistoryCustomerId] = useState(null);
  const [quickOrderOpen, setQuickOrderOpen] = useState(false);
  const [extraModal, setExtraModal] = useState(null); // null | { customer, order }
  const [paymentModal, setPaymentModal] = useState(null); // null | { customer, balanceDue }
  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const showToast = useCallback((msg) => {
    setToast(msg);
    setTimeout(() => setToast((curr) => (curr === msg ? '' : curr)), 2400);
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session || null);
      setAuthReady(true);
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession || null);
      setAuthReady(true);
    });
    return () => subscription.unsubscribe();
  }, []);

  const loadData = useCallback(async () => {
    if (isSupabaseConfigured && !session) return;
    setLoading(true);
    setError('');
    try {
      const data = await dataService.loadAll();
      setSettings(data.settings);
      setCustomers(data.customers);
      setOrders(data.orders);
      setPayments(data.payments);
      setExpenses(data.expenses || []);
      setExpensesReady(data.expensesReady !== false);
    } catch (err) {
      console.error(err);
      setError(err.message || 'Could not load data from Supabase. Check your .env & schema.');
    } finally {
      setLoading(false);
    }
  }, [session]);

  useEffect(() => {
    if (!authReady) return;
    if (isSupabaseConfigured && !session) {
      setLoading(false);
      return;
    }
    loadData();
  }, [authReady, session, loadData]);

  // Compute live khata balance per customer (Total Delivered - Total Paid)
  const balancesByCustomer = useMemo(() => {
    const map = {};
    customers.forEach((c) => {
      map[c.id] = { billed: 0, paid: 0, due: 0, deliveredCount: 0 };
    });
    orders.forEach((o) => {
      if (o.status !== 'delivered') return;
      if (!map[o.customer_id]) map[o.customer_id] = { billed: 0, paid: 0, due: 0, deliveredCount: 0 };
      map[o.customer_id].billed += Number(o.total_amount || 0);
      map[o.customer_id].deliveredCount += Number(o.quantity || 1);
    });
    payments.forEach((p) => {
      if (!map[p.customer_id]) map[p.customer_id] = { billed: 0, paid: 0, due: 0, deliveredCount: 0 };
      map[p.customer_id].paid += Number(p.amount || 0);
    });
    Object.keys(map).forEach((id) => {
      map[id].due = Math.max(0, map[id].billed - map[id].paid);
    });
    return map;
  }, [customers, orders, payments]);

  const totalPendingCount = useMemo(
    () => Object.values(balancesByCustomer).filter((b) => b.due > 0).length,
    [balancesByCustomer]
  );

  // Handlers
  const handleMarkStatus = async (customer, existingOrder, nextStatus) => {
    try {
      if (nextStatus === 'pending' && existingOrder?.id) {
        await dataService.deleteOrder(existingOrder.id);
        setOrders((prev) => prev.filter((o) => o.id !== existingOrder.id));
        showToast(`Reset ${customer.name}`);
        return;
      }

      const saved = await dataService.upsertOrder({
        customer_id: customer.id,
        order_date: dateISO,
        meal_slot: mealSlot,
        quantity: existingOrder?.quantity || 1,
        unit_price: existingOrder?.unit_price ?? customer.meal_rate,
        extra_amount: existingOrder?.extra_amount || 0,
        extra_note: existingOrder?.extra_note || '',
        status: nextStatus,
      });

      setOrders((prev) => {
        const exists = prev.some((o) => o.id === saved.id);
        return exists ? prev.map((o) => (o.id === saved.id ? saved : o)) : [saved, ...prev];
      });
      showToast(
        nextStatus === 'delivered'
          ? `✓ ${customer.name} delivered (${formatINR(saved.total_amount)})`
          : `Skipped ${customer.name}`
      );
    } catch (err) {
      showToast(`Error: ${err.message}`);
    }
  };

  const handleSaveExtraOrder = async (payload) => {
    const saved = await dataService.upsertOrder(payload);
    setOrders((prev) => {
      const exists = prev.some((o) => o.id === saved.id);
      return exists ? prev.map((o) => (o.id === saved.id ? saved : o)) : [saved, ...prev];
    });
    showToast(`✓ Order updated (${formatINR(saved.total_amount)})`);
  };

  const handleQuickOrder = async ({ mode, customerId, newCustomer, order, paidNow, paymentMode }) => {
    let targetCustomerId = customerId;
    if (mode === 'new') {
      const createdCust = await dataService.createCustomer(newCustomer);
      setCustomers((prev) => [...prev, createdCust].sort((a, b) => a.name.localeCompare(b.name)));
      targetCustomerId = createdCust.id;
    }

    const savedOrder = await dataService.upsertOrder({
      ...order,
      customer_id: targetCustomerId,
    });
    setOrders((prev) => {
      const exists = prev.some((o) => o.id === savedOrder.id);
      return exists ? prev.map((o) => (o.id === savedOrder.id ? savedOrder : o)) : [savedOrder, ...prev];
    });

    if (paidNow && savedOrder.total_amount > 0) {
      const savedPay = await dataService.createPayment({
        customer_id: targetCustomerId,
        amount: savedOrder.total_amount,
        payment_mode: paymentMode,
        payment_date: order.order_date,
        note: 'Paid on quick order',
      });
      setPayments((prev) => [savedPay, ...prev]);
    }
    showToast(paidNow ? `✓ Quick order saved & paid` : `✓ Quick order added to Khata`);
  };

  const handleSaveCustomer = async (form, editId) => {
    if (editId) {
      const updated = await dataService.updateCustomer(editId, form);
      setCustomers((prev) => prev.map((c) => (c.id === editId ? updated : c)));
      showToast(`✓ Updated ${updated.name}`);
    } else {
      const created = await dataService.createCustomer(form);
      setCustomers((prev) => [...prev, created].sort((a, b) => a.name.localeCompare(b.name)));
      showToast(`✓ Added ${created.name}`);
    }
  };

  const handleDeleteCustomer = async (customer) => {
    if (!window.confirm(`Delete ${customer.name} and their history?`)) return;
    await dataService.deleteCustomer(customer.id);
    setCustomers((prev) => prev.filter((c) => c.id !== customer.id));
    setOrders((prev) => prev.filter((o) => o.customer_id !== customer.id));
    setPayments((prev) => prev.filter((p) => p.customer_id !== customer.id));
    setCustomerModal(null);
    showToast(`Deleted ${customer.name}`);
  };

  const handleAdjustDabba = async (customer, delta) => {
    const nextCount = Math.max(0, Number(customer.dabbas_out || 0) + delta);
    const updated = await dataService.updateCustomer(customer.id, { dabbas_out: nextCount });
    setCustomers((prev) => prev.map((c) => (c.id === customer.id ? updated : c)));
  };

  const handleTogglePause = async (customer) => {
    const nextStatus = customer.status === 'paused' ? 'active' : 'paused';
    const updated = await dataService.updateCustomer(customer.id, { status: nextStatus });
    setCustomers((prev) => prev.map((c) => (c.id === customer.id ? updated : c)));
    showToast(nextStatus === 'paused' ? `Paused ${customer.name}` : `Resumed ${customer.name}`);
  };

  const handleRecordPayment = async (payload) => {
    const saved = await dataService.createPayment(payload);
    setPayments((prev) => [saved, ...prev]);
    showToast(`✓ Recorded ${formatINR(saved.amount)} (${saved.payment_mode.toUpperCase()})`);
  };

  const handleDeletePayment = async (payment) => {
    if (!window.confirm(`Remove payment of ${formatINR(payment.amount)}?`)) return;
    await dataService.deletePayment(payment.id);
    setPayments((prev) => prev.filter((p) => p.id !== payment.id));
    showToast('Payment removed');
  };

  const handleDeleteOrder = async (order) => {
    if (!window.confirm(`Remove this ${order.meal_slot} meal entry?`)) return;
    await dataService.deleteOrder(order.id);
    setOrders((prev) => prev.filter((o) => o.id !== order.id));
    showToast('Meal entry removed');
  };

  const handleAddExpense = async (payload) => {
    try {
      const saved = await dataService.createExpense(payload);
      setExpenses((prev) => [saved, ...prev]);
      showToast(`✓ Added expense (${formatINR(saved.amount)})`);
    } catch (err) {
      showToast(`Error: ${err.message}`);
      throw err;
    }
  };

  const handleDeleteExpense = async (expense) => {
    if (!window.confirm(`Remove expense of ${formatINR(expense.amount)}?`)) return;
    await dataService.deleteExpense(expense.id);
    setExpenses((prev) => prev.filter((e) => e.id !== expense.id));
    showToast('Expense removed');
  };

  const handleSaveSettings = async (patch) => {
    const saved = await dataService.saveSettings(patch);
    setSettings(saved);
    showToast('✓ Settings saved');
  };

  const handleClearDemo = () => {
    const empty = dataService.clearLocalDemoData();
    if (empty) {
      setCustomers([]);
      setOrders([]);
      setPayments([]);
      setExpenses([]);
      showToast('Sample data cleared');
    }
  };

  const handleSignOut = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setCustomers([]);
    setOrders([]);
    setPayments([]);
    setExpenses([]);
  };

  const historyCustomer = useMemo(
    () => customers.find((c) => c.id === historyCustomerId) || null,
    [customers, historyCustomerId]
  );

  if (!authReady) {
    return (
      <div className="min-h-screen bg-stone-100 flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 border-orange-600 border-t-transparent animate-spin" />
      </div>
    );
  }

  if (isSupabaseConfigured && !session) {
    return <LoginScreen />;
  }

  return (
    <div className="min-h-screen bg-stone-100 flex justify-center">
      <div className="w-full max-w-lg min-h-screen bg-stone-50 flex flex-col shadow-xl shadow-stone-300/40 relative">
        {/* Top Header */}
        <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-md border-b border-stone-200/80 px-4 py-3 flex items-center justify-between">
          <div>
            <h1 className="text-base font-extrabold text-stone-900 leading-tight">
              {settings?.business_name || 'Tiffin Khata'}
            </h1>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span
                className={`w-2 h-2 rounded-full ${
                  dataService.isLive ? 'bg-emerald-500' : 'bg-amber-500'
                }`}
              />
              <span className="text-[11px] font-semibold text-stone-500">
                {dataService.isLive ? 'Supabase Connected' : 'Local Preview Mode'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={loadData}
              className="p-2 rounded-xl text-stone-500 hover:bg-stone-100 active:scale-95"
              aria-label="Refresh"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="p-2 rounded-xl text-stone-600 hover:bg-stone-100 active:scale-95"
              aria-label="Settings"
            >
              <Settings className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* Main Scrollable Content */}
        <main className="flex-1 px-4 pt-4 pb-24">
          {!dataService.isLive && (
            <div className="mb-4 bg-white border border-stone-200 rounded-2xl px-3.5 py-2.5 flex items-center gap-2.5 text-xs text-stone-600">
              <Database className="w-4 h-4 text-orange-500 shrink-0" />
              <span>
                Using sample local data. Add <code className="font-mono text-stone-800">.env</code> with
                your Supabase keys to sync live.
              </span>
            </div>
          )}

          {error && (
            <div className="mb-4 bg-red-50 border border-red-200 text-red-700 rounded-2xl p-3.5 text-xs font-semibold">
              {error}
            </div>
          )}

          {loading ? (
            <div className="space-y-3 animate-pulse">
              <div className="h-24 bg-stone-200/70 rounded-2xl" />
              <div className="h-20 bg-stone-200/70 rounded-2xl" />
              <div className="h-20 bg-stone-200/70 rounded-2xl" />
            </div>
          ) : (
            <>
              {activeTab === 'orders' && (
                <OrdersTab
                  dateISO={dateISO}
                  onChangeDate={setDateISO}
                  mealSlot={mealSlot}
                  onChangeSlot={setMealSlot}
                  customers={customers}
                  orders={orders}
                  settings={settings}
                  onMarkStatus={handleMarkStatus}
                  onOpenExtra={(customer, order) => setExtraModal({ customer, order })}
                  onOpenQuickOrder={() => setQuickOrderOpen(true)}
                />
              )}

              {activeTab === 'customers' && (
                <CustomersTab
                  customers={customers}
                  balancesByCustomer={balancesByCustomer}
                  settings={settings}
                  onAddCustomer={() => setCustomerModal({ customer: null })}
                  onEditCustomer={(customer) => setCustomerModal({ customer })}
                  onOpenHistory={(customer) => setHistoryCustomerId(customer.id)}
                  onAdjustDabba={handleAdjustDabba}
                  onTogglePause={handleTogglePause}
                />
              )}

              {activeTab === 'payments' && (
                <PaymentsTab
                  customers={customers}
                  orders={orders}
                  payments={payments}
                  balancesByCustomer={balancesByCustomer}
                  settings={settings}
                  onReceivePayment={(customer, balanceDue) =>
                    setPaymentModal({ customer, balanceDue })
                  }
                  onDeletePayment={handleDeletePayment}
                />
              )}

              {activeTab === 'expenses' && (
                <ExpensesTab
                  orders={orders}
                  expenses={expenses}
                  expensesReady={expensesReady}
                  onAddExpense={() => setExpenseModalOpen(true)}
                  onDeleteExpense={handleDeleteExpense}
                />
              )}
            </>
          )}
        </main>

        {/* Bottom 4-Tab Navigation */}
        <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-lg bg-white/95 backdrop-blur-md border-t border-stone-200/80 z-30 safe-bottom">
          <div className="grid grid-cols-4 h-16">
            {[
              { id: 'orders', label: 'Orders', icon: UtensilsCrossed },
              { id: 'customers', label: 'Customers', icon: Users },
              { id: 'payments', label: 'Payments', icon: IndianRupee, badge: totalPendingCount },
              { id: 'expenses', label: 'Profit', icon: Wallet },
            ].map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`flex flex-col items-center justify-center gap-1 relative transition ${
                    isActive ? 'text-orange-600' : 'text-stone-400 hover:text-stone-600'
                  }`}
                >
                  <div className="relative">
                    <Icon className="w-5 h-5" strokeWidth={isActive ? 2.4 : 2} />
                    {item.badge > 0 && (
                      <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-orange-600 text-white text-[10px] font-bold flex items-center justify-center">
                        {item.badge}
                      </span>
                    )}
                  </div>
                  <span className={`text-[11px] ${isActive ? 'font-bold' : 'font-semibold'}`}>
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>

        {/* Toast Notification */}
        {toast && (
          <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 bg-stone-900 text-white text-xs font-semibold px-4 py-2.5 rounded-full shadow-lg whitespace-nowrap">
            {toast}
          </div>
        )}

        {/* Modals */}
        {customerModal && (
          <CustomerModal
            customer={customerModal.customer}
            defaultRate={settings?.default_rate || 80}
            onSave={handleSaveCustomer}
            onDelete={handleDeleteCustomer}
            onClose={() => setCustomerModal(null)}
          />
        )}

        {quickOrderOpen && (
          <QuickOrderModal
            customers={customers}
            dateISO={dateISO}
            mealSlot={mealSlot}
            defaultRate={settings?.default_rate || 80}
            onSave={handleQuickOrder}
            onClose={() => setQuickOrderOpen(false)}
          />
        )}

        {extraModal && (
          <OrderExtraModal
            customer={extraModal.customer}
            order={extraModal.order}
            mealSlot={mealSlot}
            dateISO={dateISO}
            onSave={handleSaveExtraOrder}
            onClose={() => setExtraModal(null)}
          />
        )}

        {paymentModal && (
          <PaymentModal
            customer={paymentModal.customer}
            balanceDue={paymentModal.balanceDue}
            onSave={handleRecordPayment}
            onClose={() => setPaymentModal(null)}
          />
        )}

        {expenseModalOpen && (
          <ExpenseModal
            onSave={handleAddExpense}
            onClose={() => setExpenseModalOpen(false)}
          />
        )}

        {historyCustomer && (
          <CustomerHistoryDrawer
            customer={historyCustomer}
            stats={balancesByCustomer[historyCustomer.id]}
            orders={orders}
            payments={payments}
            settings={settings}
            onClose={() => setHistoryCustomerId(null)}
            onEdit={(customer) => setCustomerModal({ customer })}
            onReceivePayment={(customer, balanceDue) =>
              setPaymentModal({ customer, balanceDue })
            }
            onDeleteOrder={handleDeleteOrder}
            onDeletePayment={handleDeletePayment}
          />
        )}

        {settingsOpen && (
          <SettingsModal
            settings={settings}
            isLive={dataService.isLive}
            userEmail={session?.user?.email}
            onSave={handleSaveSettings}
            onSignOut={handleSignOut}
            onClearDemo={handleClearDemo}
            onClose={() => setSettingsOpen(false)}
          />
        )}
      </div>
    </div>
  );
}
