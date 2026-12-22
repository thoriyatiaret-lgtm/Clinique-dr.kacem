import React, { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Calendar,
  Clock,
  User,
  Sparkles,
  FileCheck2,
  Stethoscope,
  ArrowUpRight,
  AlertCircle,
} from 'lucide-react';
import { useClinic } from '../store/ClinicContext';
import {
  ALL_TREATMENT_CATEGORIES,
  DEFAULT_TREATMENT_PRICES,
  formatDZD,
} from '../constants/media';
import { TREATMENT_LABELS, UI_COPY } from '../i18n/translations';
import { MagneticButton, SpotlightCard } from './fx/LuxuryUI';
import type { TreatmentCategory, Appointment } from '../types/clinic';

interface PublicBookingWizardProps {
  initialService?: TreatmentCategory;
  onOpenDoctorDemo: () => void;
}

const TIME_SLOTS = [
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

const SERVICE_DURATION: Record<TreatmentCategory, number> = {
  consultation: 30,
  cleaning: 45,
  filling: 45,
  root_canal: 60,
  extraction: 45,
  crown: 60,
  implant: 90,
  orthodontics: 45,
  whitening: 60,
  cosmetic: 60,
};

function addDaysISO(base: Date, days: number): string {
  const d = new Date(base);
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
}

export const PublicBookingWizard: React.FC<PublicBookingWizardProps> = ({
  initialService = 'consultation',
  onOpenDoctorDemo,
}) => {
  const { lang, store, submitPublicBooking, isSlotAvailable, pushToast } = useClinic();
  const copy = UI_COPY[lang];
  const isAr = lang === 'ar';

  const [step, setStep] = useState<number>(1);
  const [selectedType, setSelectedType] = useState<TreatmentCategory>(initialService);
  const [selectedDate, setSelectedDate] = useState<string>(() => addDaysISO(new Date(), 1));
  const [calendarOffset, setCalendarOffset] = useState<number>(0);
  const [selectedTime, setSelectedTime] = useState<string>('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [confirmedAppt, setConfirmedAppt] = useState<Appointment | null>(null);

  // Sync external service selection from Services accordion
  useEffect(() => {
    if (initialService) {
      setSelectedType(initialService);
      if (confirmedAppt) {
        setConfirmedAppt(null);
        setStep(1);
      }
    }
  }, [initialService]);

  const duration = SERVICE_DURATION[selectedType] || 30;
  const todayStr = new Date().toISOString().split('T')[0];

  // Build visible month calendar grid
  const monthData = useMemo(() => {
    const base = new Date();
    base.setDate(1);
    base.setMonth(base.getMonth() + calendarOffset);
    const year = base.getFullYear();
    const month = base.getMonth();
    const label = base.toLocaleDateString(
      lang === 'ar' ? 'ar-DZ' : lang === 'en' ? 'en-US' : 'fr-FR',
      { month: 'long', year: 'numeric' }
    );
    const firstWeekday = (new Date(year, month, 1).getDay() + 6) % 7; // Mon=0
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: Array<{ date: string | null; day?: number; isPast?: boolean; freeCount?: number }> = [];
    for (let i = 0; i < firstWeekday; i++) cells.push({ date: null });
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const isPast = dateStr < todayStr;
      const freeCount = isPast
        ? 0
        : TIME_SLOTS.filter((slot) => isSlotAvailable(dateStr, slot, duration)).length;
      cells.push({ date: dateStr, day: d, isPast, freeCount });
    }
    return { label, cells };
  }, [calendarOffset, lang, todayStr, isSlotAvailable, duration]);

  // Live slot availability for selected date
  const slotStates = useMemo(() => {
    return TIME_SLOTS.map((slot) => ({
      time: slot,
      available: isSlotAvailable(selectedDate, slot, duration),
    }));
  }, [selectedDate, duration, isSlotAvailable, store.appointments]);

  // Auto-select first open slot when date changes and current time is unavailable
  useEffect(() => {
    const stillValid = slotStates.find((s) => s.time === selectedTime && s.available);
    if (!stillValid) {
      const firstOpen = slotStates.find((s) => s.available);
      setSelectedTime(firstOpen ? firstOpen.time : '');
    }
  }, [slotStates, selectedTime]);

  const stepLabels = [
    { num: 1, label: lang === 'ar' ? 'العلاج' : lang === 'en' ? 'Treatment' : 'Soin', icon: Stethoscope },
    { num: 2, label: lang === 'ar' ? 'التاريخ' : lang === 'en' ? 'Date' : 'Date', icon: Calendar },
    { num: 3, label: lang === 'ar' ? 'الساعة' : lang === 'en' ? 'Time' : 'Heure', icon: Clock },
    { num: 4, label: lang === 'ar' ? 'بياناتك' : lang === 'en' ? 'Details' : 'Infos', icon: User },
    { num: 5, label: lang === 'ar' ? 'مراجعة' : lang === 'en' ? 'Review' : 'Résumé', icon: FileCheck2 },
    { num: 6, label: lang === 'ar' ? 'تأكيد' : lang === 'en' ? 'Done' : 'Confirmé', icon: Sparkles },
  ];

  const weekdayLabels =
    lang === 'ar'
      ? ['ن', 'ث', 'ر', 'خ', 'ج', 'س', 'ح']
      : lang === 'en'
        ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
        : ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];

  const goNext = () => {
    setError('');
    if (step === 2 && !selectedDate) {
      setError(lang === 'ar' ? 'يرجى اختيار تاريخ' : lang === 'en' ? 'Please pick a date' : 'Veuillez choisir une date.');
      return;
    }
    if (step === 3 && !selectedTime) {
      setError(
        lang === 'ar'
          ? 'هذا اليوم ممتلئ، يرجى اختيار يوم آخر'
          : lang === 'en'
            ? 'No open slots on this date, please choose another day'
            : 'Aucun créneau libre ce jour, veuillez choisir une autre date.'
      );
      return;
    }
    if (step === 4) {
      if (fullName.trim().length < 2) {
        setError(
          lang === 'ar'
            ? 'يرجى إدخال الاسم الكامل'
            : lang === 'en'
              ? 'Please enter your full name'
              : 'Veuillez saisir votre nom complet.'
        );
        return;
      }
      if (phone.trim().length < 8) {
        setError(
          lang === 'ar'
            ? 'يرجى إدخال رقم هاتف صحيح'
            : lang === 'en'
              ? 'Please enter a valid phone number'
              : 'Veuillez saisir un numéro de téléphone valide.'
        );
        return;
      }
    }
    setStep((s) => Math.min(5, s + 1));
  };

  const handleConfirm = () => {
    setError('');
    if (!isSlotAvailable(selectedDate, selectedTime, duration)) {
      setError(
        lang === 'ar'
          ? 'تم حجز هذا الموعد للتو، يرجى اختيار توقيت آخر'
          : lang === 'en'
            ? 'This slot was just reserved. Please pick another time.'
            : 'Ce créneau vient d’être réservé. Veuillez choisir un autre horaire.'
      );
      setStep(3);
      return;
    }
    const created = submitPublicBooking({
      fullName: fullName.trim(),
      phone: phone.trim(),
      type: selectedType,
      date: selectedDate,
      time: selectedTime,
      notes: notes.trim(),
    });
    setConfirmedAppt(created);
    setStep(6);
    pushToast(
      lang === 'ar'
        ? `تم تأكيد الموعد (${created.bookingRef}) وإضافته لجدول الطبيب`
        : lang === 'en'
          ? `Appointment ${created.bookingRef} synced to doctor calendar`
          : `Rendez-vous ${created.bookingRef} synchronisé avec l’agenda du docteur`
    );
  };

  const resetWizard = () => {
    setConfirmedAppt(null);
    setFullName('');
    setPhone('');
    setNotes('');
    setError('');
    setStep(1);
  };

  const progressPct = ((step - 1) / (stepLabels.length - 1)) * 100;

  return (
    <SpotlightCard className="bg-white border border-[#0A3D49]/12 rounded-2xl p-5 sm:p-8 shadow-[0_24px_60px_-34px_rgba(10,61,73,0.35)]">
      {/* Animated Step Progress Header */}
      <div className="mb-7">
        <div className="relative flex items-center justify-between">
          {/* Background track */}
          <div className="absolute top-4 inset-x-4 h-[2px] bg-[#E6F4F7] rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-gradient-to-r from-[#00A8B5] via-[#0A3D49] to-[#C6A972]"
              initial={false}
              animate={{ width: `${progressPct}%` }}
              transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            />
          </div>

          {stepLabels.map((s) => {
            const Icon = s.icon;
            const completed = step > s.num;
            const active = step === s.num;
            const clickable = step < 6 && s.num < step;
            return (
              <button
                key={s.num}
                type="button"
                disabled={!clickable}
                onClick={() => clickable && setStep(s.num)}
                className={`relative z-10 flex flex-col items-center gap-1.5 group ${
                  clickable ? 'cursor-pointer' : 'cursor-default'
                }`}
              >
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border-2 transition-all duration-300 ${
                    completed
                      ? 'bg-[#00A8B5] border-[#00A8B5] text-white'
                      : active
                        ? 'bg-[#0A3D49] border-[#C6A972] text-white shadow-[0_0_0_4px_rgba(0,168,181,0.18)]'
                        : 'bg-white border-[#0A3D49]/15 text-[#526C76]'
                  }`}
                >
                  {completed ? <Check className="w-3.5 h-3.5" /> : <Icon className="w-3.5 h-3.5" />}
                </div>
                <span
                  className={`text-[10px] sm:text-[11px] font-semibold hidden sm:block whitespace-nowrap ${
                    active ? 'text-[#071E26]' : completed ? 'text-[#0891A5]' : 'text-[#526C76]'
                  }`}
                >
                  {s.label}
                </span>
              </button>
            );
          })}
        </div>
        <div className="sm:hidden text-center text-xs font-semibold text-[#0A3D49] mt-3">
          {step}/6 — {stepLabels[step - 1].label}
        </div>
      </div>

      {/* Step Content Viewport */}
      <AnimatePresence mode="wait">
        <motion.div
          key={step}
          initial={{ opacity: 0, x: isAr ? -16 : 16 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: isAr ? 16 : -16 }}
          transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
          className="min-h-[290px]"
        >
          {/* STEP 1: SELECT TREATMENT */}
          {step === 1 && (
            <div className="space-y-4">
              <div>
                <h3 className="font-display text-2xl font-semibold text-[#071E26]">
                  {lang === 'ar'
                    ? 'اختر نوع العلاج المطلوب'
                    : lang === 'en'
                      ? 'Choose your treatment'
                      : 'Sélectionnez votre soin'}
                </h3>
                <p className="text-xs text-[#526C76] mt-1">
                  {lang === 'ar'
                    ? 'أسعار ومدة تقريبية بالدينار الجزائري (للعرض التجريبي).'
                    : lang === 'en'
                      ? 'Estimated duration and demo reference fee in DZD.'
                      : 'Durée et tarif indicatif en DZD (démonstration).'}
                </p>
              </div>
              <div className="grid sm:grid-cols-2 gap-2.5 max-h-[300px] overflow-y-auto pe-1">
                {ALL_TREATMENT_CATEGORIES.map((cat) => {
                  const active = selectedType === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedType(cat)}
                      className={`p-3.5 rounded-xl border text-start transition-all duration-200 ${
                        active
                          ? 'bg-[#0A3D49] text-white border-[#0A3D49] shadow-[0_12px_28px_-14px_rgba(10,61,73,0.6)]'
                          : 'bg-[#F8FAFB] text-[#071E26] border-[#0A3D49]/12 hover:border-[#00A8B5] hover:bg-white'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-sm font-semibold leading-snug">
                          {TREATMENT_LABELS[lang][cat]}
                        </span>
                        {active && <Check className="w-4 h-4 text-[#00D2E0] shrink-0 mt-0.5" />}
                      </div>
                      <div
                        className={`flex items-center justify-between text-[11px] font-mono mt-2 ${
                          active ? 'text-white/80' : 'text-[#526C76]'
                        }`}
                      >
                        <span>{SERVICE_DURATION[cat]} min</span>
                        <span>{formatDZD(DEFAULT_TREATMENT_PRICES[cat], lang)}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 2: INTERACTIVE DATE CALENDAR */}
          {step === 2 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="font-display text-2xl font-semibold text-[#071E26]">
                    {lang === 'ar' ? 'اختر اليوم المناسب' : lang === 'en' ? 'Select a date' : 'Choisissez la date'}
                  </h3>
                  <p className="text-xs text-[#526C76] mt-0.5">
                    {TREATMENT_LABELS[lang][selectedType]} · {duration} min
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={calendarOffset <= 0}
                    onClick={() => setCalendarOffset((c) => Math.max(0, c - 1))}
                    className="p-2 rounded-lg border border-[#0A3D49]/15 text-[#0A3D49] hover:bg-[#F0F8FA] disabled:opacity-35"
                    aria-label="Previous month"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="text-xs font-semibold text-[#071E26] min-w-[110px] text-center capitalize">
                    {monthData.label}
                  </span>
                  <button
                    type="button"
                    disabled={calendarOffset >= 3}
                    onClick={() => setCalendarOffset((c) => Math.min(3, c + 1))}
                    className="p-2 rounded-lg border border-[#0A3D49]/15 text-[#0A3D49] hover:bg-[#F0F8FA] disabled:opacity-35"
                    aria-label="Next month"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-7 gap-1.5 text-center">
                {weekdayLabels.map((wd) => (
                  <div key={wd} className="text-[11px] font-semibold text-[#526C76] py-1">
                    {wd}
                  </div>
                ))}
                {monthData.cells.map((cell, idx) => {
                  if (!cell.date) return <div key={`empty-${idx}`} />;
                  const active = selectedDate === cell.date;
                  const full = !cell.isPast && (cell.freeCount ?? 0) === 0;
                  return (
                    <button
                      key={cell.date}
                      type="button"
                      disabled={cell.isPast || full}
                      onClick={() => setSelectedDate(cell.date!)}
                      className={`h-12 rounded-xl border text-center flex flex-col items-center justify-center transition-all duration-150 ${
                        active
                          ? 'bg-[#0A3D49] border-[#0A3D49] text-white shadow-md scale-[1.03]'
                          : cell.isPast || full
                            ? 'bg-[#F8FAFB] border-transparent text-[#526C76]/35 cursor-not-allowed'
                            : 'bg-white border-[#0A3D49]/12 text-[#071E26] hover:border-[#00A8B5] hover:bg-[#F0F8FA]'
                      }`}
                    >
                      <span className="font-mono text-xs font-bold leading-none">{cell.day}</span>
                      {!cell.isPast && (
                        <span
                          className={`text-[9px] font-mono mt-1 leading-none ${
                            active ? 'text-[#00D2E0]' : full ? 'text-rose-400' : 'text-[#0891A5]'
                          }`}
                        >
                          {cell.freeCount}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
              <p className="text-[11px] text-[#526C76] text-center">
                {lang === 'ar'
                  ? 'الرقم أسفل كل يوم يعرض عدد المواعيد المتاحة حالياً.'
                  : lang === 'en'
                    ? 'The small number beneath each day shows open slots in real time.'
                    : 'Le chiffre sous chaque jour indique les créneaux disponibles en temps réel.'}
              </p>
            </div>
          )}

          {/* STEP 3: LIVE AVAILABLE TIME SLOTS */}
          {step === 3 && (
            <div className="space-y-4">
              <div>
                <h3 className="font-display text-2xl font-semibold text-[#071E26]">
                  {lang === 'ar'
                    ? 'اختر التوقيت المتاح'
                    : lang === 'en'
                      ? 'Choose an available time'
                      : 'Choisissez un horaire disponible'}
                </h3>
                <p className="text-xs font-mono text-[#0891A5] mt-1">
                  {selectedDate} · {duration} min · {TREATMENT_LABELS[lang][selectedType]}
                </p>
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                {slotStates.map((slot) => {
                  const active = selectedTime === slot.time && slot.available;
                  return (
                    <button
                      key={slot.time}
                      type="button"
                      disabled={!slot.available}
                      onClick={() => setSelectedTime(slot.time)}
                      className={`py-3 px-2 rounded-xl border text-center transition-all duration-150 ${
                        active
                          ? 'bg-[#00A8B5] border-[#00A8B5] text-white shadow-[0_10px_24px_-10px_rgba(0,168,181,0.75)] scale-[1.03]'
                          : !slot.available
                            ? 'bg-slate-100 border-slate-200 text-slate-400 line-through cursor-not-allowed'
                            : 'bg-[#F8FAFB] border-[#0A3D49]/15 text-[#071E26] hover:border-[#00A8B5] hover:bg-white'
                      }`}
                    >
                      <div className="font-mono text-sm font-bold tabular-nums">{slot.time}</div>
                      <div
                        className={`text-[10px] mt-0.5 ${
                          active ? 'text-white/90' : !slot.available ? 'text-slate-400' : 'text-[#0891A5]'
                        }`}
                      >
                        {slot.available
                          ? lang === 'ar' ? 'متاح' : lang === 'en' ? 'Open' : 'Libre'
                          : lang === 'ar' ? 'محجوز' : lang === 'en' ? 'Booked' : 'Réservé'}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 4: PATIENT INFORMATION */}
          {step === 4 && (
            <div className="space-y-4">
              <div>
                <h3 className="font-display text-2xl font-semibold text-[#071E26]">
                  {lang === 'ar'
                    ? 'بيانات المريض'
                    : lang === 'en'
                      ? 'Your contact information'
                      : 'Vos coordonnées'}
                </h3>
                <p className="text-xs text-[#526C76] mt-0.5">
                  {lang === 'ar'
                    ? 'سيتم ربط الموعد تلقائياً بسجل العيادة.'
                    : lang === 'en'
                      ? 'Your request syncs immediately with the clinic schedule.'
                      : 'Votre demande est synchronisée immédiatement avec l’agenda clinique.'}
                </p>
              </div>
              <div className="grid sm:grid-cols-2 gap-4 pt-1">
                <div>
                  <label className="block text-xs font-semibold text-[#0A3D49] mb-1.5">
                    {copy.fullName} *
                  </label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder={lang === 'ar' ? 'مثال: سارة بن علي' : 'Ex : Sara Benali'}
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#0A3D49]/20 bg-[#F8FAFB] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#00A8B5]/35"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0A3D49] mb-1.5">
                    {copy.phone} *
                  </label>
                  <input
                    type="tel"
                    dir="ltr"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="0550 00 00 00"
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#0A3D49]/20 bg-[#F8FAFB] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#00A8B5]/35 font-mono"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#0A3D49] mb-1.5">
                    {copy.notes}
                  </label>
                  <textarea
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder={
                      lang === 'ar'
                        ? 'أي ملاحظات أو أعراض تود إبلاغ الطبيب بها...'
                        : lang === 'en'
                          ? 'Optional symptoms or preferences...'
                          : 'Symptômes ou préférences (facultatif)...'
                    }
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#0A3D49]/20 bg-[#F8FAFB] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#00A8B5]/35"
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 5: REVIEW BOOKING */}
          {step === 5 && (
            <div className="space-y-4">
              <div>
                <h3 className="font-display text-2xl font-semibold text-[#071E26]">
                  {lang === 'ar'
                    ? 'مراجعة تفاصيل الموعد'
                    : lang === 'en'
                      ? 'Review your appointment'
                      : 'Vérifiez votre demande'}
                </h3>
                <p className="text-xs text-[#526C76] mt-0.5">
                  {lang === 'ar'
                    ? 'يمكنك تعديل أي خطوة قبل التأكيد النهائي.'
                    : lang === 'en'
                      ? 'Confirm details below or jump back to edit any step.'
                      : 'Vérifiez les informations avant validation définitive.'}
                </p>
              </div>
              <div className="rounded-xl border border-[#0A3D49]/15 bg-[#F8FAFB] divide-y divide-[#0A3D49]/10 text-sm">
                {[
                  {
                    label: lang === 'ar' ? 'العلاج' : lang === 'en' ? 'Treatment' : 'Soin',
                    value: `${TREATMENT_LABELS[lang][selectedType]} (${duration} min)`,
                    editStep: 1,
                  },
                  {
                    label: lang === 'ar' ? 'التاريخ' : lang === 'en' ? 'Date' : 'Date',
                    value: selectedDate,
                    editStep: 2,
                    mono: true,
                  },
                  {
                    label: lang === 'ar' ? 'الوقت' : lang === 'en' ? 'Time' : 'Heure',
                    value: selectedTime,
                    editStep: 3,
                    mono: true,
                  },
                  {
                    label: lang === 'ar' ? 'المريض' : lang === 'en' ? 'Patient' : 'Patient',
                    value: `${fullName} · ${phone}`,
                    editStep: 4,
                  },
                  {
                    label: lang === 'ar' ? 'السعر التقديري' : lang === 'en' ? 'Reference fee' : 'Tarif indicatif',
                    value: formatDZD(DEFAULT_TREATMENT_PRICES[selectedType], lang),
                    editStep: 1,
                    mono: true,
                  },
                ].map((row) => (
                  <div key={row.label} className="px-4 py-3 flex items-center justify-between gap-3">
                    <div>
                      <div className="text-[11px] text-[#526C76]">{row.label}</div>
                      <div className={`font-semibold text-[#071E26] mt-0.5 ${row.mono ? 'font-mono tabular-nums' : ''}`}>
                        {row.value}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setStep(row.editStep)}
                      className="text-xs font-medium text-[#0891A5] hover:underline shrink-0"
                    >
                      {lang === 'ar' ? 'تعديل' : lang === 'en' ? 'Edit' : 'Modifier'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* STEP 6: CONFIRMED CELEBRATION */}
          {step === 6 && confirmedAppt && (
            <div className="py-6 text-center space-y-5">
              <motion.div
                initial={{ scale: 0, rotate: -25 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: 'spring', stiffness: 260, damping: 18 }}
                className="w-16 h-16 rounded-full bg-gradient-to-br from-[#00A8B5] to-[#0A3D49] text-white flex items-center justify-center mx-auto shadow-[0_18px_40px_-10px_rgba(0,168,181,0.7)]"
              >
                <Check className="w-8 h-8" />
              </motion.div>

              <div>
                <h3 className="font-display text-3xl font-semibold text-[#071E26]">
                  {copy.bookingSuccessTitle}
                </h3>
                <p className="text-sm text-[#526C76] max-w-md mx-auto mt-1.5">
                  {copy.bookingSuccessDesc}
                </p>
              </div>

              <div className="inline-flex flex-col items-center px-6 py-3 rounded-xl bg-[#F0F8FA] border border-[#00A8B5]/35">
                <span className="text-[10px] uppercase tracking-[0.2em] text-[#0891A5] font-semibold">
                  {lang === 'ar' ? 'رقم مرجع الحجز' : lang === 'en' ? 'Booking reference' : 'Référence de réservation'}
                </span>
                <span className="font-mono text-2xl font-bold text-[#071E26] tracking-wider mt-0.5">
                  {confirmedAppt.bookingRef}
                </span>
                <span className="font-mono text-xs text-[#526C76] mt-1">
                  {confirmedAppt.date} · {confirmedAppt.time}
                </span>
              </div>

              <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                <MagneticButton
                  onClick={onOpenDoctorDemo}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0A3D49] hover:bg-[#0E5261] text-white text-sm font-semibold transition-colors"
                >
                  <span>{copy.viewInDashboard}</span>
                  <ArrowUpRight className="w-4 h-4 text-[#D9BE86]" />
                </MagneticButton>
                <button
                  type="button"
                  onClick={resetWizard}
                  className="px-5 py-2.5 rounded-lg border border-[#0A3D49]/20 text-[#0A3D49] text-sm font-medium hover:bg-[#F0F8FA]"
                >
                  {lang === 'ar' ? 'حجز موعد آخر' : lang === 'en' ? 'Book another' : 'Nouveau rendez-vous'}
                </button>
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      {/* Validation Error Banner */}
      {error && step < 6 && (
        <div className="mt-4 flex items-center gap-2 text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Navigation Footer */}
      {step < 6 && (
        <div className="mt-6 pt-5 border-t border-[#0A3D49]/10 flex items-center justify-between gap-3">
          <button
            type="button"
            disabled={step === 1}
            onClick={() => {
              setError('');
              setStep((s) => Math.max(1, s - 1));
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-[#0A3D49]/18 text-xs font-semibold text-[#0A3D49] hover:bg-[#F0F8FA] disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
          >
            {isAr ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            <span>{lang === 'ar' ? 'السابق' : lang === 'en' ? 'Back' : 'Précédent'}</span>
          </button>

          {step < 5 ? (
            <MagneticButton
              onClick={goNext}
              className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-lg bg-[#0A3D49] hover:bg-[#0E5261] text-white text-xs font-semibold transition-colors shadow-[0_10px_24px_-12px_rgba(10,61,73,0.6)]"
            >
              <span>{lang === 'ar' ? 'التالي' : lang === 'en' ? 'Continue' : 'Continuer'}</span>
              {isAr ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
            </MagneticButton>
          ) : (
            <MagneticButton
              onClick={handleConfirm}
              className="inline-flex items-center gap-2 px-7 py-2.5 rounded-lg bg-[#00A8B5] hover:bg-[#0891A5] text-white text-xs font-semibold transition-colors shadow-[0_12px_28px_-10px_rgba(0,168,181,0.75)]"
            >
              <Check className="w-4 h-4" />
              <span>{copy.submitBooking}</span>
            </MagneticButton>
          )}
        </div>
      )}
    </SpotlightCard>
  );
};
