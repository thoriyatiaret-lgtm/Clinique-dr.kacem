import React, { useState, useMemo } from 'react';
import {
  Plus,
  Printer,
  CreditCard,
  Trash2,
  X,
  Search,
} from 'lucide-react';
import {
  useClinic,
  getInvoiceTotal,
  getInvoicePaid,
  getInvoiceStatus,
} from '../../store/ClinicContext';
import {
  formatDZD,
  INVOICE_STATUS_COLOR,
  ALL_TREATMENT_CATEGORIES,
  DEFAULT_TREATMENT_PRICES,
} from '../../constants/media';
import { INVOICE_STATUS_LABELS, TREATMENT_LABELS } from '../../i18n/translations';
import { VelvetLogo } from '../VelvetLogo';
import { SpotlightCard } from '../fx/LuxuryUI';
import type {
  Invoice,
  InvoiceLineItem,
  InvoiceStatus,
  PaymentRecord,
} from '../../types/clinic';

interface BillingModuleProps {
  initialTab?: 'invoices' | 'payments' | 'pricing';
}

export const BillingModule: React.FC<BillingModuleProps> = ({ initialTab = 'invoices' }) => {
  const { store, lang, addInvoice, deleteInvoice, addPayment, pushToast } = useClinic();
  const [tab, setTab] = useState<'invoices' | 'payments' | 'pricing'>(initialTab);
  const [printReceipt, setPrintReceipt] = useState<{ invoice: Invoice; payment: PaymentRecord } | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | InvoiceStatus>('all');
  const [search, setSearch] = useState('');

  // Create invoice modal
  const [createOpen, setCreateOpen] = useState(false);
  const [patientId, setPatientId] = useState(store.patients[0]?.id ?? '');
  const [invDate, setInvDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [dueDate, setDueDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 14);
    return d.toISOString().split('T')[0];
  });
  const [invNotes, setInvNotes] = useState('');
  const [lines, setLines] = useState<InvoiceLineItem[]>([
    { id: 'ln-1', description: 'Consultation & diagnostic', quantity: 1, unitPrice: 2500 },
  ]);

  // Payment modal
  const [payInvoice, setPayInvoice] = useState<Invoice | null>(null);
  const [payAmount, setPayAmount] = useState(0);
  const [payMethod, setPayMethod] = useState<PaymentRecord['method']>('cash');
  const [payRef, setPayRef] = useState('');
  const [payNotes, setPayNotes] = useState('');

  // Printable preview modal
  const [printInvoice, setPrintInvoice] = useState<Invoice | null>(null);

  const getPatient = (id: string) => store.patients.find((p) => p.id === id);

  const filteredInvoices = useMemo(() => {
    const q = search.trim().toLowerCase();
    return store.invoices
      .filter((inv) => {
        const st = getInvoiceStatus(inv);
        if (statusFilter !== 'all' && st !== statusFilter) return false;
        if (!q) return true;
        const p = getPatient(inv.patientId);
        return (
          inv.number.toLowerCase().includes(q) ||
          `${p?.firstName ?? ''} ${p?.lastName ?? ''}`.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [store.invoices, statusFilter, search, store.patients]);

  const allPayments = useMemo(() => {
    const list: Array<{ invoice: Invoice; payment: PaymentRecord }> = [];
    store.invoices.forEach((inv) => {
      inv.payments.forEach((p) => list.push({ invoice: inv, payment: p }));
    });
    return list.sort((a, b) => b.payment.date.localeCompare(a.payment.date));
  }, [store.invoices]);

  const totals = useMemo(() => {
    const todayStr = new Date().toISOString().split('T')[0];
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const cutoff = thirtyDaysAgo.toISOString().split('T')[0];

    let billed = 0;
    let collected = 0;
    let dailyRevenue = 0;
    let monthlyRevenue = 0;
    store.invoices.forEach((inv) => {
      billed += getInvoiceTotal(inv);
      collected += getInvoicePaid(inv);
      inv.payments.forEach((p) => {
        if (p.date === todayStr) dailyRevenue += p.amount;
        if (p.date >= cutoff) monthlyRevenue += p.amount;
      });
    });
    return {
      billed,
      collected,
      dailyRevenue,
      monthlyRevenue,
      balance: Math.max(0, billed - collected),
    };
  }, [store.invoices]);

  const addLine = () => {
    setLines((prev) => [
      ...prev,
      { id: `ln-${Date.now()}`, description: '', quantity: 1, unitPrice: 5000 },
    ]);
  };

  const handleImportPatientTreatments = () => {
    const pTrts = store.treatments.filter((t) => t.patientId === patientId);
    if (pTrts.length === 0) {
      pushToast(lang === 'ar' ? 'لا توجد علاجات لهذا المريض' : 'Aucun acte trouvé pour ce patient', 'info');
      return;
    }
    setLines(
      pTrts.map((t, i) => ({
        id: `imp-${i}-${t.id}`,
        treatmentId: t.id,
        description: `${t.description}${t.toothFdi ? ` (dent ${t.toothFdi})` : ''}`,
        toothFdi: t.toothFdi,
        quantity: 1,
        unitPrice: t.cost,
      }))
    );
  };

  const handleCreateInvoice = (e: React.FormEvent) => {
    e.preventDefault();
    const validLines = lines.filter((l) => l.description.trim() && l.unitPrice > 0);
    if (validLines.length === 0) return;
    addInvoice({
      patientId,
      date: invDate,
      dueDate,
      items: validLines,
      notes: invNotes.trim(),
    });
    setCreateOpen(false);
    pushToast(lang === 'ar' ? 'تم إنشاء الفاتورة بنجاح' : 'Facture créée avec succès');
  };

  const openPaymentModal = (inv: Invoice) => {
    const remaining = Math.max(0, getInvoiceTotal(inv) - getInvoicePaid(inv));
    setPayInvoice(inv);
    setPayAmount(remaining);
    setPayMethod('cash');
    setPayRef(`REC-${Date.now().toString().slice(-4)}`);
    setPayNotes('');
  };

  const handleRecordPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payInvoice || payAmount <= 0) return;
    addPayment(payInvoice.id, {
      date: new Date().toISOString().split('T')[0],
      amount: Number(payAmount),
      method: payMethod,
      reference: payRef.trim() || `REC-${Date.now().toString().slice(-4)}`,
      notes: payNotes.trim(),
    });
    setPayInvoice(null);
    pushToast(lang === 'ar' ? 'تم تسجيل الدفعة وتحديث الرصيد' : 'Paiement enregistré et solde mis à jour');
  };

  const methodLabel = (m: PaymentRecord['method']) => {
    if (lang === 'ar') return { cash: 'نقداً', card: 'بطاقة', transfer: 'تحويل بنكي', cheque: 'شيك' }[m];
    if (lang === 'en') return { cash: 'Cash', card: 'Card', transfer: 'Bank transfer', cheque: 'Cheque' }[m];
    return { cash: 'Espèces', card: 'Carte', transfer: 'Virement', cheque: 'Chèque' }[m];
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#071E26]">
            {tab === 'invoices'
              ? lang === 'ar' ? 'الفواتير' : lang === 'en' ? 'Invoices' : 'Factures'
              : lang === 'ar' ? 'المدفوعات' : lang === 'en' ? 'Payments' : 'Paiements'}
          </h1>
          <p className="text-xs text-[#526C76] mt-0.5 tabular-nums">
            {lang === 'ar' ? 'المفوتر: ' : 'Facturé : '}{formatDZD(totals.billed, lang)} ·{' '}
            {lang === 'ar' ? 'المحصّل: ' : 'Encaissé : '}{formatDZD(totals.collected, lang)} ·{' '}
            {lang === 'ar' ? 'المتبقي: ' : 'Reste : '}
            <span className="text-amber-700 font-semibold">{formatDZD(totals.balance, lang)}</span>
          </p>
        </div>

        <button
          onClick={() => {
            setPatientId(store.patients[0]?.id ?? '');
            setLines([{ id: 'ln-1', description: 'Consultation & diagnostic', quantity: 1, unitPrice: 2500 }]);
            setInvNotes('');
            setCreateOpen(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0A3D49] hover:bg-[#0E5261] text-white text-xs font-semibold self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>{lang === 'ar' ? 'إنشاء فاتورة' : 'Nouvelle facture'}</span>
        </button>
      </div>

      {/* Live Financial Analytics Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 no-print">
        {[
          {
            label: lang === 'ar' ? 'إيرادات اليوم' : lang === 'en' ? 'Daily revenue' : 'Recettes du jour',
            value: formatDZD(totals.dailyRevenue, lang),
            cls: 'text-[#0891A5]',
          },
          {
            label: lang === 'ar' ? 'إيرادات 30 يوم' : lang === 'en' ? 'Monthly (30d)' : 'Recettes 30j',
            value: formatDZD(totals.monthlyRevenue, lang),
            cls: 'text-emerald-700',
          },
          {
            label: lang === 'ar' ? 'إجمالي المحصّل' : lang === 'en' ? 'Total collected' : 'Total encaissé',
            value: formatDZD(totals.collected, lang),
            cls: 'text-[#071E26]',
          },
          {
            label: lang === 'ar' ? 'الأرصدة المتبقية' : lang === 'en' ? 'Outstanding balance' : 'Reste à percevoir',
            value: formatDZD(totals.balance, lang),
            cls: totals.balance > 0 ? 'text-amber-700' : 'text-emerald-700',
          },
        ].map((item) => (
          <SpotlightCard
            key={item.label}
            className="bg-white border border-[#0A3D49]/12 rounded-xl p-4"
          >
            <div className="text-[11px] font-medium text-[#526C76]">{item.label}</div>
            <div className={`font-mono text-lg font-bold tabular-nums mt-1 ${item.cls}`}>
              {item.value}
            </div>
          </SpotlightCard>
        ))}
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <div className="inline-flex items-center p-1 rounded-lg bg-[#E6F4F7]">
          <button
            onClick={() => setTab('invoices')}
            className={`px-4 py-1.5 rounded-md text-xs font-semibold transition-colors ${
              tab === 'invoices' ? 'bg-white text-[#0A3D49] shadow-sm' : 'text-[#526C76]'
            }`}
          >
            {lang === 'ar' ? 'الفواتير' : 'Factures'} ({store.invoices.length})
          </button>
          <button
            onClick={() => setTab('payments')}
            className={`px-4 py-1.5 rounded-md text-xs font-semibold transition-colors ${
              tab === 'payments' ? 'bg-white text-[#0A3D49] shadow-sm' : 'text-[#526C76]'
            }`}
          >
            {lang === 'ar' ? 'سجل المدفوعات' : 'Paiements'} ({allPayments.length})
          </button>
          <button
            onClick={() => setTab('pricing')}
            className={`px-4 py-1.5 rounded-md text-xs font-semibold transition-colors ${
              tab === 'pricing' ? 'bg-white text-[#0A3D49] shadow-sm' : 'text-[#526C76]'
            }`}
          >
            {lang === 'ar' ? 'لائحة الأسعار' : lang === 'en' ? 'Pricing' : 'Tarifs'}
          </button>
        </div>

        {tab === 'invoices' && (
          <div className="flex items-center gap-2 flex-1 sm:flex-initial">
            <div className="relative flex-1 sm:w-56">
              <Search className="w-4 h-4 text-[#526C76] absolute top-1/2 -translate-y-1/2 start-3" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={lang === 'ar' ? 'بحث...' : 'Rechercher...'}
                className="w-full ps-9 pe-3 py-1.5 text-xs rounded-lg border border-[#0A3D49]/15 bg-white"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
              className="px-3 py-1.5 text-xs rounded-lg border border-[#0A3D49]/15 bg-white"
            >
              <option value="all">{lang === 'ar' ? 'الكل' : 'Tous'}</option>
              <option value="paid">{INVOICE_STATUS_LABELS[lang].paid}</option>
              <option value="partially_paid">{INVOICE_STATUS_LABELS[lang].partially_paid}</option>
              <option value="unpaid">{INVOICE_STATUS_LABELS[lang].unpaid}</option>
            </select>
          </div>
        )}
      </div>

      {/* Invoices Table */}
      {tab === 'invoices' && (
        <div className="bg-white border border-[#0A3D49]/12 rounded-2xl overflow-x-auto no-print">
          <table className="w-full text-sm min-w-[780px]">
            <thead className="bg-[#F0F8FA] text-[#0A3D49] text-xs font-semibold">
              <tr>
                <th className="text-start px-4 py-3">{lang === 'ar' ? 'رقم الفاتورة' : 'N° Facture'}</th>
                <th className="text-start px-4 py-3">{lang === 'ar' ? 'المريض' : 'Patient'}</th>
                <th className="text-start px-4 py-3">{lang === 'ar' ? 'التاريخ' : 'Date'}</th>
                <th className="text-end px-4 py-3">{lang === 'ar' ? 'الإجمالي' : 'Total'}</th>
                <th className="text-end px-4 py-3">{lang === 'ar' ? 'المدفوع' : 'Payé'}</th>
                <th className="text-end px-4 py-3">{lang === 'ar' ? 'المتبقي' : 'Reste'}</th>
                <th className="text-start px-4 py-3">{lang === 'ar' ? 'الحالة' : 'Statut'}</th>
                <th className="text-end px-4 py-3">{lang === 'ar' ? 'إجراءات' : 'Actions'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#0A3D49]/8">
              {filteredInvoices.map((inv) => {
                const p = getPatient(inv.patientId);
                const total = getInvoiceTotal(inv);
                const paid = getInvoicePaid(inv);
                const rem = Math.max(0, total - paid);
                const st = getInvoiceStatus(inv);
                return (
                  <tr key={inv.id} className="hover:bg-[#F8FAFB]">
                    <td className="px-4 py-3 font-mono text-xs font-bold text-[#0A3D49]">{inv.number}</td>
                    <td className="px-4 py-3 font-medium text-[#071E26]">
                      {p ? `${p.firstName} ${p.lastName}` : '—'}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs tabular-nums text-[#526C76]">{inv.date}</td>
                    <td className="px-4 py-3 text-end font-mono text-xs tabular-nums font-semibold">
                      {formatDZD(total, lang)}
                    </td>
                    <td className="px-4 py-3 text-end font-mono text-xs tabular-nums text-emerald-700">
                      {formatDZD(paid, lang)}
                    </td>
                    <td className="px-4 py-3 text-end font-mono text-xs tabular-nums font-semibold text-amber-700">
                      {formatDZD(rem, lang)}
                    </td>
                    <td className={`px-4 py-3 text-xs font-semibold ${INVOICE_STATUS_COLOR[st]}`}>
                      {INVOICE_STATUS_LABELS[lang][st]}
                    </td>
                    <td className="px-4 py-3 text-end">
                      <div className="inline-flex items-center gap-1">
                        {rem > 0 && (
                          <button
                            onClick={() => openPaymentModal(inv)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#00A8B5]/12 text-[#0A3D49] hover:bg-[#00A8B5]/25 text-xs font-semibold"
                          >
                            <CreditCard className="w-3.5 h-3.5" />
                            <span>{lang === 'ar' ? 'دفع' : 'Encaisser'}</span>
                          </button>
                        )}
                        <button
                          onClick={() => setPrintInvoice(inv)}
                          className="p-1.5 rounded hover:bg-[#E6F4F7] text-[#0A3D49]"
                          title="Print / PDF"
                        >
                          <Printer className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => {
                            deleteInvoice(inv.id);
                            pushToast(lang === 'ar' ? 'تم حذف الفاتورة' : 'Facture supprimée', 'warning');
                          }}
                          className="p-1.5 rounded hover:bg-red-50 text-red-700"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Payments Table */}
      {tab === 'payments' && (
        <div className="bg-white border border-[#0A3D49]/12 rounded-2xl overflow-x-auto no-print">
          <table className="w-full text-sm min-w-[680px]">
            <thead className="bg-[#F0F8FA] text-[#0A3D49] text-xs font-semibold">
              <tr>
                <th className="text-start px-4 py-3">{lang === 'ar' ? 'التاريخ' : 'Date'}</th>
                <th className="text-start px-4 py-3">{lang === 'ar' ? 'المرجع' : 'Référence'}</th>
                <th className="text-start px-4 py-3">{lang === 'ar' ? 'الفاتورة' : 'Facture'}</th>
                <th className="text-start px-4 py-3">{lang === 'ar' ? 'المريض' : 'Patient'}</th>
                <th className="text-start px-4 py-3">{lang === 'ar' ? 'الطريقة' : 'Mode'}</th>
                <th className="text-end px-4 py-3">{lang === 'ar' ? 'المبلغ' : 'Montant'}</th>
                <th className="text-end px-4 py-3">{lang === 'ar' ? 'إيصال' : 'Reçu'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#0A3D49]/8">
              {allPayments.map(({ invoice, payment }) => {
                const p = getPatient(invoice.patientId);
                return (
                  <tr key={payment.id}>
                    <td className="px-4 py-3 font-mono text-xs tabular-nums">{payment.date}</td>
                    <td className="px-4 py-3 font-mono text-xs text-[#526C76]">{payment.reference}</td>
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-[#0A3D49]">{invoice.number}</td>
                    <td className="px-4 py-3">{p ? `${p.firstName} ${p.lastName}` : '—'}</td>
                    <td className="px-4 py-3 text-xs">{methodLabel(payment.method)}</td>
                    <td className="px-4 py-3 text-end font-mono text-xs font-bold text-emerald-700 tabular-nums">
                      {formatDZD(payment.amount, lang)}
                    </td>
                    <td className="px-4 py-3 text-end">
                      <button
                        type="button"
                        onClick={() => setPrintReceipt({ invoice, payment })}
                        className="p-1.5 rounded hover:bg-[#E6F4F7] text-[#0A3D49]"
                        title="Print receipt"
                      >
                        <Printer className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Treatment Pricing Reference Tab */}
      {tab === 'pricing' && (
        <div className="bg-white border border-[#0A3D49]/12 rounded-2xl overflow-hidden no-print">
          <div className="px-5 py-4 border-b border-[#0A3D49]/10 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-[#071E26]">
                {lang === 'ar' ? 'لائحة أسعار العلاجات المرجعية (د.ج)' : lang === 'en' ? 'Standard treatment pricing (DZD)' : 'Grille tarifaire de référence (DZD)'}
              </h2>
              <p className="text-xs text-[#526C76] mt-0.5">
                {lang === 'ar' ? 'انقر لإنشاء فاتورة سريعة لأي علاج.' : 'Click to quickly draft an invoice line for any act.'}
              </p>
            </div>
          </div>
          <div className="divide-y divide-[#0A3D49]/8">
            {ALL_TREATMENT_CATEGORIES.map((cat) => (
              <div key={cat} className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-[#F8FAFB]">
                <span className="text-sm font-medium text-[#071E26]">{TREATMENT_LABELS[lang][cat]}</span>
                <div className="flex items-center gap-4">
                  <span className="font-mono text-sm font-bold text-[#0A3D49] tabular-nums">
                    {formatDZD(DEFAULT_TREATMENT_PRICES[cat], lang)}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setPatientId(store.patients[0]?.id ?? '');
                      setLines([
                        {
                          id: `ln-${Date.now()}`,
                          description: TREATMENT_LABELS[lang][cat],
                          quantity: 1,
                          unitPrice: DEFAULT_TREATMENT_PRICES[cat],
                        },
                      ]);
                      setInvNotes('');
                      setCreateOpen(true);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-[#E6F4F7] hover:bg-[#0A3D49] hover:text-white text-[#0A3D49] text-xs font-semibold transition-colors"
                  >
                    {lang === 'ar' ? 'فوترة' : lang === 'en' ? 'Invoice' : 'Facturer'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Create Invoice Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 bg-[#071E26]/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto no-print">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 my-8 shadow-xl">
            <div className="flex items-center justify-between pb-4 border-b border-[#0A3D49]/10">
              <h2 className="font-display text-2xl font-semibold text-[#071E26]">
                {lang === 'ar' ? 'إنشاء فاتورة جديدة' : 'Créer une facture'}
              </h2>
              <button onClick={() => setCreateOpen(false)} className="p-1.5 text-[#526C76]">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateInvoice} className="mt-5 space-y-4">
              <div className="grid sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#0A3D49] mb-1">Patient</label>
                  <select value={patientId} onChange={(e) => setPatientId(e.target.value)} className="w-full px-3 py-2 text-sm rounded-lg border border-[#0A3D49]/20 bg-white">
                    {store.patients.map((p) => (
                      <option key={p.id} value={p.id}>{p.firstName} {p.lastName} · {p.code}</option>
                    ))}
                  </select>
                </div>
                <div className="flex items-end">
                  <button
                    type="button"
                    onClick={handleImportPatientTreatments}
                    className="w-full py-2 px-3 rounded-lg bg-[#E6F4F7] text-[#0A3D49] text-xs font-semibold hover:bg-[#00A8B5]/20"
                  >
                    {lang === 'ar' ? 'استيراد علاجاته' : 'Importer ses actes'}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#0A3D49] mb-1">Date</label>
                  <input type="date" value={invDate} onChange={(e) => setInvDate(e.target.value)} className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-[#0A3D49]/20" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#0A3D49] mb-1">{lang === 'ar' ? 'تاريخ الاستحقاق' : 'Échéance'}</label>
                  <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-[#0A3D49]/20" />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#0A3D49]">
                    {lang === 'ar' ? 'بنود الفاتورة' : 'Lignes de facturation'}
                  </span>
                  <button type="button" onClick={addLine} className="text-xs font-semibold text-[#0891A5] hover:underline">
                    + {lang === 'ar' ? 'إضافة بند' : 'Ajouter une ligne'}
                  </button>
                </div>
                {lines.map((line, idx) => (
                  <div key={line.id} className="grid grid-cols-12 gap-2 items-center">
                    <input
                      value={line.description}
                      onChange={(e) =>
                        setLines((prev) =>
                          prev.map((l, i) => (i === idx ? { ...l, description: e.target.value } : l))
                        )
                      }
                      placeholder={lang === 'ar' ? 'وصف الخدمة' : 'Désignation'}
                      className="col-span-6 px-2.5 py-2 text-xs rounded-lg border border-[#0A3D49]/20"
                    />
                    <input
                      type="number"
                      min={1}
                      value={line.quantity}
                      onChange={(e) =>
                        setLines((prev) =>
                          prev.map((l, i) => (i === idx ? { ...l, quantity: Number(e.target.value) || 1 } : l))
                        )
                      }
                      className="col-span-2 px-2 py-2 text-xs font-mono rounded-lg border border-[#0A3D49]/20"
                    />
                    <input
                      type="number"
                      min={0}
                      value={line.unitPrice}
                      onChange={(e) =>
                        setLines((prev) =>
                          prev.map((l, i) => (i === idx ? { ...l, unitPrice: Number(e.target.value) || 0 } : l))
                        )
                      }
                      className="col-span-3 px-2 py-2 text-xs font-mono rounded-lg border border-[#0A3D49]/20"
                    />
                    <button
                      type="button"
                      onClick={() => setLines((prev) => prev.filter((_, i) => i !== idx))}
                      className="col-span-1 text-red-600 flex justify-center"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between py-3 border-y border-[#0A3D49]/10 font-mono">
                <span className="text-sm text-[#526C76] font-sans">{lang === 'ar' ? 'الإجمالي الكلي' : 'Total TTC'}</span>
                <span className="text-xl font-bold text-[#0A3D49] tabular-nums">
                  {formatDZD(lines.reduce((s, l) => s + l.quantity * l.unitPrice, 0), lang)}
                </span>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#0A3D49] mb-1">{lang === 'ar' ? 'ملاحظات' : 'Notes'}</label>
                <input value={invNotes} onChange={(e) => setInvNotes(e.target.value)} className="w-full px-3 py-2 text-sm rounded-lg border border-[#0A3D49]/20" />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setCreateOpen(false)} className="px-4 py-2 text-xs font-medium rounded-lg border border-[#0A3D49]/20 text-[#0A3D49]">
                  {lang === 'ar' ? 'إلغاء' : 'Annuler'}
                </button>
                <button type="submit" className="px-5 py-2 text-xs font-semibold rounded-lg bg-[#0A3D49] text-white hover:bg-[#0E5261]">
                  {lang === 'ar' ? 'إنشاء الفاتورة' : 'Émettre la facture'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Record Payment Modal */}
      {payInvoice && (
        <div className="fixed inset-0 z-50 bg-[#071E26]/60 backdrop-blur-sm flex items-center justify-center p-4 no-print">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl">
            <div className="flex items-center justify-between pb-4 border-b border-[#0A3D49]/10">
              <h2 className="font-display text-xl font-semibold text-[#071E26]">
                {lang === 'ar' ? 'تسجيل دفعة' : 'Enregistrer un paiement'} · {payInvoice.number}
              </h2>
              <button onClick={() => setPayInvoice(null)} className="p-1 text-[#526C76]">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleRecordPayment} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#0A3D49] mb-1">
                  {lang === 'ar' ? 'المبلغ المدفوع (د.ج)' : 'Montant (DZD)'}
                </label>
                <input
                  type="number"
                  min={1}
                  max={Math.max(1, getInvoiceTotal(payInvoice) - getInvoicePaid(payInvoice))}
                  value={payAmount}
                  onChange={(e) => setPayAmount(Number(e.target.value))}
                  required
                  className="w-full px-3 py-2 text-sm font-mono font-semibold rounded-lg border border-[#0A3D49]/20"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#0A3D49] mb-1">{lang === 'ar' ? 'طريقة الدفع' : 'Mode'}</label>
                  <select value={payMethod} onChange={(e) => setPayMethod(e.target.value as PaymentRecord['method'])} className="w-full px-3 py-2 text-sm rounded-lg border border-[#0A3D49]/20 bg-white">
                    <option value="cash">{methodLabel('cash')}</option>
                    <option value="card">{methodLabel('card')}</option>
                    <option value="transfer">{methodLabel('transfer')}</option>
                    <option value="cheque">{methodLabel('cheque')}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#0A3D49] mb-1">{lang === 'ar' ? 'المرجع' : 'Référence'}</label>
                  <input value={payRef} onChange={(e) => setPayRef(e.target.value)} className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-[#0A3D49]/20" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#0A3D49] mb-1">{lang === 'ar' ? 'ملاحظات' : 'Notes'}</label>
                <input value={payNotes} onChange={(e) => setPayNotes(e.target.value)} className="w-full px-3 py-2 text-sm rounded-lg border border-[#0A3D49]/20" />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setPayInvoice(null)} className="px-4 py-2 text-xs font-medium rounded-lg border border-[#0A3D49]/20 text-[#0A3D49]">
                  {lang === 'ar' ? 'إلغاء' : 'Annuler'}
                </button>
                <button type="submit" className="px-5 py-2 text-xs font-semibold rounded-lg bg-[#0A3D49] text-white hover:bg-[#0E5261]">
                  {lang === 'ar' ? 'تأكيد الدفع' : 'Valider'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Printable Invoice Modal */}
      {printInvoice && (
        <div className="fixed inset-0 z-50 bg-[#071E26]/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-3xl w-full p-6 sm:p-10 my-8 shadow-2xl print-invoice-surface">
            <div className="flex items-center justify-between mb-6 no-print">
              <span className="text-xs font-semibold text-[#526C76]">
                {lang === 'ar' ? 'معاينة الفاتورة للطباعة' : 'Aperçu avant impression (A4)'}
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0A3D49] text-white text-xs font-semibold hover:bg-[#0E5261]"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>{lang === 'ar' ? 'طباعة / PDF' : 'Imprimer / PDF'}</span>
                </button>
                <button onClick={() => setPrintInvoice(null)} className="p-2 text-[#526C76] hover:text-[#071E26]">
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Branded Invoice Content */}
            <div className="space-y-8 text-[#071E26]">
              <div className="flex items-start justify-between gap-6 pb-6 border-b-2 border-[#0A3D49]">
                <div className="flex items-center gap-4">
                  <VelvetLogo size="md" interactive={false} showShadow={false} />
                  <div>
                    <h2 className="font-display text-3xl font-bold text-[#0A3D49] leading-none">
                      {store.settings.clinicName}
                    </h2>
                    <p className="text-sm font-semibold text-[#071E26] mt-1">{store.settings.doctorName}</p>
                    <p className="text-xs text-[#526C76]">{store.settings.address}</p>
                    <p className="text-xs font-mono text-[#526C76]" dir="ltr">{store.settings.phone}</p>
                  </div>
                </div>
                <div className="text-end">
                  <div className="text-xs uppercase tracking-widest text-[#0891A5] font-semibold">
                    {lang === 'ar' ? 'فاتورة طبية' : 'FACTURE'}
                  </div>
                  <div className="font-mono text-xl font-bold mt-1">{printInvoice.number}</div>
                  <div className="font-mono text-xs text-[#526C76] mt-1">{printInvoice.date}</div>
                </div>
              </div>

              {/* Patient Info */}
              <div className="grid grid-cols-2 gap-6 text-sm">
                <div>
                  <div className="text-xs uppercase text-[#526C76] mb-1">
                    {lang === 'ar' ? 'بيانات المريض' : 'Patient'}
                  </div>
                  {(() => {
                    const p = getPatient(printInvoice.patientId);
                    return p ? (
                      <>
                        <div className="font-semibold text-base">{p.firstName} {p.lastName}</div>
                        <div className="text-xs font-mono text-[#526C76]">{p.code}</div>
                        <div className="text-xs font-mono text-[#526C76]" dir="ltr">{p.phone}</div>
                        <div className="text-xs text-[#526C76]">{p.address}</div>
                      </>
                    ) : null;
                  })()}
                </div>
                <div className="text-end">
                  <div className="text-xs uppercase text-[#526C76] mb-1">
                    {lang === 'ar' ? 'حالة الفاتورة' : 'Statut'}
                  </div>
                  <div className={`text-sm font-bold ${INVOICE_STATUS_COLOR[getInvoiceStatus(printInvoice)]}`}>
                    {INVOICE_STATUS_LABELS[lang][getInvoiceStatus(printInvoice)]}
                  </div>
                </div>
              </div>

              {/* Line Items */}
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="bg-[#F0F8FA] text-[#0A3D49] text-xs font-semibold">
                    <th className="text-start px-3 py-2.5 border-b border-[#0A3D49]/15">
                      {lang === 'ar' ? 'البيان' : 'Description'}
                    </th>
                    <th className="text-center px-3 py-2.5 border-b border-[#0A3D49]/15">
                      {lang === 'ar' ? 'الكمية' : 'Qté'}
                    </th>
                    <th className="text-end px-3 py-2.5 border-b border-[#0A3D49]/15">
                      {lang === 'ar' ? 'السعر الوحدوي' : 'P.U.'}
                    </th>
                    <th className="text-end px-3 py-2.5 border-b border-[#0A3D49]/15">
                      {lang === 'ar' ? 'المجموع' : 'Montant'}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {printInvoice.items.map((item) => (
                    <tr key={item.id} className="border-b border-[#0A3D49]/10">
                      <td className="px-3 py-3">{item.description}</td>
                      <td className="px-3 py-3 text-center font-mono tabular-nums">{item.quantity}</td>
                      <td className="px-3 py-3 text-end font-mono tabular-nums">{formatDZD(item.unitPrice, lang)}</td>
                      <td className="px-3 py-3 text-end font-mono font-semibold tabular-nums">
                        {formatDZD(item.quantity * item.unitPrice, lang)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* Totals */}
              <div className="flex justify-end">
                <div className="w-72 space-y-2 text-sm">
                  <div className="flex justify-between font-mono">
                    <span className="font-sans text-[#526C76]">{lang === 'ar' ? 'الإجمالي' : 'Total'}</span>
                    <span className="font-bold tabular-nums">{formatDZD(getInvoiceTotal(printInvoice), lang)}</span>
                  </div>
                  <div className="flex justify-between font-mono text-emerald-700">
                    <span className="font-sans">{lang === 'ar' ? 'المبلغ المدفوع' : 'Montant payé'}</span>
                    <span className="font-semibold tabular-nums">{formatDZD(getInvoicePaid(printInvoice), lang)}</span>
                  </div>
                  <div className="flex justify-between font-mono pt-2 border-t border-[#0A3D49] text-base">
                    <span className="font-sans font-semibold">{lang === 'ar' ? 'الرصيد المتبقي' : 'Solde restant'}</span>
                    <span className="font-bold tabular-nums text-[#0A3D49]">
                      {formatDZD(Math.max(0, getInvoiceTotal(printInvoice) - getInvoicePaid(printInvoice)), lang)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="pt-6 border-t border-[#0A3D49]/15 text-xs text-[#526C76] text-center">
                {store.settings.invoiceFooter}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Printable Payment Receipt Modal */}
      {printReceipt && (
        <div className="fixed inset-0 z-50 bg-[#071E26]/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 sm:p-8 shadow-2xl print-invoice-surface space-y-6">
            <div className="flex items-center justify-between no-print">
              <span className="text-xs font-semibold text-[#526C76]">
                {lang === 'ar' ? 'معاينة إيصال الدفع' : lang === 'en' ? 'Payment receipt preview' : 'Aperçu du reçu de paiement'}
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#0A3D49] text-white text-xs font-semibold hover:bg-[#0E5261]"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>{lang === 'ar' ? 'طباعة' : 'Imprimer'}</span>
                </button>
                <button onClick={() => setPrintReceipt(null)} className="p-1.5 text-[#526C76] hover:text-[#071E26]">
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between pb-4 border-b-2 border-[#0A3D49]">
              <div className="flex items-center gap-3">
                <VelvetLogo size="sm" interactive={false} showShadow={false} />
                <div>
                  <div className="font-display text-xl font-bold text-[#0A3D49] leading-none">
                    {store.settings.clinicName}
                  </div>
                  <div className="text-xs text-[#526C76] mt-0.5">{store.settings.doctorName}</div>
                </div>
              </div>
              <div className="text-end">
                <div className="text-[10px] uppercase tracking-widest text-[#0891A5] font-semibold">
                  {lang === 'ar' ? 'إيصال دفع' : lang === 'en' ? 'RECEIPT' : 'REÇU'}
                </div>
                <div className="font-mono text-sm font-bold text-[#071E26]">{printReceipt.payment.reference}</div>
              </div>
            </div>

            <div className="space-y-2.5 text-sm">
              <div className="flex justify-between">
                <span className="text-[#526C76]">{lang === 'ar' ? 'التاريخ' : 'Date'}</span>
                <span className="font-mono font-medium">{printReceipt.payment.date}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#526C76]">{lang === 'ar' ? 'المريض' : 'Patient'}</span>
                <span className="font-semibold">
                  {(() => {
                    const p = getPatient(printReceipt.invoice.patientId);
                    return p ? `${p.firstName} ${p.lastName}` : '—';
                  })()}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#526C76]">{lang === 'ar' ? 'الفاتورة المرتبطة' : 'Facture'}</span>
                <span className="font-mono">{printReceipt.invoice.number}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#526C76]">{lang === 'ar' ? 'طريقة الدفع' : 'Mode'}</span>
                <span>{methodLabel(printReceipt.payment.method)}</span>
              </div>
              <div className="flex justify-between pt-3 border-t border-[#0A3D49]/15 text-base font-bold">
                <span className="text-[#071E26]">{lang === 'ar' ? 'المبلغ المستلم' : 'Montant reçu'}</span>
                <span className="font-mono text-emerald-700 tabular-nums">
                  {formatDZD(printReceipt.payment.amount, lang)}
                </span>
              </div>
            </div>

            <div className="pt-4 border-t border-[#0A3D49]/10 text-[11px] text-[#526C76] text-center">
              {store.settings.address} · {store.settings.phone}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
