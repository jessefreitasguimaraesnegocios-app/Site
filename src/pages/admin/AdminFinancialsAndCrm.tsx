import { useMemo, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import {
  deleteDocAdmin,
  saveCustomerAdmin,
  saveExpenseAdmin,
  savePaymentAdmin,
} from '../../services/firestoreService.ts';
import type {
  BookingRequest,
  Customer,
  ExpenseCategory,
  PaymentMethod,
  PaymentRecord,
  PaymentStatus,
  TripExpense,
} from '../../types/index.ts';
import {
  formatCurrencyCents,
  formatUSDate,
  getTodayLADateString,
  PAYMENT_METHOD_LABELS,
} from '../../utils/format.ts';

// ============================================================================
// CUSTOMERS CRM PANEL
// ============================================================================
interface CustomersPanelProps {
  customers: Customer[];
  bookings: BookingRequest[];
  onRefresh: () => Promise<void>;
}

export function CustomersPanel({ customers, bookings, onRefresh }: CustomersPanelProps) {
  const [search, setSearch] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [notesDraft, setNotesDraft] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newCompany, setNewCompany] = useState('');
  const [saving, setSaving] = useState(false);

  const filtered = customers.filter((c) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      c.fullName.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q) ||
      c.phone.toLowerCase().includes(q) ||
      (c.company ?? '').toLowerCase().includes(q)
    );
  });

  const customerHistory = useMemo(() => {
    if (!selectedCustomer) return [];
    return bookings.filter(
      (b) =>
        b.customerId === selectedCustomer.id ||
        b.email.toLowerCase() === selectedCustomer.email.toLowerCase()
    );
  }, [selectedCustomer, bookings]);

  const handleAddCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveCustomerAdmin(null, {
        fullName: newName,
        email: newEmail,
        phone: newPhone,
        company: newCompany || undefined,
        totalSpentCents: 0,
        bookingCount: 0,
      });
      setShowAdd(false);
      setNewName('');
      setNewEmail('');
      setNewPhone('');
      setNewCompany('');
      await onRefresh();
    } finally {
      setSaving(false);
    }
  };

  const handleSaveNotes = async () => {
    if (!selectedCustomer) return;
    setSaving(true);
    try {
      await saveCustomerAdmin(selectedCustomer.id, {
        fullName: selectedCustomer.fullName,
        email: selectedCustomer.email,
        phone: selectedCustomer.phone,
        company: selectedCustomer.company,
        notes: notesDraft,
        totalSpentCents: selectedCustomer.totalSpentCents,
        bookingCount: selectedCustomer.bookingCount,
        isSampleData: selectedCustomer.isSampleData,
      });
      await onRefresh();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="relative flex-1 min-w-[240px] max-w-md">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search customers by name, email, phone, company..."
            className="w-full bg-white border border-neutral-300 pl-9 pr-3 py-2 text-xs focus:outline-none focus:border-[#0B0B0D]"
          />
        </div>
        <button
          type="button"
          onClick={() => setShowAdd(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0B0B0D] text-white text-xs font-semibold"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Customer</span>
        </button>
      </div>

      {showAdd && (
        <form onSubmit={handleAddCustomer} className="bg-white border border-neutral-200 p-6 space-y-4">
          <h3 className="font-display text-xl font-semibold">Add Customer Profile</h3>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <input
              required
              placeholder="Full Name"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="border border-neutral-300 px-3 py-2 text-sm"
            />
            <input
              required
              type="email"
              placeholder="Email"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              className="border border-neutral-300 px-3 py-2 text-sm"
            />
            <input
              required
              placeholder="Phone"
              value={newPhone}
              onChange={(e) => setNewPhone(e.target.value)}
              className="border border-neutral-300 px-3 py-2 text-sm"
            />
            <input
              placeholder="Company (Optional)"
              value={newCompany}
              onChange={(e) => setNewCompany(e.target.value)}
              className="border border-neutral-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex gap-3">
            <button type="submit" disabled={saving} className="px-5 py-2 bg-[#0B0B0D] text-white text-xs font-semibold">
              Save Customer
            </button>
            <button type="button" onClick={() => setShowAdd(false)} className="px-4 py-2 border border-neutral-300 text-xs">
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className={`${selectedCustomer ? 'lg:col-span-7' : 'lg:col-span-12'} bg-white border border-neutral-200 overflow-x-auto`}>
          {filtered.length === 0 ? (
            <div className="p-10 text-center text-xs text-neutral-500">
              No customer records match your filter. Customers are added automatically when you
              approve bookings or add them manually.
            </div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="bg-neutral-50 border-b border-neutral-200 text-neutral-600">
                <tr>
                  <th className="py-3 px-4 font-semibold">Client</th>
                  <th className="py-3 px-4 font-semibold">Contact</th>
                  <th className="py-3 px-4 font-semibold text-right">Trips</th>
                  <th className="py-3 px-4 font-semibold text-right">Total Spend</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {filtered.map((c) => (
                  <tr
                    key={c.id}
                    className={`hover:bg-neutral-50 cursor-pointer ${
                      selectedCustomer?.id === c.id ? 'bg-[#FAF8F2]' : ''
                    }`}
                    onClick={() => {
                      setSelectedCustomer(c);
                      setNotesDraft(c.notes || '');
                    }}
                  >
                    <td className="py-3 px-4">
                      <span className="font-medium text-[#111216] block">{c.fullName}</span>
                      {c.company && <span className="text-neutral-500">{c.company}</span>}
                    </td>
                    <td className="py-3 px-4 text-neutral-600">
                      {c.email} · {c.phone}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-tabular">{c.bookingCount}</td>
                    <td className="py-3 px-4 text-right font-mono-tabular font-medium">
                      {formatCurrencyCents(c.totalSpentCents)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          void deleteDocAdmin('customers', c.id).then(() => {
                            if (selectedCustomer?.id === c.id) setSelectedCustomer(null);
                            void onRefresh();
                          });
                        }}
                        className="text-red-600 hover:underline"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {selectedCustomer && (
          <div className="lg:col-span-5 bg-white border border-neutral-200 p-6 space-y-5">
            <div className="flex items-start justify-between border-b border-neutral-100 pb-4">
              <div>
                <h3 className="font-display text-2xl font-semibold text-[#111216]">
                  {selectedCustomer.fullName}
                </h3>
                <p className="text-xs text-neutral-500 mt-0.5">
                  {selectedCustomer.email} · {selectedCustomer.phone}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCustomer(null)}
                className="text-xs text-neutral-500 hover:text-[#111216]"
              >
                Close
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1.5">
                Client Preferences &amp; Dispatch Notes
              </label>
              <textarea
                rows={3}
                value={notesDraft}
                onChange={(e) => setNotesDraft(e.target.value)}
                className="w-full border border-neutral-300 px-3 py-2 text-xs"
                placeholder="Preferred vehicle, beverage, FBO tail numbers..."
              />
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSaveNotes()}
                className="mt-2 px-4 py-1.5 bg-[#0B0B0D] text-white text-xs font-medium"
              >
                Save Notes
              </button>
            </div>

            <div>
              <p className="text-xs font-semibold text-neutral-700 mb-2">
                Booking History ({customerHistory.length})
              </p>
              {customerHistory.length === 0 ? (
                <p className="text-xs text-neutral-500">No linked bookings found.</p>
              ) : (
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {customerHistory.map((h) => (
                    <div key={h.id} className="border border-neutral-200 p-3 text-xs">
                      <div className="flex justify-between font-medium">
                        <span className="font-mono-tabular">{h.referenceCode}</span>
                        <span className="font-mono-tabular">{formatUSDate(h.pickupDate)}</span>
                      </div>
                      <p className="text-neutral-600 mt-1 truncate">
                        {h.pickupAddress} &rarr; {h.destinationAddress}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================================================
// FINANCIAL MANAGEMENT PANEL (CHASE BUSINESS + EXPENSES + PROFIT REPORT)
// ============================================================================
interface FinancialsPanelProps {
  payments: PaymentRecord[];
  expenses: TripExpense[];
  bookings: BookingRequest[];
  onRefresh: () => Promise<void>;
}

export function FinancialsPanel({
  payments,
  expenses,
  bookings,
  onRefresh,
}: FinancialsPanelProps) {
  const [showPayForm, setShowPayForm] = useState(false);
  const [showExpForm, setShowExpForm] = useState(false);
  const [saving, setSaving] = useState(false);

  // Manual Payment Form (Chase Business / ACH / Wire / Zelle / Check)
  const [pRef, setPRef] = useState('');
  const [pCustomer, setPCustomer] = useState('');
  const [pInvoice, setPInvoice] = useState('');
  const [pPaid, setPPaid] = useState(0);
  const [pOutstanding, setPOutstanding] = useState(0);
  const [pMethod, setPMethod] = useState<PaymentMethod>('chase_ach');
  const [pStatus, setPStatus] = useState<PaymentStatus>('paid');
  const [pDate, setPDate] = useState(getTodayLADateString());
  const [pNotes, setPNotes] = useState('');

  // Expense Form
  const [eRef, setERef] = useState('');
  const [eCat, setECat] = useState<ExpenseCategory>('fuel');
  const [eAmount, setEAmount] = useState(0);
  const [eDesc, setEDesc] = useState('');
  const [eDate, setEDate] = useState(getTodayLADateString());

  const totals = useMemo(() => {
    const collected = payments.reduce((acc, p) => acc + (p.amountPaidCents || 0), 0);
    const pending = payments.reduce((acc, p) => acc + (p.outstandingBalanceCents || 0), 0);
    const paidInvoices = payments.filter((p) => p.status === 'paid').length;
    const totalExpenses = expenses.reduce((acc, e) => acc + (e.amountCents || 0), 0);
    const netProfit = collected - totalExpenses;
    return { collected, pending, paidInvoices, totalExpenses, netProfit };
  }, [payments, expenses]);

  const monthlySummary = useMemo(() => {
    const map: Record<string, { revenue: number; expenses: number }> = {};
    payments.forEach((p) => {
      const ym = (p.paymentDate || '').slice(0, 7) || 'Unknown';
      if (!map[ym]) map[ym] = { revenue: 0, expenses: 0 };
      map[ym].revenue += p.amountPaidCents || 0;
    });
    expenses.forEach((ex) => {
      const ym = (ex.expenseDate || '').slice(0, 7) || 'Unknown';
      if (!map[ym]) map[ym] = { revenue: 0, expenses: 0 };
      map[ym].expenses += ex.amountCents || 0;
    });
    return Object.entries(map).sort((a, b) => b[0].localeCompare(a[0]));
  }, [payments, expenses]);

  const handleSavePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const matched = bookings.find((b) => b.referenceCode === pRef.trim());
      await savePaymentAdmin(null, {
        bookingId: matched?.id,
        referenceCode: pRef.trim(),
        customerName: pCustomer.trim(),
        invoiceReference: pInvoice.trim(),
        amountPaidCents: Math.round(pPaid * 100),
        outstandingBalanceCents: Math.round(pOutstanding * 100),
        paymentMethod: pMethod,
        status: pStatus,
        paymentDate: pDate,
        notes: pNotes.trim() || undefined,
      });
      setShowPayForm(false);
      setPRef('');
      setPCustomer('');
      setPInvoice('');
      setPPaid(0);
      setPOutstanding(0);
      setPNotes('');
      await onRefresh();
    } finally {
      setSaving(false);
    }
  };

  const handleSaveExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveExpenseAdmin({
        referenceCode: eRef.trim() || undefined,
        category: eCat,
        amountCents: Math.round(eAmount * 100),
        description: eDesc.trim(),
        expenseDate: eDate,
      });
      setShowExpForm(false);
      setERef('');
      setEAmount(0);
      setEDesc('');
      await onRefresh();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white border border-neutral-200 p-5">
          <span className="text-xs text-neutral-500">Collected Revenue</span>
          <p className="font-mono-tabular text-2xl font-semibold text-[#111216] mt-1">
            {formatCurrencyCents(totals.collected)}
          </p>
        </div>
        <div className="bg-white border border-neutral-200 p-5">
          <span className="text-xs text-neutral-500">Pending Balances</span>
          <p className="font-mono-tabular text-2xl font-semibold text-amber-700 mt-1">
            {formatCurrencyCents(totals.pending)}
          </p>
        </div>
        <div className="bg-white border border-neutral-200 p-5">
          <span className="text-xs text-neutral-500">Paid Invoices</span>
          <p className="font-mono-tabular text-2xl font-semibold text-[#111216] mt-1">
            {totals.paidInvoices}
          </p>
        </div>
        <div className="bg-white border border-neutral-200 p-5">
          <span className="text-xs text-neutral-500">Trip Expenses</span>
          <p className="font-mono-tabular text-2xl font-semibold text-neutral-700 mt-1">
            {formatCurrencyCents(totals.totalExpenses)}
          </p>
        </div>
        <div className="bg-white border border-neutral-200 p-5">
          <span className="text-xs text-neutral-500">Net Profit</span>
          <p
            className={`font-mono-tabular text-2xl font-semibold mt-1 ${
              totals.netProfit >= 0 ? 'text-emerald-700' : 'text-red-700'
            }`}
          >
            {formatCurrencyCents(totals.netProfit)}
          </p>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-xs text-neutral-500">
          Chase Business ledger — records payment confirmations without storing credit card details.
        </p>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setShowPayForm((v) => !v)}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0B0B0D] text-white text-xs font-semibold"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Register Payment</span>
          </button>
          <button
            type="button"
            onClick={() => setShowExpForm((v) => !v)}
            className="inline-flex items-center gap-1.5 px-4 py-2 border border-neutral-300 bg-white text-[#111216] text-xs font-semibold"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Log Expense</span>
          </button>
        </div>
      </div>

      {showPayForm && (
        <form onSubmit={handleSavePayment} className="bg-white border border-neutral-200 p-6 space-y-4">
          <h3 className="font-display text-xl font-semibold">Register Chase Business Payment</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <input
              required
              placeholder="Booking Ref (e.g. CC-2026-XXXX)"
              value={pRef}
              onChange={(e) => setPRef(e.target.value)}
              className="border border-neutral-300 px-3 py-2 text-sm font-mono-tabular"
            />
            <input
              required
              placeholder="Customer Name"
              value={pCustomer}
              onChange={(e) => setPCustomer(e.target.value)}
              className="border border-neutral-300 px-3 py-2 text-sm"
            />
            <input
              required
              placeholder="Invoice Ref (e.g. INV-2026-101)"
              value={pInvoice}
              onChange={(e) => setPInvoice(e.target.value)}
              className="border border-neutral-300 px-3 py-2 text-sm font-mono-tabular"
            />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
            <div>
              <label className="block text-[11px] text-neutral-500">Amount Paid ($)</label>
              <input
                type="number"
                step="0.01"
                required
                value={pPaid}
                onChange={(e) => setPPaid(Number(e.target.value))}
                className="w-full border border-neutral-300 px-3 py-2 text-sm font-mono-tabular"
              />
            </div>
            <div>
              <label className="block text-[11px] text-neutral-500">Outstanding ($)</label>
              <input
                type="number"
                step="0.01"
                required
                value={pOutstanding}
                onChange={(e) => setPOutstanding(Number(e.target.value))}
                className="w-full border border-neutral-300 px-3 py-2 text-sm font-mono-tabular"
              />
            </div>
            <div>
              <label className="block text-[11px] text-neutral-500">Method</label>
              <select
                value={pMethod}
                onChange={(e) => setPMethod(e.target.value as PaymentMethod)}
                className="w-full border border-neutral-300 px-3 py-2 text-sm"
              >
                {Object.entries(PAYMENT_METHOD_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] text-neutral-500">Status</label>
              <select
                value={pStatus}
                onChange={(e) => setPStatus(e.target.value as PaymentStatus)}
                className="w-full border border-neutral-300 px-3 py-2 text-sm"
              >
                <option value="paid">Paid</option>
                <option value="partial">Partial</option>
                <option value="pending">Pending</option>
                <option value="refunded">Refunded</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] text-neutral-500">Date</label>
              <input
                type="date"
                value={pDate}
                onChange={(e) => setPDate(e.target.value)}
                className="w-full border border-neutral-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <input
            placeholder="Notes (Chase confirmation reference, check #, etc.)"
            value={pNotes}
            onChange={(e) => setPNotes(e.target.value)}
            className="w-full border border-neutral-300 px-3 py-2 text-sm"
          />
          <div className="flex gap-3">
            <button type="submit" disabled={saving} className="px-5 py-2 bg-[#0B0B0D] text-white text-xs font-semibold">
              Save Payment Record
            </button>
            <button type="button" onClick={() => setShowPayForm(false)} className="px-4 py-2 border border-neutral-300 text-xs">
              Cancel
            </button>
          </div>
        </form>
      )}

      {showExpForm && (
        <form onSubmit={handleSaveExpense} className="bg-white border border-neutral-200 p-6 space-y-4">
          <h3 className="font-display text-xl font-semibold">Log Trip or Fleet Expense</h3>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <select
              value={eCat}
              onChange={(e) => setECat(e.target.value as ExpenseCategory)}
              className="border border-neutral-300 px-3 py-2 text-sm"
            >
              <option value="fuel">Fuel</option>
              <option value="airport_fee">Airport Permit / Fee</option>
              <option value="toll">Toll / Express Lane</option>
              <option value="driver_payout">Driver Payout</option>
              <option value="affiliate_payout">Affiliate Payout</option>
              <option value="maintenance">Maintenance &amp; Detailing</option>
              <option value="other">Other</option>
            </select>
            <input
              type="number"
              step="0.01"
              required
              placeholder="Amount ($)"
              value={eAmount}
              onChange={(e) => setEAmount(Number(e.target.value))}
              className="border border-neutral-300 px-3 py-2 text-sm font-mono-tabular"
            />
            <input
              placeholder="Booking Ref (Optional)"
              value={eRef}
              onChange={(e) => setERef(e.target.value)}
              className="border border-neutral-300 px-3 py-2 text-sm font-mono-tabular"
            />
            <input
              type="date"
              value={eDate}
              onChange={(e) => setEDate(e.target.value)}
              className="border border-neutral-300 px-3 py-2 text-sm"
            />
          </div>
          <input
            required
            placeholder="Description"
            value={eDesc}
            onChange={(e) => setEDesc(e.target.value)}
            className="w-full border border-neutral-300 px-3 py-2 text-sm"
          />
          <div className="flex gap-3">
            <button type="submit" disabled={saving} className="px-5 py-2 bg-[#0B0B0D] text-white text-xs font-semibold">
              Save Expense
            </button>
            <button type="button" onClick={() => setShowExpForm(false)} className="px-4 py-2 border border-neutral-300 text-xs">
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Payments & Monthly Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white border border-neutral-200 overflow-x-auto">
          <div className="px-4 py-3 border-b border-neutral-200 text-xs font-semibold text-[#111216]">
            Payment Ledger ({payments.length})
          </div>
          {payments.length === 0 ? (
            <div className="p-8 text-center text-xs text-neutral-500">
              No payments logged yet. Click &ldquo;Register Payment&rdquo; when Chase Business funds
              or invoices settle.
            </div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="bg-neutral-50 border-b border-neutral-200 text-neutral-600">
                <tr>
                  <th className="py-2.5 px-4 font-semibold">Invoice / Ref</th>
                  <th className="py-2.5 px-4 font-semibold">Client</th>
                  <th className="py-2.5 px-4 font-semibold">Method</th>
                  <th className="py-2.5 px-4 font-semibold">Date</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Paid</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Balance</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td className="py-2.5 px-4 font-mono-tabular">
                      {p.invoiceReference}
                      <span className="block text-neutral-400">{p.referenceCode}</span>
                    </td>
                    <td className="py-2.5 px-4">{p.customerName}</td>
                    <td className="py-2.5 px-4 text-neutral-600">
                      {PAYMENT_METHOD_LABELS[p.paymentMethod]}
                    </td>
                    <td className="py-2.5 px-4 font-mono-tabular">
                      {formatUSDate(p.paymentDate)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono-tabular font-medium">
                      {formatCurrencyCents(p.amountPaidCents)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono-tabular text-amber-700">
                      {formatCurrencyCents(p.outstandingBalanceCents)}
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          void deleteDocAdmin('payments', p.id).then(onRefresh)
                        }
                        className="text-red-600 hover:underline"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="lg:col-span-4 bg-white border border-neutral-200">
          <div className="px-4 py-3 border-b border-neutral-200 text-xs font-semibold text-[#111216]">
            Monthly Financial Summary
          </div>
          {monthlySummary.length === 0 ? (
            <div className="p-8 text-center text-xs text-neutral-500">No monthly data yet.</div>
          ) : (
            <div className="divide-y divide-neutral-100 text-xs">
              {monthlySummary.map(([month, data]) => (
                <div key={month} className="p-4 flex items-center justify-between">
                  <div>
                    <span className="font-mono-tabular font-semibold text-[#111216]">
                      {month}
                    </span>
                    <span className="block text-neutral-500">
                      Expenses: {formatCurrencyCents(data.expenses)}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="font-mono-tabular font-semibold text-[#111216] block">
                      {formatCurrencyCents(data.revenue)}
                    </span>
                    <span className="font-mono-tabular text-emerald-700">
                      Net: {formatCurrencyCents(data.revenue - data.expenses)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Expenses Ledger */}
      <div className="bg-white border border-neutral-200 overflow-x-auto">
        <div className="px-4 py-3 border-b border-neutral-200 text-xs font-semibold text-[#111216]">
          Expenses ({expenses.length})
        </div>
        {expenses.length === 0 ? (
          <div className="p-6 text-center text-xs text-neutral-500">No expenses logged yet.</div>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="bg-neutral-50 border-b border-neutral-200 text-neutral-600">
              <tr>
                <th className="py-2.5 px-4 font-semibold">Date</th>
                <th className="py-2.5 px-4 font-semibold">Category</th>
                <th className="py-2.5 px-4 font-semibold">Description</th>
                <th className="py-2.5 px-4 font-semibold text-right">Amount</th>
                <th className="py-2.5 px-4 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {expenses.map((ex) => (
                <tr key={ex.id}>
                  <td className="py-2.5 px-4 font-mono-tabular">{formatUSDate(ex.expenseDate)}</td>
                  <td className="py-2.5 px-4 capitalize">{ex.category.replace('_', ' ')}</td>
                  <td className="py-2.5 px-4 text-neutral-600">{ex.description}</td>
                  <td className="py-2.5 px-4 text-right font-mono-tabular">
                    {formatCurrencyCents(ex.amountCents)}
                  </td>
                  <td className="py-2.5 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => void deleteDocAdmin('expenses', ex.id).then(onRefresh)}
                      className="text-red-600 hover:underline"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
