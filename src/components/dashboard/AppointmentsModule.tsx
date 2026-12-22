import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus,
  ChevronLeft,
  ChevronRight,
  X,
  Trash2,
  Search,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Globe,
} from 'lucide-react';
import { useClinic } from '../../store/ClinicContext';
import {
  APPOINTMENT_STATUS_COLOR,
  ALL_TREATMENT_CATEGORIES,
} from '../../constants/media';
import { APPT_STATUS_LABELS, TREATMENT_LABELS } from '../../i18n/translations';
import type { Appointment, AppointmentStatus, TreatmentCategory } from '../../types/clinic';

const ALL_STATUSES: AppointmentStatus[] = [
  'scheduled',
  'confirmed',
  'waiting',
  'completed',
  'cancelled',
];

const QUICK_SLOTS = [
  '09:00',
  '09:30',
  '10:00',
  '10:30',
  '11:00',
  '11:30',
  '14:00',
  '14:30',
  '15:00',
  '15:30',
  '16:00',
  '16:30',
  '17:00',
];

function addDays(dateStr: string, days: number): string {
  const d = new Date(`${dateStr}T00:00:00`);
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
}

export const AppointmentsModule: React.FC = () => {
  const {
    store,
    lang,
    isSlotAvailable,
    addAppointment,
    updateAppointment,
    deleteAppointment,
    pushToast,
  } = useClinic();
  const [view, setView] = useState<'day' | 'week' | 'month'>('week');
  const [anchorDate, setAnchorDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [statusFilter, setStatusFilter] = useState<'all' | AppointmentStatus>('all');
  const [sourceFilter, setSourceFilter] = useState<'all' | 'website' | 'clinic'>('all');
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Appointment | null>(null);
  const [patientId, setPatientId] = useState(store.patients[0]?.id ?? '');
  const [type, setType] = useState<TreatmentCategory>('consultation');
  const [date, setDate] = useState(anchorDate);
  const [time, setTime] = useState('10:00');
  const [duration, setDuration] = useState(30);
  const [status, setStatus] = useState<AppointmentStatus>('scheduled');
  const [notes, setNotes] = useState('');
  const [conflictError, setConflictError] = useState('');

  const getPatientName = (a: Appointment) => {
    const p = store.patients.find((x) => x.id === a.patientId);
    return p ? `${p.firstName} ${p.lastName}` : a.patientName || 'Patient';
  };

  const filteredAppts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return store.appointments.filter((a) => {
      if (statusFilter !== 'all' && a.status !== statusFilter) return false;
      if (sourceFilter !== 'all' && (a.source || 'clinic') !== sourceFilter) return false;
      if (!q) return true;
      return (
        getPatientName(a).toLowerCase().includes(q) ||
        (a.patientPhone || '').toLowerCase().includes(q) ||
        (a.bookingRef || '').toLowerCase().includes(q) ||
        (a.notes || '').toLowerCase().includes(q)
      );
    });
  }, [store.appointments, statusFilter, sourceFilter, search, store.patients]);

  const weekDates = useMemo(() => {
    const start = addDays(anchorDate, -1);
    return Array.from({ length: 7 }, (_, i) => addDays(start, i));
  }, [anchorDate]);

  const monthCells = useMemo(() => {
    const d = new Date(`${anchorDate}T00:00:00`);
    const year = d.getFullYear();
    const month = d.getMonth();
    const firstDay = new Date(year, month, 1);
    const startOffset = (firstDay.getDay() + 6) % 7;
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: Array<{ date: string | null; dayNum?: number }> = [];
    for (let i = 0; i < startOffset; i++) cells.push({ date: null });
    for (let day = 1; day <= daysInMonth; day++) {
      cells.push({
        date: `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
        dayNum: day,
      });
    }
    return cells;
  }, [anchorDate]);

  const slotConflict =
    status !== 'cancelled' && !isSlotAvailable(date, time, duration, editing?.id);

  const openNew = (defaultDate?: string) => {
    setEditing(null);
    setConflictError('');
    setPatientId(store.patients[0]?.id ?? '');
    setType('consultation');
    const targetDate = defaultDate ?? anchorDate;
    setDate(targetDate);
    const firstFree = QUICK_SLOTS.find((s) => isSlotAvailable(targetDate, s, 30)) ?? '10:00';
    setTime(firstFree);
    setDuration(30);
    setStatus('scheduled');
    setNotes('');
    setModalOpen(true);
  };

  const openEdit = (a: Appointment) => {
    setEditing(a);
    setConflictError('');
    setPatientId(a.patientId);
    setType(a.type);
    setDate(a.date);
    setTime(a.time);
    setDuration(a.duration);
    setStatus(a.status);
    setNotes(a.notes);
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (status !== 'cancelled' && !isSlotAvailable(date, time, duration, editing?.id)) {
      setConflictError(
        lang === 'ar'
          ? 'تعارض في التوقيت: يوجد موعد آخر محجوز في هذه الفترة.'
          : lang === 'en'
            ? 'Time conflict: another active appointment overlaps this slot.'
            : 'Conflit horaire : un autre rendez-vous actif occupe ce créneau.'
      );
      return;
    }
    setConflictError('');
    if (editing) {
      updateAppointment(editing.id, { patientId, type, date, time, duration, status, notes });
      pushToast(lang === 'ar' ? 'تم تحديث الموعد' : lang === 'en' ? 'Appointment updated' : 'Rendez-vous mis à jour');
    } else {
      const created = addAppointment({ patientId, type, date, time, duration, status, notes, source: 'clinic' });
      pushToast(
        lang === 'ar'
          ? `تمت إضافة الموعد (${created.bookingRef})`
          : lang === 'en'
            ? `Appointment created (${created.bookingRef})`
            : `Nouveau rendez-vous ajouté (${created.bookingRef})`
      );
    }
    setModalOpen(false);
  };

  const shiftAnchor = (dir: -1 | 1) => {
    if (view === 'day') setAnchorDate(addDays(anchorDate, dir));
    else if (view === 'week') setAnchorDate(addDays(anchorDate, dir * 7));
    else {
      const d = new Date(`${anchorDate}T00:00:00`);
      d.setMonth(d.getMonth() + dir);
      setAnchorDate(d.toISOString().split('T')[0]);
    }
  };

  const dayAppts = useMemo(
    () =>
      filteredAppts
        .filter((a) => a.date === anchorDate)
        .sort((a, b) => a.time.localeCompare(b.time)),
    [filteredAppts, anchorDate]
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#071E26]">
            {lang === 'ar' ? 'جدول المواعيد' : lang === 'en' ? 'Appointments' : 'Agenda clinique'}
          </h1>
          <p className="text-xs text-[#526C76] mt-0.5 tabular-nums">
            {filteredAppts.length} / {store.appointments.length}{' '}
            {lang === 'ar' ? 'موعد (حماية تلقائية ضد التعارض)' : lang === 'en' ? 'appointments (double-booking guarded)' : 'rendez-vous (anti-doublon actif)'}
          </p>
        </div>

        <button
          onClick={() => openNew(anchorDate)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0A3D49] hover:bg-[#0E5261] text-white text-xs font-semibold whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>{lang === 'ar' ? 'موعد جديد' : lang === 'en' ? 'New appointment' : 'Nouveau rendez-vous'}</span>
        </button>
      </div>

      {/* Controls & Search Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-[#0A3D49]/12 rounded-xl p-3">
        <div className="flex items-center gap-2">
          <button onClick={() => shiftAnchor(-1)} className="p-1.5 rounded-lg hover:bg-[#F0F8FA] text-[#0A3D49]" aria-label="Previous">
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            onClick={() => setAnchorDate(new Date().toISOString().split('T')[0])}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold text-[#0A3D49] hover:bg-[#F0F8FA]"
          >
            {lang === 'ar' ? 'اليوم' : lang === 'en' ? 'Today' : 'Aujourd’hui'}
          </button>
          <button onClick={() => shiftAnchor(1)} className="p-1.5 rounded-lg hover:bg-[#F0F8FA] text-[#0A3D49]" aria-label="Next">
            <ChevronRight className="w-4 h-4" />
          </button>
          <span className="text-sm font-mono font-semibold text-[#071E26] ms-2 capitalize">
            {view === 'month'
              ? new Date(`${anchorDate}T00:00:00`).toLocaleDateString(
                  lang === 'ar' ? 'ar-DZ' : lang === 'en' ? 'en-US' : 'fr-FR',
                  { month: 'long', year: 'numeric' }
                )
              : anchorDate}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#526C76] absolute top-1/2 -translate-y-1/2 start-2.5 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={lang === 'ar' ? 'بحث...' : lang === 'en' ? 'Search...' : 'Rechercher...'}
              className="w-36 sm:w-44 ps-8 pe-2.5 py-1.5 text-xs rounded-lg border border-[#0A3D49]/15 bg-[#F8FAFB] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#00A8B5]/30"
            />
          </div>

          <select
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value as typeof sourceFilter)}
            className="px-2.5 py-1.5 text-xs rounded-lg border border-[#0A3D49]/15 bg-[#F8FAFB]"
          >
            <option value="all">{lang === 'ar' ? 'كل المصادر' : lang === 'en' ? 'All sources' : 'Toutes sources'}</option>
            <option value="website">{lang === 'ar' ? 'حجوزات الموقع' : lang === 'en' ? 'Website' : 'Site web'}</option>
            <option value="clinic">{lang === 'ar' ? 'العيادة' : lang === 'en' ? 'Clinic' : 'Cabinet'}</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
            className="px-2.5 py-1.5 text-xs rounded-lg border border-[#0A3D49]/15 bg-[#F8FAFB]"
          >
            <option value="all">{lang === 'ar' ? 'جميع الحالات' : lang === 'en' ? 'All statuses' : 'Tous statuts'}</option>
            {ALL_STATUSES.map((s) => (
              <option key={s} value={s}>{APPT_STATUS_LABELS[lang][s]}</option>
            ))}
          </select>

          <div className="inline-flex items-center p-1 rounded-lg bg-[#E6F4F7]">
            {(['day', 'week', 'month'] as const).map((v) => (
              <button
                key={v}
                onClick={() => setView(v)}
                className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                  view === v ? 'bg-white text-[#0A3D49] shadow-sm' : 'text-[#526C76]'
                }`}
              >
                {v === 'day'
                  ? lang === 'ar' ? 'يومي' : lang === 'en' ? 'Day' : 'Jour'
                  : v === 'week'
                    ? lang === 'ar' ? 'أسبوعي' : lang === 'en' ? 'Week' : 'Semaine'
                    : lang === 'ar' ? 'شهري' : lang === 'en' ? 'Month' : 'Mois'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Day View with Quick Confirm/Cancel Actions */}
      {view === 'day' && (
        <div className="bg-white border border-[#0A3D49]/12 rounded-2xl divide-y divide-[#0A3D49]/8">
          {dayAppts.length === 0 ? (
            <div className="py-14 text-center space-y-3">
              <p className="text-sm text-[#526C76]">
                {lang === 'ar' ? 'لا توجد مواعيد في هذا اليوم.' : lang === 'en' ? 'No appointments on this day.' : 'Aucun rendez-vous ce jour.'}
              </p>
              <button onClick={() => openNew(anchorDate)} className="text-xs font-semibold text-[#0891A5] hover:underline">
                + {lang === 'ar' ? 'إضافة موعد' : lang === 'en' ? 'Add appointment' : 'Ajouter un RDV'}
              </button>
            </div>
          ) : (
            dayAppts.map((a) => (
              <div key={a.id} className="p-4 flex flex-wrap items-center justify-between gap-4 hover:bg-[#F8FAFB]">
                <div className="flex items-center gap-4 min-w-0">
                  <span className="font-mono text-base font-bold text-[#0A3D49] tabular-nums w-14 shrink-0">
                    {a.time}
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <button onClick={() => openEdit(a)} className="font-semibold text-[#071E26] hover:text-[#0891A5]">
                        {getPatientName(a)}
                      </button>
                      {a.source === 'website' && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#00A8B5]/15 text-[#0891A5]">
                          <Globe className="w-2.5 h-2.5" />
                          Web
                        </span>
                      )}
                      {a.bookingRef && (
                        <span className="font-mono text-[10px] text-[#526C76]">{a.bookingRef}</span>
                      )}
                    </div>
                    <div className="text-xs text-[#526C76] mt-0.5">
                      {TREATMENT_LABELS[lang][a.type]} · {a.duration} min {a.notes ? `· ${a.notes}` : ''}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {a.status === 'scheduled' && (
                    <button
                      onClick={() => {
                        updateAppointment(a.id, { status: 'confirmed' });
                        pushToast(lang === 'ar' ? 'تم تأكيد الموعد' : 'Confirmed');
                      }}
                      className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                      title="Confirm"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                    </button>
                  )}
                  {a.status !== 'cancelled' && a.status !== 'completed' && (
                    <button
                      onClick={() => {
                        updateAppointment(a.id, { status: 'cancelled' });
                        pushToast(lang === 'ar' ? 'تم إلغاء الموعد' : 'Cancelled', 'warning');
                      }}
                      className="p-1.5 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100"
                      title="Cancel"
                    >
                      <XCircle className="w-4 h-4" />
                    </button>
                  )}
                  <select
                    value={a.status}
                    onChange={(e) => {
                      updateAppointment(a.id, { status: e.target.value as AppointmentStatus });
                      pushToast(APPT_STATUS_LABELS[lang][e.target.value as AppointmentStatus], 'info');
                    }}
                    className={`text-xs font-medium px-2.5 py-1 rounded border ${APPOINTMENT_STATUS_COLOR[a.status]}`}
                  >
                    {ALL_STATUSES.map((s) => (
                      <option key={s} value={s}>{APPT_STATUS_LABELS[lang][s]}</option>
                    ))}
                  </select>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Week View */}
      {view === 'week' && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-7 gap-3">
          {weekDates.map((dStr) => {
            const list = filteredAppts
              .filter((a) => a.date === dStr)
              .sort((a, b) => a.time.localeCompare(b.time));
            const isToday = dStr === new Date().toISOString().split('T')[0];
            return (
              <div
                key={dStr}
                className={`bg-white rounded-xl border p-3 flex flex-col min-h-[220px] ${
                  isToday ? 'border-[#00A8B5] ring-1 ring-[#00A8B5]/30' : 'border-[#0A3D49]/12'
                }`}
              >
                <div className="flex items-center justify-between pb-2 mb-2 border-b border-[#0A3D49]/10">
                  <div>
                    <div className="text-[10px] uppercase text-[#526C76]">
                      {new Date(`${dStr}T00:00:00`).toLocaleDateString(
                        lang === 'ar' ? 'ar-DZ' : lang === 'en' ? 'en-US' : 'fr-FR',
                        { weekday: 'short' }
                      )}
                    </div>
                    <div className={`font-mono text-sm font-bold ${isToday ? 'text-[#00A8B5]' : 'text-[#071E26]'}`}>
                      {dStr.slice(5)}
                    </div>
                  </div>
                  <button
                    onClick={() => openNew(dStr)}
                    className="p-1 rounded hover:bg-[#E6F4F7] text-[#0A3D49]"
                    title="Add appointment"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="space-y-2 flex-1">
                  {list.map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => openEdit(a)}
                      className={`w-full text-start p-2 rounded-lg border text-[11px] transition-colors hover:brightness-95 ${APPOINTMENT_STATUS_COLOR[a.status]}`}
                    >
                      <div className="flex items-center justify-between gap-1 font-mono font-bold tabular-nums">
                        <span>{a.time}</span>
                        {a.source === 'website' && <Globe className="w-2.5 h-2.5 opacity-80" />}
                      </div>
                      <div className="font-semibold truncate mt-0.5">{getPatientName(a)}</div>
                      <div className="opacity-80 truncate">{TREATMENT_LABELS[lang][a.type]}</div>
                    </button>
                  ))}
                  {list.length === 0 && (
                    <div className="text-[11px] text-[#526C76]/60 pt-4 text-center">—</div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Month View */}
      {view === 'month' && (
        <div className="bg-white border border-[#0A3D49]/12 rounded-2xl p-4 overflow-x-auto">
          <div className="grid grid-cols-7 gap-2 min-w-[640px]">
            {['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'].map((wd) => (
              <div key={wd} className="text-center text-[11px] font-semibold text-[#526C76] py-1">
                {wd}
              </div>
            ))}
            {monthCells.map((cell, idx) => {
              if (!cell.date) return <div key={idx} className="h-24 rounded-lg bg-[#F8FAFB]/60" />;
              const list = filteredAppts.filter((a) => a.date === cell.date);
              const isToday = cell.date === new Date().toISOString().split('T')[0];
              return (
                <button
                  key={cell.date}
                  type="button"
                  onClick={() => {
                    setAnchorDate(cell.date!);
                    setView('day');
                  }}
                  className={`h-24 p-2 rounded-lg border text-start flex flex-col hover:border-[#00A8B5] transition-colors ${
                    isToday ? 'border-[#00A8B5] bg-[#F0F8FA]' : 'border-[#0A3D49]/10'
                  }`}
                >
                  <span className="font-mono text-xs font-bold text-[#071E26]">{cell.dayNum}</span>
                  <div className="mt-1 space-y-1 overflow-hidden">
                    {list.slice(0, 2).map((a) => (
                      <div key={a.id} className="text-[10px] truncate px-1.5 py-0.5 rounded bg-[#E6F4F7] text-[#0A3D49] font-medium">
                        {a.time} {getPatientName(a)}
                      </div>
                    ))}
                    {list.length > 2 && (
                      <div className="text-[10px] text-[#0891A5] font-semibold">+{list.length - 2}</div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Animated Create/Edit Appointment Modal with Real-time Slot Picker & Conflict Guard */}
      <AnimatePresence>
        {modalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-[#071E26]/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="bg-white rounded-2xl max-w-lg w-full p-6 my-8 shadow-2xl"
            >
              <div className="flex items-center justify-between pb-4 border-b border-[#0A3D49]/10">
                <div>
                  <h2 className="font-display text-2xl font-semibold text-[#071E26]">
                    {editing
                      ? lang === 'ar' ? 'تعديل الموعد' : lang === 'en' ? 'Edit appointment' : 'Modifier le rendez-vous'
                      : lang === 'ar' ? 'موعد جديد' : lang === 'en' ? 'New appointment' : 'Nouveau rendez-vous'}
                  </h2>
                  {editing?.bookingRef && (
                    <span className="font-mono text-xs text-[#0891A5]">{editing.bookingRef}</span>
                  )}
                </div>
                <button onClick={() => setModalOpen(false)} className="p-1.5 text-[#526C76] hover:text-[#071E26]">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSave} className="mt-5 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-[#0A3D49] mb-1">
                    {lang === 'ar' ? 'المريض' : 'Patient'}
                  </label>
                  <select value={patientId} onChange={(e) => setPatientId(e.target.value)} className="w-full px-3 py-2 text-sm rounded-lg border border-[#0A3D49]/20 bg-white">
                    {store.patients.map((p) => (
                      <option key={p.id} value={p.id}>{p.firstName} {p.lastName} · {p.phone}</option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#0A3D49] mb-1">
                      {lang === 'ar' ? 'نوع الموعد' : 'Type'}
                    </label>
                    <select value={type} onChange={(e) => setType(e.target.value as TreatmentCategory)} className="w-full px-3 py-2 text-sm rounded-lg border border-[#0A3D49]/20 bg-white">
                      {ALL_TREATMENT_CATEGORIES.map((c) => (
                        <option key={c} value={c}>{TREATMENT_LABELS[lang][c]}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#0A3D49] mb-1">
                      {lang === 'ar' ? 'الحالة' : 'Statut'}
                    </label>
                    <select value={status} onChange={(e) => setStatus(e.target.value as AppointmentStatus)} className="w-full px-3 py-2 text-sm rounded-lg border border-[#0A3D49]/20 bg-white">
                      {ALL_STATUSES.map((s) => (
                        <option key={s} value={s}>{APPT_STATUS_LABELS[lang][s]}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#0A3D49] mb-1">Date</label>
                    <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full px-2.5 py-2 text-sm font-mono rounded-lg border border-[#0A3D49]/20" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#0A3D49] mb-1">{lang === 'ar' ? 'الساعة' : 'Heure'}</label>
                    <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className="w-full px-2.5 py-2 text-sm font-mono rounded-lg border border-[#0A3D49]/20" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#0A3D49] mb-1">{lang === 'ar' ? 'المدة (د)' : 'Durée (m)'}</label>
                    <input type="number" min={15} step={15} value={duration} onChange={(e) => setDuration(Number(e.target.value))} className="w-full px-2.5 py-2 text-sm font-mono rounded-lg border border-[#0A3D49]/20" />
                  </div>
                </div>

                {/* Live Available Slot Quick Picker */}
                <div>
                  <label className="block text-[11px] font-medium text-[#526C76] mb-1.5">
                    {lang === 'ar' ? 'الأوقات المتاحة السريعة:' : lang === 'en' ? 'Quick slot picker:' : 'Créneaux rapides :'}
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_SLOTS.map((slot) => {
                      const avail = isSlotAvailable(date, slot, duration, editing?.id);
                      const active = time === slot;
                      return (
                        <button
                          key={slot}
                          type="button"
                          onClick={() => setTime(slot)}
                          className={`px-2 py-1 rounded text-[11px] font-mono font-semibold border transition-colors ${
                            active
                              ? 'bg-[#0A3D49] text-white border-[#0A3D49]'
                              : avail
                                ? 'bg-[#F0F8FA] text-[#0A3D49] border-[#00A8B5]/30 hover:border-[#00A8B5]'
                                : 'bg-rose-50 text-rose-400 border-rose-200 line-through'
                          }`}
                        >
                          {slot}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {(slotConflict || conflictError) && (
                  <div className="flex items-start gap-2 text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>
                      {conflictError ||
                        (lang === 'ar'
                          ? 'تنبيه: هذا التوقيت يتداخل مع موعد آخر نشط في نفس اليوم.'
                          : lang === 'en'
                            ? 'Warning: this time overlaps another active appointment.'
                            : 'Attention : cet horaire chevauche un autre rendez-vous actif.')}
                    </span>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-[#0A3D49] mb-1">{lang === 'ar' ? 'ملاحظات' : 'Notes'}</label>
                  <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full px-3 py-2 text-sm rounded-lg border border-[#0A3D49]/20" />
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-[#0A3D49]/10">
                  {editing ? (
                    <button
                      type="button"
                      onClick={() => {
                        deleteAppointment(editing.id);
                        setModalOpen(false);
                        pushToast(lang === 'ar' ? 'تم حذف الموعد' : 'Rendez-vous supprimé', 'warning');
                      }}
                      className="inline-flex items-center gap-1 text-xs font-medium text-red-700 hover:underline"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{lang === 'ar' ? 'حذف' : 'Supprimer'}</span>
                    </button>
                  ) : (
                    <span />
                  )}

                  <div className="flex items-center gap-2">
                    <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-xs font-medium rounded-lg border border-[#0A3D49]/20 text-[#0A3D49]">
                      {lang === 'ar' ? 'إلغاء' : 'Annuler'}
                    </button>
                    <button
                      type="submit"
                      disabled={slotConflict}
                      className="px-5 py-2 text-xs font-semibold rounded-lg bg-[#0A3D49] text-white hover:bg-[#0E5261] disabled:opacity-45 disabled:cursor-not-allowed"
                    >
                      {lang === 'ar' ? 'حفظ' : 'Enregistrer'}
                    </button>
                  </div>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
