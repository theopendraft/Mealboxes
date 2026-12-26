import { useState, useEffect } from 'react';
import { X, Plus, Minus, Clock } from 'lucide-react';
import { formatINR, getTodayISO, formatTime12h, normalizeToTime24 } from '../lib/helpers';
import { EXPENSE_CATEGORIES } from './ExpensesTab';

function ModalShell({ title, subtitle, onClose, children }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-stone-950/45 backdrop-blur-[2px] p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white rounded-t-3xl sm:rounded-2xl shadow-2xl max-h-[90vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between px-5 pt-5 pb-3 border-b border-stone-100">
          <div>
            <h2 className="text-lg font-bold text-stone-900">{title}</h2>
            {subtitle && <p className="text-xs text-stone-500 mt-0.5">{subtitle}</p>}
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
        <div className="p-5 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

export function CustomerModal({ customer, defaultRate = 80, onSave, onDelete, onClose }) {
  const isEdit = Boolean(customer?.id);
  const [form, setForm] = useState({
    name: customer?.name || '',
    phone: customer?.phone || '',
    location: customer?.location || '',
    billing_type: customer?.billing_type || 'weekly',
    meal_rate: customer?.meal_rate ?? defaultRate,
    default_tiffins: customer?.default_tiffins ?? 1,
    preferred_time: normalizeToTime24(customer?.preferred_time || ''),
    opening_balance: customer?.opening_balance ?? 0,
    takes_lunch: customer?.takes_lunch ?? true,
    takes_dinner: customer?.takes_dinner ?? false,
    status: customer?.status || 'active',
    dabbas_out: customer?.dabbas_out ?? 0,
    notes: customer?.notes || '',
  });
  const [saving, setSaving] = useState(false);

  const perMealTotal = Math.max(1, Number(form.default_tiffins || 1)) * Number(form.meal_rate || 0);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setSaving(true);
    try {
      await onSave(form, customer?.id);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalShell
      title={isEdit ? 'Edit Customer' : 'New Customer Profile'}
      subtitle="Default tiffins & rate auto-fill in daily orders and Quick Order"
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-stone-600 mb-1">Customer Name *</label>
          <input
            type="text"
            required
            autoFocus
            placeholder="e.g. Rajesh Sharma"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-100"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">WhatsApp Phone</label>
            <input
              type="tel"
              placeholder="10-digit number"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-100"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">Preferred Time</label>
            <div className="relative">
              <Clock className="w-4 h-4 text-orange-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="time"
                value={form.preferred_time}
                onChange={(e) => setForm({ ...form, preferred_time: e.target.value })}
                onClick={(e) => e.currentTarget.showPicker?.()}
                className="w-full rounded-xl border border-stone-200 pl-9 pr-2.5 py-2.5 text-sm bg-white cursor-pointer focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-100"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 -mt-1.5">
          {['12:30', '13:00', '13:30', '19:30', '20:00', '20:30'].map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setForm({ ...form, preferred_time: t })}
              className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition ${
                form.preferred_time === t
                  ? 'bg-orange-600 text-white'
                  : 'bg-stone-100 text-stone-600 hover:bg-orange-50 hover:text-orange-700'
              }`}
            >
              {formatTime12h(t)}
            </button>
          ))}
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-600 mb-1">Location / Workplace</label>
          <input
            type="text"
            placeholder="e.g. SBI Branch, Main Market, PG"
            value={form.location}
            onChange={(e) => setForm({ ...form, location: e.target.value })}
            className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-100"
          />
        </div>

        {/* Default Tiffins + Rate / Tiffin */}
        <div className="p-3.5 rounded-2xl bg-orange-50/60 border border-orange-200/80 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-orange-900 mb-1">
                Default Tiffins / Meal
              </label>
              <div className="flex items-center bg-white border border-orange-200 rounded-xl overflow-hidden">
                <button
                  type="button"
                  onClick={() =>
                    setForm({ ...form, default_tiffins: Math.max(1, Number(form.default_tiffins || 1) - 1) })
                  }
                  className="px-3 py-2 text-stone-600 hover:bg-stone-100"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="flex-1 text-center text-sm font-extrabold text-stone-900">
                  {form.default_tiffins}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setForm({ ...form, default_tiffins: Number(form.default_tiffins || 1) + 1 })
                  }
                  className="px-3 py-2 text-orange-600 hover:bg-orange-50"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-orange-900 mb-1">
                Rate / Tiffin (₹)
              </label>
              <input
                type="number"
                min="0"
                required
                value={form.meal_rate}
                onChange={(e) => setForm({ ...form, meal_rate: e.target.value })}
                className="w-full bg-white rounded-xl border border-orange-200 px-3 py-2 text-sm font-bold focus:border-orange-500 focus:outline-none"
              />
            </div>
          </div>

          <p className="text-[11px] font-semibold text-orange-800">
            Default meal bill: <strong>{form.default_tiffins} × {formatINR(form.meal_rate)} = {formatINR(perMealTotal)}</strong> (editable per day)
          </p>
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-600 mb-1.5">Customer Type</label>
          <div className="grid grid-cols-2 gap-2">
            {[
              { id: 'weekly', label: 'Regular (Weekly)' },
              { id: 'per_meal', label: 'Occasional (Per Meal)' },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setForm({ ...form, billing_type: opt.id })}
                className={`py-2.5 px-3 rounded-xl text-xs font-bold border transition ${
                  form.billing_type === opt.id
                    ? 'bg-orange-50 border-orange-500 text-orange-700'
                    : 'bg-white border-stone-200 text-stone-600 hover:bg-stone-50'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-600 mb-1.5">Regular Meal Slots</label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setForm({ ...form, takes_lunch: !form.takes_lunch })}
              className={`py-2.5 px-3 rounded-xl text-sm font-semibold border transition ${
                form.takes_lunch
                  ? 'bg-amber-50 border-amber-500 text-amber-800'
                  : 'bg-white border-stone-200 text-stone-500'
              }`}
            >
              {form.takes_lunch ? '✓ Lunch' : 'Lunch'}
            </button>
            <button
              type="button"
              onClick={() => setForm({ ...form, takes_dinner: !form.takes_dinner })}
              className={`py-2.5 px-3 rounded-xl text-sm font-semibold border transition ${
                form.takes_dinner
                  ? 'bg-indigo-50 border-indigo-500 text-indigo-800'
                  : 'bg-white border-stone-200 text-stone-500'
              }`}
            >
              {form.takes_dinner ? '✓ Dinner' : 'Dinner'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">
              Previous / Opening Due (₹)
            </label>
            <input
              type="number"
              min="0"
              placeholder="0"
              value={form.opening_balance}
              onChange={(e) => setForm({ ...form, opening_balance: e.target.value })}
              className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm focus:border-orange-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">Status</label>
            <select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
              className="w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm bg-white focus:border-orange-500 focus:outline-none"
            >
              <option value="active">Active</option>
              <option value="paused">Paused</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-600 mb-1">Notes (optional)</label>
          <input
            type="text"
            placeholder="e.g. Mon–Fri only, less oil"
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm focus:border-orange-500 focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2 pt-2">
          {isEdit && onDelete && (
            <button
              type="button"
              onClick={() => onDelete(customer)}
              className="px-4 py-3 rounded-xl text-sm font-semibold text-red-600 bg-red-50 hover:bg-red-100"
            >
              Delete
            </button>
          )}
          <button
            type="submit"
            disabled={saving}
            className="flex-1 py-3 rounded-xl text-sm font-bold text-white bg-orange-600 hover:bg-orange-700 active:scale-[0.99] transition disabled:opacity-50"
          >
            {saving ? 'Saving...' : isEdit ? 'Save Changes' : 'Create Customer'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

export function QuickOrderModal({
  customers,
  dateISO,
  mealSlot,
  defaultRate = 80,
  onSave,
  onClose,
}) {
  const [mode, setMode] = useState(customers.length > 0 ? 'existing' : 'new');
  const [customerId, setCustomerId] = useState(customers[0]?.id || '');
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newLocation, setNewLocation] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [unitPrice, setUnitPrice] = useState(defaultRate);
  const [extraAmount, setExtraAmount] = useState(0);
  const [extraNote, setExtraNote] = useState('');
  const [paidNow, setPaidNow] = useState(true);
  const [paymentMode, setPaymentMode] = useState('cash');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (mode === 'existing' && customerId) {
      const c = customers.find((x) => x.id === customerId);
      if (c) {
        setUnitPrice(c.meal_rate);
        setQuantity(Math.max(1, Number(c.default_tiffins || 1)));
      }
    }
  }, [mode, customerId, customers]);

  const total = Number(quantity || 1) * Number(unitPrice || 0) + Number(extraAmount || 0);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (mode === 'existing' && !customerId) return;
    if (mode === 'new' && !newName.trim()) return;
    setSaving(true);
    try {
      await onSave({
        mode,
        customerId,
        newCustomer: {
          name: newName.trim(),
          phone: newPhone.trim(),
          location: newLocation.trim(),
          billing_type: 'per_meal',
          meal_rate: Number(unitPrice || defaultRate),
          default_tiffins: Math.max(1, Number(quantity || 1)),
          takes_lunch: false,
          takes_dinner: false,
          status: 'active',
          dabbas_out: Math.max(1, Number(quantity || 1)),
        },
        order: {
          order_date: dateISO,
          meal_slot: mealSlot,
          quantity: Number(quantity || 1),
          unit_price: Number(unitPrice || 0),
          extra_amount: Number(extraAmount || 0),
          extra_note: extraNote.trim(),
          status: 'delivered',
        },
        paidNow,
        paymentMode,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalShell
      title={`Quick ${mealSlot === 'lunch' ? 'Lunch' : 'Dinner'} Order`}
      subtitle="For one-time buyers, hospital orders, or extra tiffins"
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-2 p-1 bg-stone-100 rounded-xl">
          <button
            type="button"
            onClick={() => setMode('existing')}
            className={`py-2 rounded-lg text-xs font-bold transition ${
              mode === 'existing' ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-500'
            }`}
          >
            Existing Customer
          </button>
          <button
            type="button"
            onClick={() => setMode('new')}
            className={`py-2 rounded-lg text-xs font-bold transition ${
              mode === 'new' ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-500'
            }`}
          >
            New Occasional Buyer
          </button>
        </div>

        {mode === 'existing' ? (
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">Select Customer</label>
            <select
              value={customerId}
              onChange={(e) => setCustomerId(e.target.value)}
              className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm bg-white focus:border-orange-500 focus:outline-none"
            >
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} {c.location ? `(${c.location})` : ''} — {c.default_tiffins || 1}×{formatINR(c.meal_rate)}
                </option>
              ))}
            </select>
          </div>
        ) : (
          <div className="space-y-3">
            <input
              type="text"
              required
              autoFocus
              placeholder="Buyer Name *"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm focus:border-orange-500 focus:outline-none"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="tel"
                placeholder="Phone (optional)"
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
                className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm focus:border-orange-500 focus:outline-none"
              />
              <input
                type="text"
                placeholder="Place / Ward"
                value={newLocation}
                onChange={(e) => setNewLocation(e.target.value)}
                className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm focus:border-orange-500 focus:outline-none"
              />
            </div>
          </div>
        )}

        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">Tiffins</label>
            <div className="flex items-center border border-stone-200 rounded-xl overflow-hidden">
              <button
                type="button"
                onClick={() => setQuantity(Math.max(1, Number(quantity) - 1))}
                className="px-2.5 py-2.5 text-stone-600 hover:bg-stone-100"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="flex-1 text-center text-sm font-bold">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity(Number(quantity) + 1)}
                className="px-2.5 py-2.5 text-stone-600 hover:bg-stone-100"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">Rate (₹)</label>
            <input
              type="number"
              min="0"
              value={unitPrice}
              onChange={(e) => setUnitPrice(e.target.value)}
              className="w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm focus:border-orange-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">Extra (₹)</label>
            <input
              type="number"
              min="0"
              value={extraAmount}
              onChange={(e) => setExtraAmount(e.target.value)}
              className="w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm focus:border-orange-500 focus:outline-none"
            />
          </div>
        </div>

        <input
          type="text"
          placeholder="Extra note (optional, e.g. +2 chapati, curd)"
          value={extraNote}
          onChange={(e) => setExtraNote(e.target.value)}
          className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm focus:border-orange-500 focus:outline-none"
        />

        <div className="p-3.5 rounded-2xl bg-stone-50 border border-stone-200/80 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-stone-700">Paid immediately?</span>
            <button
              type="button"
              onClick={() => setPaidNow(!paidNow)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                paidNow ? 'bg-emerald-600 text-white' : 'bg-stone-200 text-stone-600'
              }`}
            >
              {paidNow ? 'Yes — Paid Now' : 'No — Add to Khata'}
            </button>
          </div>
          {paidNow && (
            <div className="grid grid-cols-2 gap-2">
              {['cash', 'upi'].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setPaymentMode(m)}
                  className={`py-2 rounded-xl text-xs font-bold uppercase border ${
                    paymentMode === m
                      ? 'bg-emerald-50 border-emerald-500 text-emerald-700'
                      : 'bg-white border-stone-200 text-stone-500'
                  }`}
                >
                  {m === 'cash' ? '💵 Cash' : '📱 UPI'}
                </button>
              ))}
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full py-3.5 rounded-xl text-sm font-bold text-white bg-orange-600 hover:bg-orange-700 active:scale-[0.99] transition disabled:opacity-50"
        >
          {saving ? 'Saving...' : `Save Order · ${formatINR(total)}`}
        </button>
      </form>
    </ModalShell>
  );
}

export function OrderExtraModal({ customer, order, mealSlot, dateISO, onSave, onClose }) {
  const [quantity, setQuantity] = useState(order?.quantity || customer.default_tiffins || 1);
  const [unitPrice, setUnitPrice] = useState(order?.unit_price ?? customer.meal_rate);
  const [extraAmount, setExtraAmount] = useState(order?.extra_amount || 0);
  const [extraNote, setExtraNote] = useState(order?.extra_note || '');
  const [saving, setSaving] = useState(false);

  const total = Number(quantity || 1) * Number(unitPrice || 0) + Number(extraAmount || 0);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave({
        customer_id: customer.id,
        order_date: dateISO,
        meal_slot: mealSlot,
        quantity: Number(quantity || 1),
        unit_price: Number(unitPrice || 0),
        extra_amount: Number(extraAmount || 0),
        extra_note: extraNote.trim(),
        status: 'delivered',
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalShell
      title={customer.name}
      subtitle={`Customize ${mealSlot === 'lunch' ? 'Lunch' : 'Dinner'} quantity or add-ons`}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">Tiffin Boxes</label>
            <div className="flex items-center border border-stone-200 rounded-xl overflow-hidden">
              <button
                type="button"
                onClick={() => setQuantity(Math.max(1, Number(quantity) - 1))}
                className="px-3.5 py-2.5 text-stone-600 hover:bg-stone-100"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="flex-1 text-center text-base font-bold">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity(Number(quantity) + 1)}
                className="px-3.5 py-2.5 text-stone-600 hover:bg-stone-100"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">Rate / Box (₹)</label>
            <input
              type="number"
              min="0"
              value={unitPrice}
              onChange={(e) => setUnitPrice(e.target.value)}
              className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm focus:border-orange-500 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-600 mb-1.5">Quick Add-ons</label>
          <div className="flex flex-wrap gap-2">
            {[
              { label: '+2 Chapati (₹10)', amt: 10, note: '+2 chapati' },
              { label: '+Curd (₹15)', amt: 15, note: '+curd' },
              { label: '+Extra Sabji (₹20)', amt: 20, note: '+extra sabji' },
              { label: 'Reset Extra', amt: 0, note: '' },
            ].map((chip) => (
              <button
                key={chip.label}
                type="button"
                onClick={() => {
                  if (chip.amt === 0) {
                    setExtraAmount(0);
                    setExtraNote('');
                  } else {
                    setExtraAmount(Number(extraAmount || 0) + chip.amt);
                    setExtraNote((prev) => (prev ? `${prev}, ${chip.note}` : chip.note));
                  }
                }}
                className="px-3 py-1.5 rounded-full text-xs font-semibold bg-stone-100 text-stone-700 hover:bg-orange-100 hover:text-orange-800 transition"
              >
                {chip.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">Extra Amount (₹)</label>
            <input
              type="number"
              min="0"
              value={extraAmount}
              onChange={(e) => setExtraAmount(e.target.value)}
              className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm focus:border-orange-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">Note</label>
            <input
              type="text"
              placeholder="+2 chapati"
              value={extraNote}
              onChange={(e) => setExtraNote(e.target.value)}
              className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm focus:border-orange-500 focus:outline-none"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full py-3.5 rounded-xl text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 transition disabled:opacity-50"
        >
          {saving ? 'Saving...' : `Mark Delivered · ${formatINR(total)}`}
        </button>
      </form>
    </ModalShell>
  );
}

export function PaymentModal({ customer, balanceDue, onSave, onClose }) {
  const [amount, setAmount] = useState(balanceDue > 0 ? String(balanceDue) : '');
  const [paymentMode, setPaymentMode] = useState('upi');
  const [paymentDate, setPaymentDate] = useState(getTodayISO());
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!Number(amount) || Number(amount) <= 0) return;
    setSaving(true);
    try {
      await onSave({
        customer_id: customer.id,
        amount: Number(amount),
        payment_mode: paymentMode,
        payment_date: paymentDate,
        note: note.trim(),
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalShell
      title={`Receive Payment`}
      subtitle={`${customer.name} · Current Due: ${formatINR(balanceDue)}`}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-stone-600 mb-1">Amount Received (₹) *</label>
          <input
            type="number"
            min="1"
            step="1"
            required
            autoFocus
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="w-full rounded-xl border border-stone-200 px-4 py-3 text-xl font-bold text-stone-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-100"
          />
          {balanceDue > 0 && Number(amount) !== balanceDue && (
            <button
              type="button"
              onClick={() => setAmount(String(balanceDue))}
              className="mt-1.5 text-xs font-semibold text-orange-600 hover:underline"
            >
              Fill full due ({formatINR(balanceDue)})
            </button>
          )}
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-600 mb-1.5">Payment Mode</label>
          <div className="grid grid-cols-2 gap-2">
            {[
              { id: 'upi', label: '📱 UPI / GPay / PhonePe' },
              { id: 'cash', label: '💵 Cash' },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setPaymentMode(opt.id)}
                className={`py-3 px-3 rounded-xl text-sm font-semibold border transition ${
                  paymentMode === opt.id
                    ? 'bg-emerald-50 border-emerald-500 text-emerald-800'
                    : 'bg-white border-stone-200 text-stone-600'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">Date</label>
            <input
              type="date"
              value={paymentDate}
              onChange={(e) => setPaymentDate(e.target.value)}
              onClick={(e) => e.currentTarget.showPicker?.()}
              className="w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm bg-white cursor-pointer focus:border-emerald-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">Note (optional)</label>
            <input
              type="text"
              placeholder="Weekly settlement"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full py-3.5 rounded-xl text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] transition disabled:opacity-50"
        >
          {saving ? 'Recording...' : `Record ${formatINR(amount || 0)} Paid`}
        </button>
      </form>
    </ModalShell>
  );
}

export function SettingsModal({ settings, isLive, userEmail, onSave, onSignOut, onClearDemo, onClose }) {
  const [form, setForm] = useState({
    business_name: settings?.business_name || 'Home Tiffin Service',
    owner_phone: settings?.owner_phone || '',
    upi_id: settings?.upi_id || '',
    default_rate: settings?.default_rate ?? 80,
    default_chapatis: settings?.default_chapatis ?? 5,
    total_dabbas: settings?.total_dabbas ?? 15,
  });
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave({
        ...form,
        default_rate: Number(form.default_rate || 80),
        default_chapatis: Number(form.default_chapatis || 5),
        total_dabbas: Number(form.total_dabbas || 15),
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalShell
      title="Tiffin Settings"
      subtitle={isLive ? 'Connected to Supabase' : 'Local Demo Mode (add .env to sync with Supabase)'}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-stone-600 mb-1">Business Name</label>
          <input
            type="text"
            required
            value={form.business_name}
            onChange={(e) => setForm({ ...form, business_name: e.target.value })}
            className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm focus:border-orange-500 focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">Your UPI ID</label>
            <input
              type="text"
              placeholder="name@ybl"
              value={form.upi_id}
              onChange={(e) => setForm({ ...form, upi_id: e.target.value })}
              className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm focus:border-orange-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">Your Phone</label>
            <input
              type="tel"
              placeholder="9876543210"
              value={form.owner_phone}
              onChange={(e) => setForm({ ...form, owner_phone: e.target.value })}
              className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm focus:border-orange-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">Default ₹</label>
            <input
              type="number"
              min="0"
              value={form.default_rate}
              onChange={(e) => setForm({ ...form, default_rate: e.target.value })}
              className="w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm focus:border-orange-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">Chapatis</label>
            <input
              type="number"
              min="1"
              value={form.default_chapatis}
              onChange={(e) => setForm({ ...form, default_chapatis: e.target.value })}
              className="w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm focus:border-orange-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">Total Dabbas</label>
            <input
              type="number"
              min="1"
              value={form.total_dabbas}
              onChange={(e) => setForm({ ...form, total_dabbas: e.target.value })}
              className="w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm focus:border-orange-500 focus:outline-none"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full py-3 rounded-xl text-sm font-bold text-white bg-orange-600 hover:bg-orange-700 transition"
        >
          {saving ? 'Saving...' : 'Save Settings'}
        </button>

        {isLive && onSignOut && (
          <div className="pt-3 border-t border-stone-100 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-stone-400">Signed in as</p>
              <p className="text-xs font-bold text-stone-700 truncate">{userEmail}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                onSignOut();
                onClose();
              }}
              className="px-3.5 py-2 rounded-xl text-xs font-bold text-red-600 bg-red-50 hover:bg-red-100 shrink-0"
            >
              Sign Out
            </button>
          </div>
        )}

        {!isLive && onClearDemo && (
          <div className="pt-3 border-t border-stone-100">
            <button
              type="button"
              onClick={() => {
                onClearDemo();
                onClose();
              }}
              className="w-full py-2.5 rounded-xl text-xs font-semibold text-stone-500 bg-stone-100 hover:bg-red-50 hover:text-red-600 transition"
            >
              Clear Sample Data & Start Empty
            </button>
          </div>
        )}
      </form>
    </ModalShell>
  );
}

export function ExpenseModal({ onSave, onClose }) {
  const [category, setCategory] = useState('vegetables');
  const [amount, setAmount] = useState('');
  const [expenseDate, setExpenseDate] = useState(getTodayISO());
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!Number(amount) || Number(amount) <= 0) return;
    setSaving(true);
    try {
      await onSave({
        category,
        amount: Number(amount),
        expense_date: expenseDate,
        note: note.trim(),
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalShell
      title="Add Daily Expense"
      subtitle="Track veggies, groceries, gas, or delivery spend"
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-stone-600 mb-1.5">Category</label>
          <div className="grid grid-cols-3 gap-2">
            {EXPENSE_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                className={`py-2.5 px-2 rounded-xl text-xs font-bold border transition flex flex-col items-center gap-1 ${
                  category === cat.id
                    ? 'bg-orange-50 border-orange-500 text-orange-800'
                    : 'bg-white border-stone-200 text-stone-600 hover:bg-stone-50'
                }`}
              >
                <span className="text-base">{cat.emoji}</span>
                <span>{cat.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">Amount (₹) *</label>
            <input
              type="number"
              min="1"
              step="1"
              required
              autoFocus
              placeholder="e.g. 250"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-base font-bold focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-100"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">Date</label>
            <input
              type="date"
              value={expenseDate}
              onChange={(e) => setExpenseDate(e.target.value)}
              onClick={(e) => e.currentTarget.showPicker?.()}
              className="w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm bg-white cursor-pointer focus:border-orange-500 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-600 mb-1">Note (optional)</label>
          <input
            type="text"
            placeholder="e.g. Morning mandi sabji, 10kg atta"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm focus:border-orange-500 focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full py-3.5 rounded-xl text-sm font-bold text-white bg-orange-600 hover:bg-orange-700 active:scale-[0.99] transition disabled:opacity-50"
        >
          {saving ? 'Saving...' : `Save Expense · ${formatINR(amount || 0)}`}
        </button>
      </form>
    </ModalShell>
  );
}

export function PastOrderModal({ customer, onSave, onClose }) {
  const [orderDate, setOrderDate] = useState(getTodayISO());
  const [mealSlot, setMealSlot] = useState('lunch');
  const [quantity, setQuantity] = useState(Math.max(1, Number(customer.default_tiffins || 1)));
  const [unitPrice, setUnitPrice] = useState(customer.meal_rate);
  const [extraAmount, setExtraAmount] = useState(0);
  const [extraNote, setExtraNote] = useState('');
  const [paidNow, setPaidNow] = useState(false);
  const [paymentMode, setPaymentMode] = useState('cash');
  const [saving, setSaving] = useState(false);

  const total = Number(quantity || 1) * Number(unitPrice || 0) + Number(extraAmount || 0);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave({
        customer,
        order: {
          customer_id: customer.id,
          order_date: orderDate,
          meal_slot: mealSlot,
          quantity: Number(quantity || 1),
          unit_price: Number(unitPrice || 0),
          extra_amount: Number(extraAmount || 0),
          extra_note: extraNote.trim(),
          status: 'delivered',
        },
        paidNow,
        paymentMode,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalShell
      title={`Add Order — ${customer.name}`}
      subtitle="Add a past date or today's Lunch/Dinner directly to their register"
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">Date *</label>
            <input
              type="date"
              required
              value={orderDate}
              onChange={(e) => setOrderDate(e.target.value)}
              onClick={(e) => e.currentTarget.showPicker?.()}
              className="w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm bg-white cursor-pointer focus:border-orange-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">Meal Slot</label>
            <div className="grid grid-cols-2 gap-1 p-1 bg-stone-100 rounded-xl">
              {['lunch', 'dinner'].map((slot) => (
                <button
                  key={slot}
                  type="button"
                  onClick={() => setMealSlot(slot)}
                  className={`py-1.5 rounded-lg text-xs font-bold capitalize transition ${
                    mealSlot === slot ? 'bg-white text-orange-600 shadow-sm' : 'text-stone-500'
                  }`}
                >
                  {slot}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">Tiffins</label>
            <div className="flex items-center border border-stone-200 rounded-xl overflow-hidden">
              <button
                type="button"
                onClick={() => setQuantity(Math.max(1, Number(quantity) - 1))}
                className="px-2.5 py-2.5 text-stone-600 hover:bg-stone-100"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="flex-1 text-center text-sm font-bold">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity(Number(quantity) + 1)}
                className="px-2.5 py-2.5 text-stone-600 hover:bg-stone-100"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">Rate (₹)</label>
            <input
              type="number"
              min="0"
              value={unitPrice}
              onChange={(e) => setUnitPrice(e.target.value)}
              className="w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm focus:border-orange-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-600 mb-1">Extra (₹)</label>
            <input
              type="number"
              min="0"
              value={extraAmount}
              onChange={(e) => setExtraAmount(e.target.value)}
              className="w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm focus:border-orange-500 focus:outline-none"
            />
          </div>
        </div>

        <input
          type="text"
          placeholder="Extra note (optional, e.g. +2 roti)"
          value={extraNote}
          onChange={(e) => setExtraNote(e.target.value)}
          className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm focus:border-orange-500 focus:outline-none"
        />

        <div className="p-3.5 rounded-2xl bg-stone-50 border border-stone-200/80 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-stone-700">Already paid?</span>
            <button
              type="button"
              onClick={() => setPaidNow(!paidNow)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                paidNow ? 'bg-emerald-600 text-white' : 'bg-stone-200 text-stone-600'
              }`}
            >
              {paidNow ? 'Yes — Paid' : 'No — Keep Unpaid'}
            </button>
          </div>
          {paidNow && (
            <div className="grid grid-cols-2 gap-2">
              {['cash', 'upi'].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setPaymentMode(m)}
                  className={`py-2 rounded-xl text-xs font-bold uppercase border ${
                    paymentMode === m
                      ? 'bg-emerald-50 border-emerald-500 text-emerald-700'
                      : 'bg-white border-stone-200 text-stone-500'
                  }`}
                >
                  {m === 'cash' ? '💵 Cash' : '📱 UPI'}
                </button>
              ))}
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full py-3.5 rounded-xl text-sm font-bold text-white bg-orange-600 hover:bg-orange-700 transition disabled:opacity-50"
        >
          {saving ? 'Saving...' : `Save Order · ${formatINR(total)}`}
        </button>
      </form>
    </ModalShell>
  );
}
