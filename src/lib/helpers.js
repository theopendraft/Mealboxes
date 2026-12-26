// Date, currency, FIFO ledger, and WhatsApp helper utilities

export function getTodayISO() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function shiftDateISO(isoDate, deltaDays) {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, m - 1, d + deltaDays);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

export function formatReadableDate(isoDate) {
  const today = getTodayISO();
  const yesterday = shiftDateISO(today, -1);
  const tomorrow = shiftDateISO(today, 1);
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const short = dt.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
  if (isoDate === today) return `Today, ${short}`;
  if (isoDate === yesterday) return `Yesterday, ${short}`;
  if (isoDate === tomorrow) return `Tomorrow, ${short}`;
  return short;
}

export function formatShortDate(isoDate) {
  if (!isoDate) return '';
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export function formatTime12h(timeStr) {
  if (!timeStr) return '';
  const match = String(timeStr).trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return timeStr; // already formatted like "12:30 PM"
  let h = Number(match[1]);
  const m = match[2];
  const suffix = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${h}:${m} ${suffix}`;
}

export function normalizeToTime24(timeStr) {
  if (!timeStr) return '';
  const s = String(timeStr).trim();
  if (/^\d{2}:\d{2}$/.test(s)) return s;
  const match = s.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return '';
  let h = Number(match[1]);
  const m = match[2];
  const mer = match[3].toUpperCase();
  if (mer === 'PM' && h < 12) h += 12;
  if (mer === 'AM' && h === 12) h = 0;
  return `${String(h).padStart(2, '0')}:${m}`;
}

export function formatINR(amount) {
  const num = Number(amount || 0);
  return `₹${num.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
}

export function getDefaultMealSlot() {
  const hour = new Date().getHours();
  return hour >= 15 ? 'dinner' : 'lunch';
}

export function getStartOfWeekISO() {
  const d = new Date();
  const day = d.getDay(); // 0=Sun, 1=Mon
  const diff = day === 0 ? 6 : day - 1;
  d.setDate(d.getDate() - diff);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function getStartOfMonthISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
}

export function isSaturdayToday() {
  return new Date().getDay() === 6;
}

export function cleanPhone(phone = '') {
  const digits = String(phone).replace(/\D/g, '');
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

/**
 * Computes overall khata ledger & FIFO oldest-first paid/unpaid status for every customer.
 * Opening balance is settled first, then delivered orders chronologically (oldest -> newest).
 */
export function computeAllLedgers(customers, orders, payments) {
  const ordersByCust = new Map();
  const paymentsByCust = new Map();

  orders.forEach((o) => {
    if (!ordersByCust.has(o.customer_id)) ordersByCust.set(o.customer_id, []);
    ordersByCust.get(o.customer_id).push(o);
  });

  payments.forEach((p) => {
    if (!paymentsByCust.has(p.customer_id)) paymentsByCust.set(p.customer_id, []);
    paymentsByCust.get(p.customer_id).push(p);
  });

  const ledgers = {};

  customers.forEach((c) => {
    const custOrders = ordersByCust.get(c.id) || [];
    const custPayments = paymentsByCust.get(c.id) || [];

    const openingBalance = Math.max(0, Number(c.opening_balance || 0));
    const totalPaid = custPayments.reduce((s, p) => s + Number(p.amount || 0), 0);

    // Sort delivered orders oldest-first (date asc, lunch before dinner)
    const deliveredSorted = custOrders
      .filter((o) => o.status === 'delivered')
      .sort((a, b) => {
        if (a.order_date !== b.order_date) return a.order_date.localeCompare(b.order_date);
        const sa = a.meal_slot === 'lunch' ? 0 : 1;
        const sb = b.meal_slot === 'lunch' ? 0 : 1;
        return sa - sb;
      });

    const ordersTotal = deliveredSorted.reduce((s, o) => s + Number(o.total_amount || 0), 0);
    const deliveredCount = deliveredSorted.reduce((s, o) => s + Number(o.quantity || 1), 0);
    const totalBilled = openingBalance + ordersTotal;
    const due = Math.max(0, totalBilled - totalPaid);
    const advance = Math.max(0, totalPaid - totalBilled);

    let remainingPaid = totalPaid;

    // 1. Apply payments to opening/previous balance first
    const openingPaid = Math.min(openingBalance, remainingPaid);
    const openingUnpaid = Math.max(0, openingBalance - openingPaid);
    remainingPaid = Math.max(0, remainingPaid - openingPaid);

    // 2. Apply remaining payments oldest-first to delivered orders
    const orderPaymentMap = {};
    const unpaidOrders = [];

    deliveredSorted.forEach((o) => {
      const amt = Number(o.total_amount || 0);
      if (remainingPaid >= amt) {
        orderPaymentMap[o.id] = { status: 'paid', paidAmount: amt, unpaidAmount: 0 };
        remainingPaid -= amt;
      } else if (remainingPaid > 0) {
        const unpaidAmt = amt - remainingPaid;
        orderPaymentMap[o.id] = { status: 'partial', paidAmount: remainingPaid, unpaidAmount: unpaidAmt };
        unpaidOrders.push({ ...o, unpaidAmount: unpaidAmt, paymentStatus: 'partial' });
        remainingPaid = 0;
      } else {
        orderPaymentMap[o.id] = { status: 'unpaid', paidAmount: 0, unpaidAmount: amt };
        unpaidOrders.push({ ...o, unpaidAmount: amt, paymentStatus: 'unpaid' });
      }
    });

    ledgers[c.id] = {
      openingBalance,
      openingUnpaid,
      ordersTotal,
      totalBilled,
      totalPaid,
      due,
      advance,
      deliveredCount,
      unpaidOrdersCount: unpaidOrders.length,
      unpaidOrders,
      orderPaymentMap,
    };
  });

  return ledgers;
}

export function buildWhatsAppDueUrl({ customer, ledger, settings, isSaturday = false }) {
  const phone = cleanPhone(customer.phone);
  const biz = settings?.business_name || 'Home Tiffin Service';
  const upi = settings?.upi_id?.trim();

  const header = isSaturday
    ? `*${biz} — Saturday Weekly Bill* 🍱`
    : `*${biz} — Tiffin Bill Statement* 🍱`;

  const parts = [header, '', `Hi ${customer.name} 🙏`];

  if (ledger?.openingUnpaid > 0) {
    parts.push('', `• Previous Pending Due — ${formatINR(ledger.openingUnpaid)}`);
  }

  const unpaidList = (ledger?.unpaidOrders || []).slice(-14);
  if (unpaidList.length > 0) {
    parts.push('', 'Unpaid Tiffins:');
    unpaidList.forEach((o) => {
      const slotLabel = o.meal_slot === 'lunch' ? 'Lunch' : 'Dinner';
      const qtyLabel = o.quantity > 1 ? ` ×${o.quantity}` : '';
      const extraLabel =
        o.extra_amount > 0
          ? ` (+${formatINR(o.extra_amount)}${o.extra_note ? ` ${o.extra_note}` : ''})`
          : '';
      const partialNote = o.paymentStatus === 'partial' ? ' (bal)' : '';
      parts.push(
        `• ${formatShortDate(o.order_date)} (${slotLabel}${qtyLabel})${extraLabel} — ${formatINR(
          o.unpaidAmount
        )}${partialNote}`
      );
    });
  }

  parts.push('', `*Total Balance Due: ${formatINR(ledger?.due || 0)}*`);

  if (upi) {
    parts.push('', `Pay via UPI: ${upi}`);
  }

  parts.push('', 'Please clear the due at your convenience. Thank you! 🙏');

  const text = encodeURIComponent(parts.join('\n'));
  return phone ? `https://wa.me/${phone}?text=${text}` : `https://wa.me/?text=${text}`;
}

export function buildWhatsAppPaymentConfirmUrl({
  customer,
  amountPaid,
  paymentMode,
  remainingDue,
  settings,
}) {
  const phone = cleanPhone(customer.phone);
  const biz = settings?.business_name || 'Home Tiffin Service';
  const modeLabel = paymentMode === 'cash' ? 'Cash' : 'UPI';

  const parts = [
    `*${biz} — Payment Received* ✅`,
    '',
    `Hi ${customer.name} 🙏`,
    `We have received *${formatINR(amountPaid)}* via ${modeLabel}.`,
    '',
    remainingDue > 0
      ? `Remaining Balance Due: *${formatINR(remainingDue)}*`
      : `Your account balance is now *₹0 (All Settled)*!`,
    '',
    'Thank you for ordering with us! 🍱',
  ];

  const text = encodeURIComponent(parts.join('\n'));
  return phone ? `https://wa.me/${phone}?text=${text}` : `https://wa.me/?text=${text}`;
}
