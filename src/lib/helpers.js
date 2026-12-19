// Date, currency, and WhatsApp helper utilities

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

export function cleanPhone(phone = '') {
  const digits = String(phone).replace(/\D/g, '');
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

export function buildWhatsAppBillUrl({ customer, balanceDue, recentOrders, settings }) {
  const phone = cleanPhone(customer.phone);
  const biz = settings?.business_name || 'Home Tiffin Service';
  const upi = settings?.upi_id?.trim();

  const deliveredOrders = (recentOrders || [])
    .filter((o) => o.status === 'delivered')
    .slice(0, 12);

  const lines = deliveredOrders.map((o) => {
    const slotLabel = o.meal_slot === 'lunch' ? 'Lunch' : 'Dinner';
    const qtyLabel = o.quantity > 1 ? ` ×${o.quantity}` : '';
    const extraLabel = o.extra_amount > 0 ? ` (+${formatINR(o.extra_amount)}${o.extra_note ? ` ${o.extra_note}` : ''})` : '';
    return `• ${formatShortDate(o.order_date)} (${slotLabel}${qtyLabel})${extraLabel} — ${formatINR(o.total_amount)}`;
  });

  const parts = [
    `*${biz} — Tiffin Bill*`,
    '',
    `Hi ${customer.name} 🙏`,
  ];

  if (lines.length > 0) {
    parts.push('', 'Recent tiffins:', ...lines);
  }

  parts.push(
    '',
    `*Total Balance Due: ${formatINR(balanceDue)}*`
  );

  if (customer.dabbas_out > 0) {
    parts.push(`Steel Dabbas with you: ${customer.dabbas_out}`);
  }

  if (upi) {
    parts.push('', `Pay via UPI: ${upi}`);
  }

  parts.push('', 'Thank you! 🍱');

  const text = encodeURIComponent(parts.join('\n'));
  return phone ? `https://wa.me/${phone}?text=${text}` : `https://wa.me/?text=${text}`;
}

export function buildWhatsAppMenuUrl({ settings, menuText }) {
  const biz = settings?.business_name || 'Home Tiffin Service';
  const msg = `*${biz} — Today's Menu* 🍱\n\n${menuText}\n\nPlease reply before cut-off if skipping or needing extra chapati/tiffin. 🙏`;
  return `https://wa.me/?text=${encodeURIComponent(msg)}`;
}
