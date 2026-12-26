import { supabase, isSupabaseConfigured } from './supabase';
import { getTodayISO, shiftDateISO } from './helpers';

const STORAGE_KEY = 'tiffin_khata_local_v1';

function createId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  return `id_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

function createSeedData() {
  const today = getTodayISO();
  const yesterday = shiftDateISO(today, -1);
  const twoDaysAgo = shiftDateISO(today, -2);

  const c1 = createId();
  const c2 = createId();
  const c3 = createId();
  const c4 = createId();

  return {
    settings: {
      id: 1,
      business_name: 'Home Tiffin Service',
      owner_phone: '',
      upi_id: '',
      default_rate: 80,
      default_chapatis: 5,
      total_dabbas: 15,
    },
    customers: [
      {
        id: c1,
        name: 'Rajesh Sharma',
        phone: '9876543210',
        location: 'SBI Main Branch',
        billing_type: 'weekly',
        meal_rate: 80,
        default_tiffins: 2,
        preferred_time: '12:30 PM',
        opening_balance: 320,
        takes_lunch: true,
        takes_dinner: true,
        status: 'active',
        dabbas_out: 2,
        notes: 'Stays Mon–Fri',
        created_at: new Date().toISOString(),
      },
      {
        id: c2,
        name: 'Amit Verma',
        phone: '9823456781',
        location: 'Bank of Baroda',
        billing_type: 'weekly',
        meal_rate: 80,
        default_tiffins: 1,
        preferred_time: '1:00 PM',
        opening_balance: 0,
        takes_lunch: true,
        takes_dinner: false,
        status: 'active',
        dabbas_out: 1,
        notes: 'Lunch only at branch',
        created_at: new Date().toISOString(),
      },
      {
        id: c3,
        name: 'Suresh Gupta',
        phone: '9711223344',
        location: 'Gupta Medical Store',
        billing_type: 'weekly',
        meal_rate: 80,
        default_tiffins: 1,
        preferred_time: '1:15 PM / 8:00 PM',
        opening_balance: 160,
        takes_lunch: true,
        takes_dinner: true,
        status: 'active',
        dabbas_out: 1,
        notes: 'Shop worker',
        created_at: new Date().toISOString(),
      },
      {
        id: c4,
        name: 'Vikas Yadav',
        phone: '9898112233',
        location: 'City Hospital Ward 2',
        billing_type: 'per_meal',
        meal_rate: 90,
        default_tiffins: 1,
        preferred_time: '7:30 PM',
        opening_balance: 0,
        takes_lunch: false,
        takes_dinner: false,
        status: 'active',
        dabbas_out: 1,
        notes: 'Occasional buyer',
        created_at: new Date().toISOString(),
      },
    ],
    orders: [
      {
        id: createId(),
        customer_id: c1,
        order_date: twoDaysAgo,
        meal_slot: 'lunch',
        quantity: 1,
        unit_price: 80,
        extra_amount: 0,
        extra_note: '',
        total_amount: 80,
        status: 'delivered',
        created_at: new Date().toISOString(),
      },
      {
        id: createId(),
        customer_id: c1,
        order_date: twoDaysAgo,
        meal_slot: 'dinner',
        quantity: 1,
        unit_price: 80,
        extra_amount: 0,
        extra_note: '',
        total_amount: 80,
        status: 'delivered',
        created_at: new Date().toISOString(),
      },
      {
        id: createId(),
        customer_id: c1,
        order_date: yesterday,
        meal_slot: 'lunch',
        quantity: 1,
        unit_price: 80,
        extra_amount: 10,
        extra_note: '+2 chapati',
        total_amount: 90,
        status: 'delivered',
        created_at: new Date().toISOString(),
      },
      {
        id: createId(),
        customer_id: c2,
        order_date: yesterday,
        meal_slot: 'lunch',
        quantity: 1,
        unit_price: 80,
        extra_amount: 0,
        extra_note: '',
        total_amount: 80,
        status: 'delivered',
        created_at: new Date().toISOString(),
      },
      {
        id: createId(),
        customer_id: c3,
        order_date: yesterday,
        meal_slot: 'lunch',
        quantity: 1,
        unit_price: 80,
        extra_amount: 0,
        extra_note: '',
        total_amount: 80,
        status: 'delivered',
        created_at: new Date().toISOString(),
      },
      {
        id: createId(),
        customer_id: c4,
        order_date: yesterday,
        meal_slot: 'dinner',
        quantity: 1,
        unit_price: 90,
        extra_amount: 0,
        extra_note: '',
        total_amount: 90,
        status: 'delivered',
        created_at: new Date().toISOString(),
      },
    ],
    payments: [
      {
        id: createId(),
        customer_id: c4,
        amount: 90,
        payment_mode: 'cash',
        payment_date: yesterday,
        note: 'Paid on delivery',
        created_at: new Date().toISOString(),
      },
    ],
    expenses: [
      {
        id: createId(),
        category: 'vegetables',
        amount: 160,
        expense_date: yesterday,
        note: 'Morning mandi sabji',
        created_at: new Date().toISOString(),
      },
      {
        id: createId(),
        category: 'groceries',
        amount: 240,
        expense_date: twoDaysAgo,
        note: 'Atta, daal & oil',
        created_at: new Date().toISOString(),
      },
    ],
  };
}

function readLocal() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = createSeedData();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    return JSON.parse(raw);
  } catch {
    return createSeedData();
  }
}

function writeLocal(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export const dataService = {
  isLive: isSupabaseConfigured,

  async loadAll() {
    if (!isSupabaseConfigured) {
      const local = readLocal();
      return { ...local, expenses: local.expenses || [] };
    }

    const [settingsRes, customersRes, ordersRes, paymentsRes, expensesRes] = await Promise.all([
      supabase.from('app_settings').select('*').eq('id', 1).maybeSingle(),
      supabase.from('customers').select('*').order('name', { ascending: true }),
      supabase.from('orders').select('*').order('order_date', { ascending: false }),
      supabase.from('payments').select('*').order('payment_date', { ascending: false }),
      supabase.from('expenses').select('*').order('expense_date', { ascending: false }),
    ]);

    if (customersRes.error) throw customersRes.error;
    if (ordersRes.error) throw ordersRes.error;
    if (paymentsRes.error) throw paymentsRes.error;
    // Gracefully handle expenses table not migrated yet so app never crashes
    const expensesData = expensesRes.error ? [] : (expensesRes.data || []);

    return {
      settings: settingsRes.data || {
        id: 1,
        business_name: 'Home Tiffin Service',
        owner_phone: '',
        upi_id: '',
        default_rate: 80,
        default_chapatis: 5,
        total_dabbas: 15,
      },
      customers: (customersRes.data || []).map((c) => ({
        ...c,
        meal_rate: Number(c.meal_rate),
        default_tiffins: Math.max(1, Number(c.default_tiffins || 1)),
        preferred_time: c.preferred_time || '',
        opening_balance: Math.max(0, Number(c.opening_balance || 0)),
        dabbas_out: Number(c.dabbas_out || 0),
      })),
      orders: (ordersRes.data || []).map((o) => ({
        ...o,
        quantity: Number(o.quantity),
        unit_price: Number(o.unit_price),
        extra_amount: Number(o.extra_amount || 0),
        total_amount: Number(o.total_amount ?? Number(o.quantity) * Number(o.unit_price) + Number(o.extra_amount || 0)),
      })),
      payments: (paymentsRes.data || []).map((p) => ({
        ...p,
        amount: Number(p.amount),
      })),
      expenses: expensesData.map((e) => ({
        ...e,
        amount: Number(e.amount),
      })),
      expensesReady: !expensesRes.error,
    };
  },

  async saveSettings(patch) {
    if (!isSupabaseConfigured) {
      const db = readLocal();
      db.settings = { ...db.settings, ...patch, id: 1 };
      writeLocal(db);
      return db.settings;
    }

    const payload = { id: 1, ...patch, updated_at: new Date().toISOString() };
    const { data, error } = await supabase
      .from('app_settings')
      .upsert(payload, { onConflict: 'id' })
      .select()
      .single();
    if (error) throw error;
    return data;
  },

  async createCustomer(input) {
    const record = {
      name: input.name.trim(),
      phone: (input.phone || '').trim(),
      location: (input.location || '').trim(),
      billing_type: input.billing_type || 'weekly',
      meal_rate: Number(input.meal_rate || 80),
      default_tiffins: Math.max(1, Number(input.default_tiffins || 1)),
      preferred_time: (input.preferred_time || '').trim(),
      opening_balance: Math.max(0, Number(input.opening_balance || 0)),
      takes_lunch: Boolean(input.takes_lunch),
      takes_dinner: Boolean(input.takes_dinner),
      status: input.status || 'active',
      dabbas_out: Math.max(0, Number(input.dabbas_out || 0)),
      notes: (input.notes || '').trim(),
    };

    if (!isSupabaseConfigured) {
      const db = readLocal();
      const created = { id: createId(), ...record, created_at: new Date().toISOString() };
      db.customers.push(created);
      writeLocal(db);
      return created;
    }

    const { data, error } = await supabase.from('customers').insert(record).select().single();
    if (error) throw error;
    return {
      ...data,
      meal_rate: Number(data.meal_rate),
      default_tiffins: Math.max(1, Number(data.default_tiffins || 1)),
      preferred_time: data.preferred_time || '',
      opening_balance: Math.max(0, Number(data.opening_balance || 0)),
      dabbas_out: Number(data.dabbas_out || 0),
    };
  },

  async updateCustomer(id, patch) {
    const cleanPatch = { ...patch };
    if (cleanPatch.meal_rate !== undefined) cleanPatch.meal_rate = Number(cleanPatch.meal_rate);
    if (cleanPatch.default_tiffins !== undefined) {
      cleanPatch.default_tiffins = Math.max(1, Number(cleanPatch.default_tiffins || 1));
    }
    if (cleanPatch.opening_balance !== undefined) {
      cleanPatch.opening_balance = Math.max(0, Number(cleanPatch.opening_balance || 0));
    }
    if (cleanPatch.dabbas_out !== undefined) {
      cleanPatch.dabbas_out = Math.max(0, Number(cleanPatch.dabbas_out));
    }

    if (!isSupabaseConfigured) {
      const db = readLocal();
      db.customers = db.customers.map((c) => (c.id === id ? { ...c, ...cleanPatch } : c));
      writeLocal(db);
      return db.customers.find((c) => c.id === id);
    }

    const { data, error } = await supabase
      .from('customers')
      .update(cleanPatch)
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return {
      ...data,
      meal_rate: Number(data.meal_rate),
      default_tiffins: Math.max(1, Number(data.default_tiffins || 1)),
      preferred_time: data.preferred_time || '',
      opening_balance: Math.max(0, Number(data.opening_balance || 0)),
      dabbas_out: Number(data.dabbas_out || 0),
    };
  },

  async deleteCustomer(id) {
    if (!isSupabaseConfigured) {
      const db = readLocal();
      db.customers = db.customers.filter((c) => c.id !== id);
      db.orders = db.orders.filter((o) => o.customer_id !== id);
      db.payments = db.payments.filter((p) => p.customer_id !== id);
      writeLocal(db);
      return;
    }

    const { error } = await supabase.from('customers').delete().eq('id', id);
    if (error) throw error;
  },

  async upsertOrder(input) {
    const qty = Math.max(1, Number(input.quantity || 1));
    const unitPrice = Math.max(0, Number(input.unit_price || 0));
    const extraAmount = Math.max(0, Number(input.extra_amount || 0));
    const totalAmount = qty * unitPrice + extraAmount;

    const payload = {
      customer_id: input.customer_id,
      order_date: input.order_date,
      meal_slot: input.meal_slot,
      quantity: qty,
      unit_price: unitPrice,
      extra_amount: extraAmount,
      extra_note: (input.extra_note || '').trim(),
      status: input.status || 'delivered',
    };

    if (!isSupabaseConfigured) {
      const db = readLocal();
      const idx = db.orders.findIndex(
        (o) =>
          o.customer_id === payload.customer_id &&
          o.order_date === payload.order_date &&
          o.meal_slot === payload.meal_slot
      );
      if (idx >= 0) {
        db.orders[idx] = { ...db.orders[idx], ...payload, total_amount: totalAmount };
        writeLocal(db);
        return db.orders[idx];
      }
      const created = {
        id: createId(),
        ...payload,
        total_amount: totalAmount,
        created_at: new Date().toISOString(),
      };
      db.orders.unshift(created);
      writeLocal(db);
      return created;
    }

    const { data, error } = await supabase
      .from('orders')
      .upsert(payload, { onConflict: 'customer_id,order_date,meal_slot' })
      .select()
      .single();
    if (error) throw error;
    return {
      ...data,
      quantity: Number(data.quantity),
      unit_price: Number(data.unit_price),
      extra_amount: Number(data.extra_amount || 0),
      total_amount: Number(data.total_amount ?? totalAmount),
    };
  },

  async deleteOrder(id) {
    if (!isSupabaseConfigured) {
      const db = readLocal();
      db.orders = db.orders.filter((o) => o.id !== id);
      writeLocal(db);
      return;
    }

    const { error } = await supabase.from('orders').delete().eq('id', id);
    if (error) throw error;
  },

  async createPayment(input) {
    const record = {
      customer_id: input.customer_id,
      amount: Number(input.amount),
      payment_mode: input.payment_mode || 'upi',
      payment_date: input.payment_date || getTodayISO(),
      note: (input.note || '').trim(),
    };

    if (!isSupabaseConfigured) {
      const db = readLocal();
      const created = { id: createId(), ...record, created_at: new Date().toISOString() };
      db.payments.unshift(created);
      writeLocal(db);
      return created;
    }

    const { data, error } = await supabase.from('payments').insert(record).select().single();
    if (error) throw error;
    return { ...data, amount: Number(data.amount) };
  },

  async deletePayment(id) {
    if (!isSupabaseConfigured) {
      const db = readLocal();
      db.payments = db.payments.filter((p) => p.id !== id);
      writeLocal(db);
      return;
    }

    const { error } = await supabase.from('payments').delete().eq('id', id);
    if (error) throw error;
  },

  async createExpense(input) {
    const record = {
      category: input.category || 'vegetables',
      amount: Number(input.amount),
      expense_date: input.expense_date || getTodayISO(),
      note: (input.note || '').trim(),
    };

    if (!isSupabaseConfigured) {
      const db = readLocal();
      const created = { id: createId(), ...record, created_at: new Date().toISOString() };
      db.expenses = [created, ...(db.expenses || [])];
      writeLocal(db);
      return created;
    }

    const { data, error } = await supabase.from('expenses').insert(record).select().single();
    if (error) throw error;
    return { ...data, amount: Number(data.amount) };
  },

  async deleteExpense(id) {
    if (!isSupabaseConfigured) {
      const db = readLocal();
      db.expenses = (db.expenses || []).filter((e) => e.id !== id);
      writeLocal(db);
      return;
    }

    const { error } = await supabase.from('expenses').delete().eq('id', id);
    if (error) throw error;
  },

  clearLocalDemoData() {
    if (isSupabaseConfigured) return;
    const empty = {
      settings: readLocal().settings,
      customers: [],
      orders: [],
      payments: [],
      expenses: [],
    };
    writeLocal(empty);
    return empty;
  },
};
