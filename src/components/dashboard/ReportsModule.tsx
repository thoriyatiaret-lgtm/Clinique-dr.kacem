import React, { useState, useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { useClinic, getInvoiceTotal, getInvoicePaid } from '../../store/ClinicContext';
import { formatDZD } from '../../constants/media';
import { TREATMENT_LABELS } from '../../i18n/translations';
import type { TreatmentCategory } from '../../types/clinic';

const PIE_COLORS = ['#0A3D49', '#00A8B5', '#C6A972', '#0E5261', '#64748B', '#0891A5'];

export const ReportsModule: React.FC = () => {
  const { store, lang } = useClinic();
  const [range, setRange] = useState<'30d' | '90d' | '12m' | 'all'>('90d');

  const cutoffDate = useMemo(() => {
    if (range === 'all') return '2000-01-01';
    const d = new Date();
    const days = range === '30d' ? 30 : range === '90d' ? 90 : 365;
    d.setDate(d.getDate() - days);
    return d.toISOString().split('T')[0];
  }, [range]);

  const revenueByMonth = useMemo(() => {
    const map = new Map<string, { month: string; billed: number; collected: number }>();
    store.invoices.forEach((inv) => {
      if (inv.date >= cutoffDate) {
        const key = inv.date.slice(0, 7);
        const curr = map.get(key) ?? { month: key, billed: 0, collected: 0 };
        curr.billed += getInvoiceTotal(inv);
        map.set(key, curr);
      }
      inv.payments.forEach((p) => {
        if (p.date >= cutoffDate) {
          const key = p.date.slice(0, 7);
          const curr = map.get(key) ?? { month: key, billed: 0, collected: 0 };
          curr.collected += p.amount;
          map.set(key, curr);
        }
      });
    });
    return Array.from(map.values()).sort((a, b) => a.month.localeCompare(b.month));
  }, [store.invoices, cutoffDate]);

  const topTreatments = useMemo(() => {
    const counts = new Map<TreatmentCategory, { name: string; count: number; revenue: number }>();
    store.treatments
      .filter((t) => t.date >= cutoffDate)
      .forEach((t) => {
        const curr = counts.get(t.category) ?? {
          name: TREATMENT_LABELS[lang][t.category].split(' ')[0],
          count: 0,
          revenue: 0,
        };
        curr.count += 1;
        curr.revenue += t.cost;
        counts.set(t.category, curr);
      });
    return Array.from(counts.values()).sort((a, b) => b.count - a.count);
  }, [store.treatments, cutoffDate, lang]);

  const paymentMethods = useMemo(() => {
    const map = new Map<string, number>();
    store.invoices.forEach((inv) => {
      inv.payments.forEach((p) => {
        if (p.date >= cutoffDate) {
          map.set(p.method, (map.get(p.method) ?? 0) + p.amount);
        }
      });
    });
    return Array.from(map.entries()).map(([method, value]) => ({
      name:
        method === 'cash'
          ? lang === 'ar' ? 'نقداً' : 'Espèces'
          : method === 'card'
            ? lang === 'ar' ? 'بطاقة' : 'Carte'
            : method === 'transfer'
              ? lang === 'ar' ? 'تحويل' : 'Virement'
              : lang === 'ar' ? 'شيك' : 'Chèque',
      value,
    }));
  }, [store.invoices, cutoffDate, lang]);

  const patientGrowth = useMemo(() => {
    const map = new Map<string, number>();
    store.patients.forEach((p) => {
      const m = p.createdAt.slice(0, 7);
      map.set(m, (map.get(m) ?? 0) + 1);
    });
    let cumulative = 0;
    return Array.from(map.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([month, added]) => {
        cumulative += added;
        return { month, added, cumulative };
      });
  }, [store.patients]);

  const outstandingPatients = useMemo(() => {
    return store.patients
      .map((p) => {
        const due = store.invoices
          .filter((i) => i.patientId === p.id)
          .reduce((acc, inv) => acc + Math.max(0, getInvoiceTotal(inv) - getInvoicePaid(inv)), 0);
        return { patient: p, due };
      })
      .filter((x) => x.due > 0)
      .sort((a, b) => b.due - a.due);
  }, [store.patients, store.invoices]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#071E26]">
            {lang === 'ar' ? 'التقارير والإحصائيات' : lang === 'en' ? 'Reports & analytics' : 'Rapports & statistiques'}
          </h1>
          <p className="text-xs text-[#526C76] mt-0.5">
            {lang === 'ar' ? 'جميع الأرقام مستخرجة مباشرة من بيانات العرض الفعلية.' : 'Toutes les métriques sont calculées en direct sur les données de démonstration.'}
          </p>
        </div>

        <div className="inline-flex items-center p-1 rounded-lg bg-[#E6F4F7] self-start">
          {([
            { id: '30d', label: '30j' },
            { id: '90d', label: '90j' },
            { id: '12m', label: '12m' },
            { id: 'all', label: lang === 'ar' ? 'الكل' : 'Tout' },
          ] as const).map((f) => (
            <button
              key={f.id}
              onClick={() => setRange(f.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold ${
                range === f.id ? 'bg-white text-[#0A3D49] shadow-sm' : 'text-[#526C76]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-5">
        {/* Monthly Revenue */}
        <div className="lg:col-span-7 bg-white border border-[#0A3D49]/12 rounded-2xl p-5">
          <h2 className="text-sm font-semibold text-[#071E26] mb-4">
            {lang === 'ar' ? 'الإيرادات الشهرية (مفوتر مقابل محصل)' : 'Revenus mensuels (Facturé vs Encaissé)'}
          </h2>
          <div className="h-64" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={revenueByMonth}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#526C76' }} />
                <YAxis tick={{ fontSize: 11, fill: '#526C76' }} tickFormatter={(v) => `${Math.round(v / 1000)}k`} />
                <Tooltip formatter={(v: unknown) => [formatDZD(Number(v), lang), '']} />
                <Bar dataKey="billed" name="Facturé" fill="#0A3D49" radius={[4, 4, 0, 0]} />
                <Bar dataKey="collected" name="Encaissé" fill="#00A8B5" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Payment Methods Breakdown */}
        <div className="lg:col-span-5 bg-white border border-[#0A3D49]/12 rounded-2xl p-5">
          <h2 className="text-sm font-semibold text-[#071E26] mb-4">
            {lang === 'ar' ? 'طرق الدفع' : 'Répartition des paiements'}
          </h2>
          <div className="h-64" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={paymentMethods} dataKey="value" nameKey="name" innerRadius={55} outerRadius={88} paddingAngle={3}>
                  {paymentMethods.map((_, idx) => (
                    <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(v: unknown) => [formatDZD(Number(v), lang), '']} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap justify-center gap-3 text-xs mt-1">
            {paymentMethods.map((m, idx) => (
              <span key={m.name} className="inline-flex items-center gap-1.5 text-[#3B5560]">
                <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }} />
                {m.name}
              </span>
            ))}
          </div>
        </div>

        {/* Patient Growth */}
        <div className="lg:col-span-6 bg-white border border-[#0A3D49]/12 rounded-2xl p-5">
          <h2 className="text-sm font-semibold text-[#071E26] mb-4">
            {lang === 'ar' ? 'نمو قاعدة المرضى' : 'Croissance du fichier patients'}
          </h2>
          <div className="h-56" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={patientGrowth}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#526C76' }} />
                <YAxis tick={{ fontSize: 11, fill: '#526C76' }} allowDecimals={false} />
                <Tooltip />
                <Line type="monotone" dataKey="cumulative" name="Total" stroke="#00A8B5" strokeWidth={2.5} dot={{ r: 4, fill: '#0A3D49' }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Top Treatments */}
        <div className="lg:col-span-6 bg-white border border-[#0A3D49]/12 rounded-2xl p-5">
          <h2 className="text-sm font-semibold text-[#071E26] mb-4">
            {lang === 'ar' ? 'العلاجات الأكثر طلباً' : 'Actes les plus fréquents'}
          </h2>
          <div className="space-y-3">
            {topTreatments.slice(0, 6).map((t) => {
              const max = topTreatments[0]?.count || 1;
              return (
                <div key={t.name} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#071E26]">{t.name}</span>
                    <span className="font-mono text-[#526C76] tabular-nums">
                      {t.count} · {formatDZD(t.revenue, lang)}
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-[#E6F4F7] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#0A3D49]"
                      style={{ width: `${Math.round((t.count / max) * 100)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Outstanding Balances */}
      <div className="bg-white border border-[#0A3D49]/12 rounded-2xl p-5">
        <h2 className="text-sm font-semibold text-[#071E26] mb-3">
          {lang === 'ar' ? 'الأرصدة المتبقية للتحصيل' : 'Soldes restants par patient'}
        </h2>
        {outstandingPatients.length === 0 ? (
          <p className="text-sm text-[#526C76] py-4">
            {lang === 'ar' ? 'جميع الفواتير مدفوعة.' : 'Toutes les factures sont soldées.'}
          </p>
        ) : (
          <div className="divide-y divide-[#0A3D49]/8">
            {outstandingPatients.map(({ patient, due }) => (
              <div key={patient.id} className="py-2.5 flex items-center justify-between text-sm">
                <div>
                  <span className="font-medium text-[#071E26]">{patient.firstName} {patient.lastName}</span>
                  <span className="text-xs font-mono text-[#526C76] ms-2">{patient.code}</span>
                </div>
                <span className="font-mono font-bold text-amber-700 tabular-nums">{formatDZD(due, lang)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
