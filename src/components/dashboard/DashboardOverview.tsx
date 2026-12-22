import React, { useMemo, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Users,
  UserPlus,
  CalendarClock,
  Clock,
  XCircle,
  Wallet,
  TrendingUp,
  Plus,
  Scan,
  FileText,
  ArrowUpRight,
  CreditCard,
  Globe,
  Activity,
  Sparkles,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { useClinic, getInvoiceTotal, getInvoicePaid } from '../../store/ClinicContext';
import { formatDZD, APPOINTMENT_STATUS_COLOR } from '../../constants/media';
import { APPT_STATUS_LABELS, TREATMENT_LABELS } from '../../i18n/translations';
import { SpotlightCard } from '../fx/LuxuryUI';
import type { AppointmentStatus, DashboardSection, TreatmentCategory } from '../../types/clinic';

interface AnimatedNumberProps {
  value: number;
  formatter?: (n: number) => string;
}

const AnimatedNumber: React.FC<AnimatedNumberProps> = ({ value, formatter }) => {
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    const start = display;
    const diff = value - start;
    if (diff === 0) return;
    const duration = 420;
    const t0 = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplay(Math.round(start + diff * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);

  return <>{formatter ? formatter(display) : display}</>;
};

const STATUS_PIE_COLORS: Record<AppointmentStatus, string> = {
  scheduled: '#0E5261',
  confirmed: '#00A8B5',
  waiting: '#D97706',
  completed: '#10B981',
  cancelled: '#E11D48',
};

const DARK_TOOLTIP_STYLE = {
  backgroundColor: '#071E26',
  border: '1px solid rgba(198,169,114,0.45)',
  borderRadius: 12,
  color: '#FFFFFF',
  fontSize: 12,
  boxShadow: '0 14px 30px -10px rgba(4,19,24,0.65)',
};

interface DashboardOverviewProps {
  onNavigate: (section: DashboardSection, patientId?: string) => void;
}

export const DashboardOverview: React.FC<DashboardOverviewProps> = ({ onNavigate }) => {
  const { store, lang } = useClinic();
  const todayStr = new Date().toISOString().split('T')[0];
  const [timelineFilter, setTimelineFilter] = useState<'all' | AppointmentStatus>('all');
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(id);
  }, []);

  const formattedClock = now.toLocaleTimeString(
    lang === 'ar' ? 'ar-DZ' : lang === 'en' ? 'en-US' : 'fr-FR',
    { hour: '2-digit', minute: '2-digit' }
  );
  const formattedDate = now.toLocaleDateString(
    lang === 'ar' ? 'ar-DZ' : lang === 'en' ? 'en-US' : 'fr-FR',
    { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }
  );

  const stats = useMemo(() => {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const cutoff = thirtyDaysAgo.toISOString().split('T')[0];

    const newPatients = store.patients.filter((p) => p.createdAt >= cutoff).length;
    const todayAppts = store.appointments.filter(
      (a) => a.date === todayStr && a.status !== 'cancelled'
    );
    const pendingAppts = store.appointments.filter(
      (a) => a.status === 'scheduled' || a.status === 'waiting'
    );
    const cancelledAppts = store.appointments.filter((a) => a.status === 'cancelled');

    let totalInvoiced = 0;
    let totalCollected = 0;
    let monthlyRevenue = 0;
    store.invoices.forEach((inv) => {
      totalInvoiced += getInvoiceTotal(inv);
      totalCollected += getInvoicePaid(inv);
      inv.payments.forEach((p) => {
        if (p.date >= cutoff) monthlyRevenue += p.amount;
      });
    });
    const outstanding = Math.max(0, totalInvoiced - totalCollected);
    const collectionRate =
      totalInvoiced > 0 ? Math.min(100, Math.round((totalCollected / totalInvoiced) * 100)) : 100;

    return {
      totalPatients: store.patients.length,
      newPatients,
      todayAppts: todayAppts.sort((a, b) => a.time.localeCompare(b.time)),
      pendingCount: pendingAppts.length,
      cancelledCount: cancelledAppts.length,
      outstanding,
      monthlyRevenue,
      totalCollected,
      totalInvoiced,
      collectionRate,
    };
  }, [store, todayStr]);

  const visibleTodayAppts = useMemo(() => {
    if (timelineFilter === 'all') return stats.todayAppts;
    return store.appointments
      .filter((a) => a.date === todayStr && a.status === timelineFilter)
      .sort((a, b) => a.time.localeCompare(b.time));
  }, [stats.todayAppts, store.appointments, todayStr, timelineFilter]);

  // Live revenue timeline built from actual payments
  const revenueChartData = useMemo(() => {
    const buckets: Array<{ label: string; collected: number; billed: number }> = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setDate(1);
      d.setMonth(d.getMonth() - i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleDateString(
        lang === 'ar' ? 'ar-DZ' : lang === 'en' ? 'en-US' : 'fr-FR',
        { month: 'short' }
      );
      let collected = 0;
      let billed = 0;
      store.invoices.forEach((inv) => {
        if (inv.date.startsWith(key)) billed += getInvoiceTotal(inv);
        inv.payments.forEach((p) => {
          if (p.date.startsWith(key)) collected += p.amount;
        });
      });
      buckets.push({ label, collected, billed });
    }
    return buckets;
  }, [store.invoices, lang]);

  // Appointment Status Donut Data
  const statusPieData = useMemo(() => {
    const counts: Record<AppointmentStatus, number> = {
      scheduled: 0,
      confirmed: 0,
      waiting: 0,
      completed: 0,
      cancelled: 0,
    };
    store.appointments.forEach((a) => {
      counts[a.status] += 1;
    });
    return (Object.keys(counts) as AppointmentStatus[])
      .filter((st) => counts[st] > 0)
      .map((st) => ({
        status: st,
        name: APPT_STATUS_LABELS[lang][st],
        value: counts[st],
        color: STATUS_PIE_COLORS[st],
      }));
  }, [store.appointments, lang]);

  // Treatment category distribution
  const treatmentChartData = useMemo(() => {
    const counts = new Map<TreatmentCategory, number>();
    store.treatments.forEach((t) => {
      counts.set(t.category, (counts.get(t.category) ?? 0) + 1);
    });
    return Array.from(counts.entries())
      .map(([cat, count]) => ({
        name: TREATMENT_LABELS[lang][cat].split(' ')[0],
        count,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);
  }, [store.treatments, lang]);

  // Live Patient Activity Feed synthesized from store events
  const activityFeed = useMemo(() => {
    const events: Array<{
      id: string;
      date: string;
      title: string;
      meta: string;
      icon: 'web' | 'patient' | 'payment' | 'treatment';
      section: DashboardSection;
      patientId?: string;
    }> = [];

    store.appointments
      .filter((a) => a.source === 'website')
      .slice(0, 3)
      .forEach((a) => {
        const p = store.patients.find((x) => x.id === a.patientId);
        events.push({
          id: `act-web-${a.id}`,
          date: a.createdAt,
          title:
            lang === 'ar'
              ? `حجز عبر الموقع: ${a.patientName || (p ? `${p.firstName} ${p.lastName}` : 'مريض')}`
              : lang === 'en'
                ? `Website booking: ${a.patientName || (p ? `${p.firstName} ${p.lastName}` : 'Patient')}`
                : `RDV depuis le site : ${a.patientName || (p ? `${p.firstName} ${p.lastName}` : 'Patient')}`,
          meta: `${a.date} · ${a.time}${a.bookingRef ? ` (${a.bookingRef})` : ''}`,
          icon: 'web',
          section: 'appointments',
        });
      });

    store.invoices.forEach((inv) => {
      const p = store.patients.find((x) => x.id === inv.patientId);
      inv.payments.slice(-2).forEach((pay) => {
        events.push({
          id: `act-pay-${pay.id}`,
          date: pay.date,
          title:
            lang === 'ar'
              ? `دفعة مستلمة: ${p ? `${p.firstName} ${p.lastName}` : inv.number}`
              : lang === 'en'
                ? `Payment recorded: ${p ? `${p.firstName} ${p.lastName}` : inv.number}`
                : `Paiement encaissé : ${p ? `${p.firstName} ${p.lastName}` : inv.number}`,
          meta: `${formatDZD(pay.amount, lang)} · ${inv.number}`,
          icon: 'payment',
          section: 'payments',
        });
      });
    });

    store.patients.slice(0, 4).forEach((p) => {
      events.push({
        id: `act-pat-${p.id}`,
        date: p.createdAt,
        title: `${p.firstName} ${p.lastName}`,
        meta: `${p.code} · ${lang === 'ar' ? 'ملف مريض مسجل' : lang === 'en' ? 'Patient record' : 'Dossier patient'}`,
        icon: 'patient',
        section: 'patients',
        patientId: p.id,
      });
    });

    return events.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 7);
  }, [store, lang]);

  const getPatientLabel = (patientId: string, fallback?: string) => {
    const p = store.patients.find((x) => x.id === patientId);
    return p ? `${p.firstName} ${p.lastName}` : fallback || 'Patient';
  };

  // SVG radial gauge geometry for Collection Rate
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (stats.collectionRate / 100) * circumference;

  const totalAppts = Math.max(1, store.appointments.length);
  const kpiCards = [
    {
      label: lang === 'ar' ? 'إجمالي المرضى' : lang === 'en' ? 'Total patients' : 'Total patients',
      value: <AnimatedNumber value={stats.totalPatients} />,
      icon: Users,
      section: 'patients' as DashboardSection,
      chip: 'from-[#0A3D49] to-[#0E5261] text-white',
      bar: 'from-[#0A3D49] to-[#00A8B5]',
      ratio: 100,
      text: 'text-[#071E26]',
    },
    {
      label: lang === 'ar' ? 'مرضى جدد (30ي)' : lang === 'en' ? 'New (30d)' : 'Nouveaux (30j)',
      value: <AnimatedNumber value={stats.newPatients} />,
      icon: UserPlus,
      section: 'patients' as DashboardSection,
      chip: 'from-[#00A8B5] to-[#0891A5] text-white',
      bar: 'from-[#00A8B5] to-[#7DE8F2]',
      ratio: Math.min(100, Math.round((stats.newPatients / Math.max(1, stats.totalPatients)) * 100)),
      text: 'text-[#0891A5]',
    },
    {
      label: lang === 'ar' ? 'مواعيد اليوم' : lang === 'en' ? 'Today' : 'RDV aujourd’hui',
      value: <AnimatedNumber value={stats.todayAppts.length} />,
      icon: CalendarClock,
      section: 'appointments' as DashboardSection,
      chip: 'from-indigo-600 to-cyan-600 text-white',
      bar: 'from-indigo-500 to-[#00A8B5]',
      ratio: Math.min(100, Math.round((stats.todayAppts.length / totalAppts) * 320)),
      text: 'text-indigo-900',
    },
    {
      label: lang === 'ar' ? 'قيد الانتظار' : lang === 'en' ? 'Pending' : 'En attente',
      value: <AnimatedNumber value={stats.pendingCount} />,
      icon: Clock,
      section: 'appointments' as DashboardSection,
      chip: 'from-amber-500 to-orange-500 text-white',
      bar: 'from-amber-400 to-orange-500',
      ratio: Math.min(100, Math.round((stats.pendingCount / totalAppts) * 180)),
      text: stats.pendingCount > 0 ? 'text-amber-700' : 'text-[#071E26]',
    },
    {
      label: lang === 'ar' ? 'ملغاة' : lang === 'en' ? 'Cancelled' : 'Annulés',
      value: <AnimatedNumber value={stats.cancelledCount} />,
      icon: XCircle,
      section: 'appointments' as DashboardSection,
      chip: 'from-rose-500 to-pink-600 text-white',
      bar: 'from-rose-400 to-rose-600',
      ratio: Math.min(100, Math.round((stats.cancelledCount / totalAppts) * 200)),
      text: stats.cancelledCount > 0 ? 'text-rose-700' : 'text-[#071E26]',
    },
    {
      label: lang === 'ar' ? 'الرصيد المتبقي' : lang === 'en' ? 'Outstanding' : 'Reste dû',
      value: <AnimatedNumber value={stats.outstanding} formatter={(n) => formatDZD(n, lang)} />,
      icon: Wallet,
      section: 'invoices' as DashboardSection,
      chip: 'from-[#C6A972] to-[#A68448] text-white',
      bar: 'from-[#C6A972] to-[#D9BE86]',
      ratio: stats.totalInvoiced > 0 ? Math.min(100, Math.round((stats.outstanding / stats.totalInvoiced) * 100)) : 0,
      text: stats.outstanding > 0 ? 'text-[#8C6A2E]' : 'text-[#071E26]',
    },
    {
      label: lang === 'ar' ? 'إيرادات 30 يوم' : lang === 'en' ? '30d revenue' : 'Recettes 30j',
      value: <AnimatedNumber value={stats.monthlyRevenue} formatter={(n) => formatDZD(n, lang)} />,
      icon: TrendingUp,
      section: 'reports' as DashboardSection,
      chip: 'from-emerald-600 to-teal-500 text-white',
      bar: 'from-emerald-500 to-[#00A8B5]',
      ratio: stats.totalInvoiced > 0 ? Math.min(100, Math.round((stats.monthlyRevenue / stats.totalInvoiced) * 100)) : 100,
      text: 'text-emerald-700',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Executive Command Banner — Animated Petroleum Mesh Cockpit */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="relative velvet-mesh-banner rounded-3xl p-6 sm:p-8 text-white overflow-hidden border border-[#C6A972]/35 shadow-[0_28px_60px_-24px_rgba(4,19,24,0.65)]"
      >
        {/* Subtle volumetric sheen glows */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -end-20 w-80 h-80 rounded-full opacity-40"
          style={{
            background:
              'radial-gradient(circle, rgba(0,210,224,0.45) 0%, rgba(198,169,114,0.16) 45%, transparent 72%)',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-28 start-10 w-72 h-72 rounded-full opacity-25"
          style={{
            background:
              'radial-gradient(circle, rgba(198,169,114,0.5) 0%, transparent 70%)',
          }}
        />

        <div className="relative z-10 flex flex-col xl:flex-row xl:items-center justify-between gap-6">
          {/* Left Identity & Live Date/Clock */}
          <div className="flex items-start sm:items-center gap-4 sm:gap-5">
            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-gradient-to-br from-[#00A8B5] to-[#0A3D49] border border-[#C6A972]/50 shadow-[0_12px_30px_-8px_rgba(0,168,181,0.7)] flex items-center justify-center shrink-0">
              <span className="font-display text-2xl sm:text-3xl font-bold text-[#F5E6C8]">
                KB
              </span>
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-[#D9BE86] font-semibold">
                <Sparkles className="w-3.5 h-3.5 text-[#7DE8F2]" />
                <span>Velvet Dental Clinic · Tiaret</span>
              </div>
              <h1 className="font-display text-2xl sm:text-4xl font-semibold text-white mt-1 leading-tight">
                {lang === 'ar'
                  ? 'مرحباً، د. قاسم بوبكر'
                  : lang === 'en'
                    ? 'Welcome, Dr. Kacem Boubakeur'
                    : 'Bonjour, Dr. Kacem Boubakeur'}
              </h1>
              <p className="text-xs sm:text-sm text-white/75 mt-1 capitalize">
                {formattedDate} · <span className="font-mono text-[#7DE8F2] tabular-nums">{formattedClock}</span>
              </p>
            </div>
          </div>

          {/* Right: Animated SVG Radial Collection Gauge + Quick Actions */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 sm:gap-6">
            {/* Radial Collection Rate Gauge */}
            <div className="flex items-center gap-3.5 px-4 py-3 rounded-2xl bg-[#041318]/60 border border-white/15">
              <div className="relative w-[88px] h-[88px] shrink-0">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 96 96">
                  <circle
                    cx="48"
                    cy="48"
                    r={radius}
                    fill="none"
                    stroke="rgba(255,255,255,0.12)"
                    strokeWidth="7"
                  />
                  <motion.circle
                    cx="48"
                    cy="48"
                    r={radius}
                    fill="none"
                    stroke="url(#velvetGaugeGrad)"
                    strokeWidth="7"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    initial={{ strokeDashoffset: circumference }}
                    animate={{ strokeDashoffset: dashOffset }}
                    transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
                  />
                  <defs>
                    <linearGradient id="velvetGaugeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#00D2E0" />
                      <stop offset="100%" stopColor="#D9BE86" />
                    </linearGradient>
                  </defs>
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="font-mono text-base font-bold text-white tabular-nums">
                    {stats.collectionRate}%
                  </span>
                </div>
              </div>
              <div>
                <div className="text-[11px] uppercase tracking-[0.12em] text-[#D9BE86] font-semibold">
                  {lang === 'ar' ? 'التحصيل' : lang === 'en' ? 'Collection' : 'Encaissement'}
                </div>
                <div className="font-mono text-sm font-bold text-white tabular-nums mt-0.5">
                  {formatDZD(stats.totalCollected, lang)}
                </div>
                <div className="text-[11px] text-white/60 mt-0.5">
                  {lang === 'ar' ? 'من أصل' : lang === 'en' ? 'of' : 'sur'}{' '}
                  {formatDZD(stats.totalInvoiced, lang)}
                </div>
              </div>
            </div>

            {/* Crisp Quick Action Stack */}
            <div className="flex flex-wrap sm:flex-col gap-2">
              <button
                onClick={() => onNavigate('dental_chart')}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[#00A8B5] hover:bg-[#0891A5] text-white text-xs font-semibold transition-all shadow-[0_10px_26px_-8px_rgba(0,168,181,0.75)] whitespace-nowrap"
              >
                <Scan className="w-3.5 h-3.5" />
                <span>
                  {lang === 'ar' ? 'مخطط الأسنان' : lang === 'en' ? 'Dental chart' : 'Odontogramme'}
                </span>
              </button>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => onNavigate('appointments')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/18 border border-white/20 text-white text-xs font-semibold transition-colors whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5 text-[#7DE8F2]" />
                  <span>
                    {lang === 'ar' ? 'موعد' : lang === 'en' ? 'New visit' : 'RDV'}
                  </span>
                </button>
                <button
                  onClick={() => onNavigate('invoices')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/18 border border-[#C6A972]/40 text-[#F5E6C8] text-xs font-semibold transition-colors whitespace-nowrap"
                >
                  <FileText className="w-3.5 h-3.5 text-[#D9BE86]" />
                  <span>
                    {lang === 'ar' ? 'فاتورة' : lang === 'en' ? 'Invoice' : 'Facture'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* 7 Bold Jewel-Toned KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 gap-3.5">
        {kpiCards.map((card, i) => {
          const Icon = card.icon;
          return (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.36, delay: i * 0.045, ease: [0.16, 1, 0.3, 1] }}
            >
              <SpotlightCard
                onClick={() => onNavigate(card.section)}
                className="h-full p-4 rounded-2xl bg-white border border-[#0A3D49]/10 hover:border-[#00A8B5]/60 hover:-translate-y-1 shadow-[0_10px_28px_-20px_rgba(10,61,73,0.4)] hover:shadow-[0_18px_36px_-18px_rgba(0,168,181,0.42)] transition-all duration-250 group flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <div
                      className={`w-9 h-9 rounded-xl bg-gradient-to-br ${card.chip} shadow-md flex items-center justify-center shrink-0 transition-transform duration-250 group-hover:scale-110`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <ArrowUpRight className="w-3.5 h-3.5 text-[#526C76]/45 group-hover:text-[#00A8B5] transition-colors shrink-0" />
                  </div>
                  <div className="text-[11px] font-medium text-[#526C76] truncate">
                    {card.label}
                  </div>
                  <div className={`font-mono text-sm sm:text-base font-bold tabular-nums truncate mt-1 ${card.text}`}>
                    {card.value}
                  </div>
                </div>
                <div className="mt-3 h-1 w-full rounded-full bg-[#EDF3F5] overflow-hidden">
                  <div
                    className={`h-full rounded-full bg-gradient-to-r ${card.bar} transition-all duration-500`}
                    style={{ width: `${Math.max(12, card.ratio)}%` }}
                  />
                </div>
              </SpotlightCard>
            </motion.div>
          );
        })}
      </div>

      {/* Charts Row: Revenue AreaChart + Appointment Status Donut */}
      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 bg-white border border-[#0A3D49]/10 rounded-2xl p-6 shadow-[0_14px_38px_-26px_rgba(10,61,73,0.35)]">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
            <div>
              <h2 className="text-base font-semibold text-[#071E26]">
                {lang === 'ar'
                  ? 'تطور الإيرادات والفوترة (د.ج)'
                  : lang === 'en'
                    ? 'Revenue & billed activity (DZD)'
                    : 'Évolution recettes & facturation (DZD)'}
              </h2>
              <p className="text-xs text-[#526C76] mt-0.5">
                {lang === 'ar'
                  ? 'محسوب مباشرة من الفواتير والدفعات المسجلة'
                  : lang === 'en'
                    ? 'Calculated live from recorded invoices & payments'
                    : 'Calculé en direct à partir des factures et paiements'}
              </p>
            </div>
            <button
              onClick={() => onNavigate('reports')}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#E6F4F7] hover:bg-[#00A8B5] hover:text-white text-[#0A3D49] text-xs font-semibold transition-colors whitespace-nowrap"
            >
              <span>{lang === 'ar' ? 'التقارير' : lang === 'en' ? 'Full reports' : 'Voir rapports'}</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="h-64 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={revenueChartData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="velvetTealGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#00A8B5" stopOpacity={0.38} />
                    <stop offset="95%" stopColor="#00A8B5" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="velvetGoldGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#C6A972" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#C6A972" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E7EEF1" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#526C76' }} />
                <YAxis tick={{ fontSize: 11, fill: '#526C76' }} tickFormatter={(v) => `${Math.round(v / 1000)}k`} />
                <Tooltip
                  formatter={(value: unknown) => [formatDZD(Number(value), lang), '']}
                  contentStyle={DARK_TOOLTIP_STYLE}
                  itemStyle={{ color: '#FFFFFF' }}
                  labelStyle={{ color: '#D9BE86', fontWeight: 600, marginBottom: 4 }}
                />
                <Area
                  type="monotone"
                  dataKey="billed"
                  name={lang === 'ar' ? 'مفوتر' : lang === 'en' ? 'Billed' : 'Facturé'}
                  stroke="#C6A972"
                  strokeWidth={2}
                  fill="url(#velvetGoldGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="collected"
                  name={lang === 'ar' ? 'محصّل' : lang === 'en' ? 'Collected' : 'Encaissé'}
                  stroke="#00A8B5"
                  strokeWidth={3}
                  fill="url(#velvetTealGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Appointment Status Donut Chart */}
        <div className="lg:col-span-4 bg-white border border-[#0A3D49]/10 rounded-2xl p-6 shadow-[0_14px_38px_-26px_rgba(10,61,73,0.35)] flex flex-col">
          <div className="mb-3">
            <h2 className="text-base font-semibold text-[#071E26]">
              {lang === 'ar'
                ? 'حالة المواعيد'
                : lang === 'en'
                  ? 'Appointment status'
                  : 'Statut des rendez-vous'}
            </h2>
            <p className="text-xs text-[#526C76] mt-0.5">
              {store.appointments.length}{' '}
              {lang === 'ar' ? 'موعد مسجل' : lang === 'en' ? 'total scheduled' : 'rendez-vous au total'}
            </p>
          </div>
          <div className="relative h-48 w-full flex-1" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusPieData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius="58%"
                  outerRadius="86%"
                  paddingAngle={3}
                  strokeWidth={0}
                >
                  {statusPieData.map((entry) => (
                    <Cell key={entry.status} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={DARK_TOOLTIP_STYLE}
                  itemStyle={{ color: '#FFFFFF' }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-mono text-2xl font-bold text-[#071E26] tabular-nums">
                {store.appointments.length}
              </span>
              <span className="text-[10px] uppercase tracking-wider text-[#526C76]">
                {lang === 'ar' ? 'موعد' : lang === 'en' ? 'Visits' : 'RDV'}
              </span>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 pt-3 border-t border-[#0A3D49]/8">
            {statusPieData.map((s) => (
              <div key={s.status} className="flex items-center justify-between text-[11px] gap-1.5">
                <span className="flex items-center gap-1.5 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: s.color }}
                  />
                  <span className="text-[#3B5560] truncate">{s.name}</span>
                </span>
                <span className="font-mono font-semibold text-[#071E26] tabular-nums">
                  {s.value}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Grid: Today's Timeline + Treatment Mix + Live Activity Feed */}
      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 bg-white border border-[#0A3D49]/10 rounded-2xl p-6 shadow-[0_14px_38px_-26px_rgba(10,61,73,0.35)]">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-semibold text-[#071E26]">
                {lang === 'ar'
                  ? 'برنامج مواعيد اليوم'
                  : lang === 'en'
                    ? 'Today’s timeline'
                    : 'Agenda du jour'}
              </h2>
              <span className="text-xs font-mono text-[#526C76]">{todayStr}</span>
            </div>
            <div className="flex items-center gap-1 overflow-x-auto">
              {(['all', 'scheduled', 'confirmed', 'waiting', 'completed'] as const).map((st) => (
                <button
                  key={st}
                  onClick={() => setTimelineFilter(st)}
                  className={`px-2 py-1 rounded-md text-[10px] font-semibold whitespace-nowrap transition-colors ${
                    timelineFilter === st
                      ? 'bg-[#0A3D49] text-white'
                      : 'bg-[#F0F8FA] text-[#526C76] hover:text-[#0A3D49]'
                  }`}
                >
                  {st === 'all'
                    ? lang === 'ar' ? 'الكل' : lang === 'en' ? 'All' : 'Tous'
                    : APPT_STATUS_LABELS[lang][st]}
                </button>
              ))}
            </div>
          </div>

          {visibleTodayAppts.length === 0 ? (
            <p className="text-sm text-[#526C76] py-8 text-center">
              {lang === 'ar'
                ? 'لا توجد مواعيد مطابقة لهذا اليوم.'
                : lang === 'en'
                  ? 'No matching appointments for today.'
                  : 'Aucun rendez-vous correspondant aujourd’hui.'}
            </p>
          ) : (
            <div className="divide-y divide-[#0A3D49]/8">
              {visibleTodayAppts.map((apt) => (
                <div key={apt.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="px-2 py-1 rounded-lg bg-[#E6F4F7] font-mono text-xs font-bold text-[#0A3D49] tabular-nums shrink-0">
                      {apt.time}
                    </span>
                    <div className="min-w-0">
                      <button
                        onClick={() => onNavigate('patients', apt.patientId)}
                        className="text-sm font-semibold text-[#071E26] hover:text-[#0891A5] transition-colors truncate block"
                      >
                        {getPatientLabel(apt.patientId, apt.patientName)}
                      </button>
                      <div className="text-xs text-[#526C76] truncate">
                        {TREATMENT_LABELS[lang][apt.type]} · {apt.duration} min
                      </div>
                    </div>
                  </div>
                  <span
                    className={`text-[10px] font-semibold px-2.5 py-1 rounded-md border whitespace-nowrap shrink-0 ${APPOINTMENT_STATUS_COLOR[apt.status]}`}
                  >
                    {APPT_STATUS_LABELS[lang][apt.status]}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Treatment Distribution BarChart */}
        <div className="lg:col-span-4 bg-white border border-[#0A3D49]/10 rounded-2xl p-6 shadow-[0_14px_38px_-26px_rgba(10,61,73,0.35)]">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-[#071E26]">
              {lang === 'ar'
                ? 'توزيع العلاجات'
                : lang === 'en'
                  ? 'Top treatments'
                  : 'Répartition des actes'}
            </h2>
            <p className="text-xs text-[#526C76] mt-0.5">
              {store.treatments.length}{' '}
              {lang === 'ar' ? 'إجراء مسجل' : lang === 'en' ? 'recorded treatments' : 'actes enregistrés'}
            </p>
          </div>
          <div className="h-60 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={treatmentChartData} layout="vertical" margin={{ top: 0, right: 16, left: 4, bottom: 0 }}>
                <defs>
                  <linearGradient id="velvetBarGrad" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#0A3D49" />
                    <stop offset="100%" stopColor="#00A8B5" />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E7EEF1" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#526C76' }} allowDecimals={false} />
                <YAxis type="category" dataKey="name" width={78} tick={{ fontSize: 11, fill: '#071E26' }} />
                <Tooltip contentStyle={DARK_TOOLTIP_STYLE} itemStyle={{ color: '#FFFFFF' }} />
                <Bar dataKey="count" fill="url(#velvetBarGrad)" radius={[0, 8, 8, 0]} barSize={18} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Live Patient Activity Feed */}
        <div className="lg:col-span-3 bg-white border border-[#0A3D49]/10 rounded-2xl p-6 shadow-[0_14px_38px_-26px_rgba(10,61,73,0.35)]">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-[#00A8B5]" />
              <h2 className="text-base font-semibold text-[#071E26]">
                {lang === 'ar' ? 'النشاط' : lang === 'en' ? 'Activity' : 'Activité'}
              </h2>
            </div>
            <button
              onClick={() => onNavigate('patients')}
              className="text-xs font-semibold text-[#0891A5] hover:underline"
            >
              {lang === 'ar' ? 'الكل' : lang === 'en' ? 'All' : 'Tout'}
            </button>
          </div>
          <div className="divide-y divide-[#0A3D49]/8">
            {activityFeed.map((ev) => (
              <button
                key={ev.id}
                type="button"
                onClick={() => onNavigate(ev.section, ev.patientId)}
                className="w-full py-2.5 flex items-center justify-between gap-2.5 text-start hover:bg-[#F0F8FA] -mx-2 px-2 rounded-lg transition-colors"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                      ev.icon === 'web'
                        ? 'bg-[#00A8B5]/15 text-[#0891A5]'
                        : ev.icon === 'payment'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-[#0A3D49]/10 text-[#0A3D49]'
                    }`}
                  >
                    {ev.icon === 'web' ? (
                      <Globe className="w-3.5 h-3.5" />
                    ) : ev.icon === 'payment' ? (
                      <CreditCard className="w-3.5 h-3.5" />
                    ) : (
                      <Users className="w-3.5 h-3.5" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#071E26] truncate">{ev.title}</div>
                    <div className="text-[10px] text-[#526C76] font-mono truncate">{ev.meta}</div>
                  </div>
                </div>
                <ArrowUpRight className="w-3.5 h-3.5 text-[#00A8B5] shrink-0" />
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
