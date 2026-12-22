import React, { useState, useMemo, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard,
  Users,
  Calendar,
  FileHeart,
  Scan,
  Stethoscope,
  FileText,
  CreditCard,
  BarChart3,
  Settings,
  LogOut,
  Globe,
  RotateCcw,
  Menu,
  X,
  Search,
  Bell,
  Clock,
  Wallet,
} from 'lucide-react';
import { useClinic, getInvoiceTotal, getInvoicePaid } from '../../store/ClinicContext';
import { UI_COPY, TREATMENT_LABELS } from '../../i18n/translations';
import { formatDZD } from '../../constants/media';
import { VelvetLogo } from '../VelvetLogo';
import { DentalChart } from '../DentalChart';
import { DashboardOverview } from './DashboardOverview';
import { PatientsModule } from './PatientsModule';
import { AppointmentsModule } from './AppointmentsModule';
import { TreatmentsModule } from './TreatmentsModule';
import { BillingModule } from './BillingModule';
import { ReportsModule } from './ReportsModule';
import { SettingsModule } from './SettingsModule';
import type { DashboardSection } from '../../types/clinic';

interface DashboardLayoutProps {
  onBackToWebsite: () => void;
  onLogout: () => void;
}

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({
  onBackToWebsite,
  onLogout,
}) => {
  const { store, lang, setLang, resetDemoData } = useClinic();
  const copy = UI_COPY[lang];
  const [section, setSection] = useState<DashboardSection>('overview');
  const [focusedPatientId, setFocusedPatientId] = useState<string | null>(null);
  const [chartPatientId, setChartPatientId] = useState<string>(store.patients[0]?.id ?? 'pat-01');
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Global patient search state
  const [globalSearch, setGlobalSearch] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const searchRef = useRef<HTMLDivElement | null>(null);

  // Notifications popover state
  const [notifOpen, setNotifOpen] = useState(false);
  const [readNotifIds, setReadNotifIds] = useState<string[]>([]);
  const notifRef = useRef<HTMLDivElement | null>(null);

  // Close popovers on outside click
  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchFocused(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);

  const searchResults = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (!q) return [];
    return store.patients
      .filter(
        (p) =>
          `${p.firstName} ${p.lastName}`.toLowerCase().includes(q) ||
          p.phone.toLowerCase().includes(q) ||
          p.code.toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [globalSearch, store.patients]);

  const notifications = useMemo(() => {
    const items: Array<{
      id: string;
      title: string;
      subtitle: string;
      target: DashboardSection;
      patientId?: string;
      kind: 'booking' | 'pending' | 'balance';
    }> = [];

    // Online bookings
    store.appointments
      .filter((a) => a.source === 'website' && a.status !== 'cancelled')
      .slice(0, 4)
      .forEach((a) => {
        const p = store.patients.find((x) => x.id === a.patientId);
        items.push({
          id: `web-${a.id}`,
          title:
            lang === 'ar'
              ? `حجز إلكتروني جديد: ${a.patientName || (p ? `${p.firstName} ${p.lastName}` : 'مريض')}`
              : lang === 'en'
                ? `Online booking: ${a.patientName || (p ? `${p.firstName} ${p.lastName}` : 'Patient')}`
                : `Réservation en ligne : ${a.patientName || (p ? `${p.firstName} ${p.lastName}` : 'Patient')}`,
          subtitle: `${a.date} · ${a.time} — ${TREATMENT_LABELS[lang][a.type]}${a.bookingRef ? ` (${a.bookingRef})` : ''}`,
          target: 'appointments',
          kind: 'booking',
        });
      });

    // Waiting or scheduled appointments today
    const todayStr = new Date().toISOString().split('T')[0];
    store.appointments
      .filter((a) => a.date === todayStr && (a.status === 'waiting' || a.status === 'scheduled'))
      .slice(0, 3)
      .forEach((a) => {
        const p = store.patients.find((x) => x.id === a.patientId);
        items.push({
          id: `due-${a.id}`,
          title:
            lang === 'ar'
              ? `موعد اليوم يحتاج متابعة: ${p ? `${p.firstName} ${p.lastName}` : a.patientName || ''}`
              : lang === 'en'
                ? `Today’s visit pending: ${p ? `${p.firstName} ${p.lastName}` : a.patientName || ''}`
                : `RDV du jour en attente : ${p ? `${p.firstName} ${p.lastName}` : a.patientName || ''}`,
          subtitle: `${a.time} — ${TREATMENT_LABELS[lang][a.type]}`,
          target: 'appointments',
          kind: 'pending',
        });
      });

    // Top outstanding invoice balance alert
    const unpaidInvs = store.invoices
      .map((inv) => ({ inv, rem: Math.max(0, getInvoiceTotal(inv) - getInvoicePaid(inv)) }))
      .filter((x) => x.rem > 0)
      .sort((a, b) => b.rem - a.rem)
      .slice(0, 2);
    unpaidInvs.forEach(({ inv, rem }) => {
      const p = store.patients.find((x) => x.id === inv.patientId);
      items.push({
        id: `inv-${inv.id}`,
        title:
          lang === 'ar'
            ? `رصيد غير مسدد: ${p ? `${p.firstName} ${p.lastName}` : inv.number}`
            : lang === 'en'
              ? `Balance due: ${p ? `${p.firstName} ${p.lastName}` : inv.number}`
              : `Solde dû : ${p ? `${p.firstName} ${p.lastName}` : inv.number}`,
        subtitle: `${inv.number} — ${formatDZD(rem, lang)}`,
        target: 'invoices',
        kind: 'balance',
      });
    });

    return items;
  }, [store.appointments, store.invoices, store.patients, lang]);

  const unreadCount = notifications.filter((n) => !readNotifIds.includes(n.id)).length;

  const navItems: Array<{ id: DashboardSection; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'overview', label: copy.dashboardOverview, icon: LayoutDashboard },
    { id: 'patients', label: copy.dashboardPatients, icon: Users },
    { id: 'appointments', label: copy.dashboardAppointments, icon: Calendar },
    { id: 'medical_records', label: copy.dashboardRecords, icon: FileHeart },
    { id: 'dental_chart', label: copy.dashboardChart, icon: Scan },
    { id: 'treatments', label: copy.dashboardTreatments, icon: Stethoscope },
    { id: 'invoices', label: copy.dashboardInvoices, icon: FileText },
    { id: 'payments', label: copy.dashboardPayments, icon: CreditCard },
    { id: 'reports', label: copy.dashboardReports, icon: BarChart3 },
    { id: 'settings', label: copy.dashboardSettings, icon: Settings },
  ];

  const handleNavigate = (target: DashboardSection, patientId?: string) => {
    setSection(target);
    if (patientId) {
      setFocusedPatientId(patientId);
      setChartPatientId(patientId);
    } else if (target === 'patients') {
      setFocusedPatientId(null);
    }
    setDrawerOpen(false);
    setSearchFocused(false);
    setGlobalSearch('');
    setNotifOpen(false);
  };

  const sidebarSnapshot = useMemo(() => {
    const todayStr = new Date().toISOString().split('T')[0];
    const todayCount = store.appointments.filter(
      (a) => a.date === todayStr && a.status !== 'cancelled'
    ).length;
    let totalBilled = 0;
    let totalPaid = 0;
    store.invoices.forEach((inv) => {
      totalBilled += getInvoiceTotal(inv);
      totalPaid += getInvoicePaid(inv);
    });
    const collectionPct = totalBilled > 0 ? Math.min(100, Math.round((totalPaid / totalBilled) * 100)) : 100;
    return { todayCount, collectionPct };
  }, [store.appointments, store.invoices]);

  const activeChartPatient =
    store.patients.find((p) => p.id === chartPatientId) ?? store.patients[0];

  const SidebarContent = (
    <div className="relative h-full flex flex-col bg-[#051820] text-white overflow-hidden">
      {/* Subtle top ambient radial turquoise glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -start-16 w-64 h-64 rounded-full opacity-45"
        style={{
          background:
            'radial-gradient(circle, rgba(0,168,181,0.34) 0%, rgba(198,169,114,0.08) 50%, transparent 75%)',
        }}
      />

      <div className="relative z-10 px-5 py-5 border-b border-white/10 flex items-center justify-between gap-2">
        <button onClick={() => handleNavigate('overview')} className="flex items-center gap-3 text-start min-w-0">
          <VelvetLogo size="xs" interactive={false} showShadow={false} className="ring-1 ring-[#C6A972]/40" />
          <div className="min-w-0">
            <div className="font-display text-lg font-semibold leading-none truncate">Velvet Clinic</div>
            <div className="text-[10px] text-[#D9BE86] tracking-wider uppercase mt-1 truncate">
              Dr. Kacem Boubakeur
            </div>
          </div>
        </button>
        <button
          onClick={() => setDrawerOpen(false)}
          className="lg:hidden p-1.5 text-white/70 hover:text-white"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="relative z-10 flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = section === item.id;
          return (
            <button
              key={item.id}
              onClick={() => handleNavigate(item.id)}
              className={`relative w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                active ? 'text-white' : 'text-white/70 hover:text-white hover:bg-white/8'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="velvetActiveNav"
                  transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                  className="absolute inset-0 rounded-xl bg-gradient-to-r from-[#00A8B5]/95 to-[#0891A5]/85 shadow-[0_10px_24px_-8px_rgba(0,168,181,0.65)]"
                >
                  <span className="absolute inset-y-2 start-0 w-[3px] rounded-full bg-[#D9BE86]" />
                </motion.span>
              )}
              <Icon className={`relative z-10 w-4 h-4 shrink-0 ${active ? 'text-white' : 'text-[#7DE8F2]/75'}`} />
              <span className="relative z-10 truncate">{item.label}</span>
            </button>
          );
        })}

        {/* Compact Dark-Glass Live Clinic Snapshot */}
        <div className="mt-5 mx-1 p-3.5 rounded-xl bg-gradient-to-br from-white/8 to-white/[0.03] border border-[#C6A972]/25">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#D9BE86]">
              {lang === 'ar' ? 'ملخص اليوم' : lang === 'en' ? 'Clinic Snapshot' : 'Aperçu du jour'}
            </span>
            <span className="text-[10px] font-mono text-[#7DE8F2] tabular-nums">
              {sidebarSnapshot.collectionPct}%
            </span>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-xs text-white/75">
              {lang === 'ar' ? 'مواعيد اليوم' : lang === 'en' ? 'Today’s visits' : 'RDV du jour'}
            </span>
            <span className="font-mono text-lg font-bold text-white tabular-nums">
              {sidebarSnapshot.todayCount}
            </span>
          </div>
          <div className="mt-2.5 h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#00A8B5] to-[#D9BE86] transition-all duration-500"
              style={{ width: `${sidebarSnapshot.collectionPct}%` }}
            />
          </div>
          <div className="mt-1.5 text-[10px] text-white/55">
            {lang === 'ar' ? 'نسبة التحصيل المالي' : lang === 'en' ? 'Collection rate' : 'Taux d’encaissement'}
          </div>
        </div>
      </nav>

      <div className="relative z-10 p-3 border-t border-white/10 space-y-1">
        <button
          onClick={onBackToWebsite}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium text-white/75 hover:text-white hover:bg-white/8"
        >
          <Globe className="w-4 h-4 shrink-0" />
          <span>{copy.backToWebsite}</span>
        </button>
        <button
          onClick={resetDemoData}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium text-white/75 hover:text-white hover:bg-white/8"
        >
          <RotateCcw className="w-4 h-4 shrink-0" />
          <span>{copy.resetDemo}</span>
        </button>
        <button
          onClick={onLogout}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium text-rose-200 hover:bg-rose-500/15"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          <span>{copy.logout}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#F2F7F9] via-[#F8FAFB] to-[#EAF3F6] text-[#0A2530] flex">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen no-print">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDrawerOpen(false)}
              className="fixed inset-0 z-40 bg-[#071E26]/60 backdrop-blur-sm lg:hidden no-print"
            />
            <motion.aside
              initial={{ x: lang === 'ar' ? 280 : -280 }}
              animate={{ x: 0 }}
              exit={{ x: lang === 'ar' ? 280 : -280 }}
              transition={{ type: 'spring', stiffness: 320, damping: 32 }}
              className="fixed inset-y-0 start-0 z-50 w-64 lg:hidden no-print"
            >
              {SidebarContent}
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Upgraded Top Bar with Global Patient Search & Notifications Center */}
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-md border-b border-[#0A3D49]/10 px-3 sm:px-6 flex items-center justify-between gap-3 no-print">
          <div className="flex items-center gap-2.5 min-w-0 flex-1 max-w-xl">
            <button
              onClick={() => setDrawerOpen(true)}
              className="lg:hidden p-2 rounded-lg text-[#0A3D49] hover:bg-[#E6F4F7] shrink-0"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="hidden sm:inline-block text-[11px] font-mono font-semibold text-[#0A3D49] bg-[#E6F4F7] border border-[#00A8B5]/30 px-2 py-0.5 rounded whitespace-nowrap shrink-0">
              DEMO
            </span>

            {/* Global Patient Search */}
            <div ref={searchRef} className="relative flex-1 min-w-0 max-w-md">
              <Search className="w-3.5 h-3.5 text-[#526C76] absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
              <input
                type="text"
                value={globalSearch}
                onFocus={() => setSearchFocused(true)}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder={
                  lang === 'ar'
                    ? 'بحث سريع عن مريض...'
                    : lang === 'en'
                      ? 'Search patients...'
                      : 'Recherche patient...'
                }
                className="w-full ps-8 pe-3 py-1.5 text-xs rounded-lg border border-[#0A3D49]/15 bg-[#F8FAFB] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#00A8B5]/30 transition-colors"
              />
              <AnimatePresence>
                {searchFocused && globalSearch.trim().length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 4 }}
                    transition={{ duration: 0.16 }}
                    className="absolute top-full mt-2 inset-x-0 bg-white border border-[#0A3D49]/15 rounded-xl shadow-xl overflow-hidden z-50"
                  >
                    {searchResults.length === 0 ? (
                      <p className="px-4 py-4 text-xs text-[#526C76] text-center">
                        {lang === 'ar' ? 'لا توجد نتائج مطابقة' : lang === 'en' ? 'No matching patients' : 'Aucun patient trouvé'}
                      </p>
                    ) : (
                      <div className="divide-y divide-[#0A3D49]/8 max-h-72 overflow-y-auto">
                        {searchResults.map((p) => (
                          <div key={p.id} className="px-3.5 py-2.5 flex items-center justify-between gap-2 hover:bg-[#F0F8FA]">
                            <button
                              type="button"
                              onClick={() => handleNavigate('patients', p.id)}
                              className="text-start min-w-0 flex-1"
                            >
                              <div className="text-xs font-semibold text-[#071E26] truncate">
                                {p.firstName} {p.lastName}
                              </div>
                              <div className="text-[10px] font-mono text-[#526C76] truncate">
                                {p.code} · {p.phone}
                              </div>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleNavigate('dental_chart', p.id)}
                              className="px-2 py-1 rounded bg-[#E6F4F7] hover:bg-[#00A8B5] hover:text-white text-[#0A3D49] text-[10px] font-semibold transition-colors shrink-0"
                            >
                              FDI
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {/* Notifications Center Popover */}
            <div ref={notifRef} className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                className="relative p-2 rounded-lg text-[#0A3D49] hover:bg-[#E6F4F7] transition-colors"
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 end-1 min-w-[15px] h-[15px] px-1 rounded-full bg-[#00A8B5] text-white text-[9px] font-bold flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>

              <AnimatePresence>
                {notifOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.98 }}
                    transition={{ duration: 0.16 }}
                    className="absolute top-full mt-2 end-0 w-80 max-w-[90vw] bg-white border border-[#0A3D49]/15 rounded-2xl shadow-2xl overflow-hidden z-50"
                  >
                    <div className="px-4 py-3 border-b border-[#0A3D49]/10 flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#071E26]">
                        {lang === 'ar' ? 'الإشعارات والتنبيهات' : lang === 'en' ? 'Notifications' : 'Centre de notifications'}
                      </span>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={() => setReadNotifIds(notifications.map((n) => n.id))}
                          className="text-[11px] font-medium text-[#0891A5] hover:underline"
                        >
                          {lang === 'ar' ? 'تحديد كمقروء' : lang === 'en' ? 'Mark read' : 'Tout lire'}
                        </button>
                      )}
                    </div>
                    <div className="max-h-80 overflow-y-auto divide-y divide-[#0A3D49]/8">
                      {notifications.length === 0 ? (
                        <p className="py-8 text-center text-xs text-[#526C76]">—</p>
                      ) : (
                        notifications.map((n) => {
                          const isRead = readNotifIds.includes(n.id);
                          return (
                            <button
                              key={n.id}
                              type="button"
                              onClick={() => {
                                setReadNotifIds((prev) => (prev.includes(n.id) ? prev : [...prev, n.id]));
                                handleNavigate(n.target, n.patientId);
                              }}
                              className={`w-full text-start px-4 py-3 flex items-start gap-3 hover:bg-[#F0F8FA] transition-colors ${
                                isRead ? 'opacity-65' : 'bg-[#F8FAFB]'
                              }`}
                            >
                              <div
                                className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                                  n.kind === 'booking'
                                    ? 'bg-[#00A8B5]/15 text-[#0891A5]'
                                    : n.kind === 'balance'
                                      ? 'bg-amber-100 text-amber-700'
                                      : 'bg-[#0A3D49]/10 text-[#0A3D49]'
                                }`}
                              >
                                {n.kind === 'booking' ? (
                                  <Calendar className="w-3.5 h-3.5" />
                                ) : n.kind === 'balance' ? (
                                  <Wallet className="w-3.5 h-3.5" />
                                ) : (
                                  <Clock className="w-3.5 h-3.5" />
                                )}
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="text-xs font-semibold text-[#071E26] leading-snug">
                                  {n.title}
                                </div>
                                <div className="text-[11px] text-[#526C76] mt-0.5 truncate">
                                  {n.subtitle}
                                </div>
                              </div>
                            </button>
                          );
                        })
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="flex items-center gap-0.5 p-1 rounded-lg bg-[#E6F4F7]">
              {(['fr', 'ar', 'en'] as const).map((code) => (
                <button
                  key={code}
                  onClick={() => setLang(code)}
                  className={`px-2 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap ${
                    lang === code ? 'bg-white text-[#0A3D49] shadow-sm' : 'text-[#526C76]'
                  }`}
                >
                  {code === 'ar' ? 'ع' : code.toUpperCase()}
                </button>
              ))}
            </div>
            <button
              onClick={onBackToWebsite}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#0A3D49]/15 text-xs font-medium text-[#0A3D49] hover:bg-[#F0F8FA] whitespace-nowrap"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>{copy.backToWebsite}</span>
            </button>
          </div>
        </header>

        {/* Active Module Viewport */}
        <main className="flex-1 p-4 pb-24 lg:pb-8 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={section}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            >
              {section === 'overview' && <DashboardOverview onNavigate={handleNavigate} />}
              {section === 'patients' && (
                <PatientsModule
                  key={`patients-${focusedPatientId ?? 'list'}`}
                  initialSelectedPatientId={focusedPatientId}
                  mode="patients"
                />
              )}
              {section === 'medical_records' && (
                <PatientsModule
                  key={`records-${focusedPatientId ?? 'default'}`}
                  initialSelectedPatientId={focusedPatientId}
                  mode="medical_records"
                />
              )}
              {section === 'dental_chart' && activeChartPatient && (
                <div className="space-y-5">
                  <div>
                    <h1 className="font-display text-3xl font-semibold text-[#071E26]">
                      {lang === 'ar'
                        ? 'مخطط الأسنان التفاعلي (FDI)'
                        : lang === 'en'
                          ? 'Realistic Interactive Dental Chart'
                          : 'Odontogramme photographique interactif (FDI)'}
                    </h1>
                    <p className="text-xs text-[#526C76] mt-0.5">
                      {activeChartPatient.firstName} {activeChartPatient.lastName} · {activeChartPatient.code}
                    </p>
                  </div>
                  <DentalChart
                    patient={activeChartPatient}
                    allPatients={store.patients}
                    onPatientChange={(id) => setChartPatientId(id)}
                  />
                </div>
              )}
              {section === 'appointments' && <AppointmentsModule />}
              {section === 'treatments' && <TreatmentsModule />}
              {section === 'invoices' && <BillingModule key="billing-invoices" initialTab="invoices" />}
              {section === 'payments' && <BillingModule key="billing-payments" initialTab="payments" />}
              {section === 'reports' && <ReportsModule />}
              {section === 'settings' && <SettingsModule />}
            </motion.div>
          </AnimatePresence>
        </main>

        {/* Mobile Bottom Navigation Bar */}
        <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-16 bg-white/95 backdrop-blur-lg border-t border-[#0A3D49]/12 grid grid-cols-5 items-center px-1 no-print">
          {[
            { id: 'overview' as DashboardSection, icon: LayoutDashboard, label: lang === 'ar' ? 'الرئيسية' : lang === 'en' ? 'Home' : 'Accueil' },
            { id: 'patients' as DashboardSection, icon: Users, label: lang === 'ar' ? 'المرضى' : lang === 'en' ? 'Patients' : 'Patients' },
            { id: 'appointments' as DashboardSection, icon: Calendar, label: lang === 'ar' ? 'المواعيد' : lang === 'en' ? 'Agenda' : 'Agenda' },
            { id: 'dental_chart' as DashboardSection, icon: Scan, label: lang === 'ar' ? 'الأسنان' : lang === 'en' ? 'Chart' : 'FDI' },
          ].map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNavigate(item.id)}
                className={`flex flex-col items-center justify-center gap-0.5 py-1.5 text-[10px] font-semibold transition-colors ${
                  active ? 'text-[#00A8B5]' : 'text-[#526C76]'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span>{item.label}</span>
              </button>
            );
          })}
          <button
            onClick={() => setDrawerOpen(true)}
            className="flex flex-col items-center justify-center gap-0.5 py-1.5 text-[10px] font-semibold text-[#526C76]"
          >
            <Menu className="w-5 h-5" />
            <span>{lang === 'ar' ? 'المزيد' : lang === 'en' ? 'More' : 'Plus'}</span>
          </button>
        </nav>
      </div>
    </div>
  );
};
