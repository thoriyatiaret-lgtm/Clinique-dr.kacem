import React, { useState, useMemo } from 'react';
import {
  Search,
  Plus,
  Edit3,
  Trash2,
  ArrowLeft,
  ArrowRight,
  Phone,
  Mail,
  MapPin,
  AlertTriangle,
  X,
  Scan,
  Pill,
  ImagePlus,
  Printer,
} from 'lucide-react';
import {
  useClinic,
  getInvoiceTotal,
  getInvoicePaid,
  getInvoiceStatus,
} from '../../store/ClinicContext';
import { DentalChart } from '../DentalChart';
import {
  formatDZD,
  MEDIA_ASSETS,
  APPOINTMENT_STATUS_COLOR,
  INVOICE_STATUS_COLOR,
} from '../../constants/media';
import {
  TREATMENT_LABELS,
  APPT_STATUS_LABELS,
  TREATMENT_STATUS_LABELS,
  INVOICE_STATUS_LABELS,
} from '../../i18n/translations';
import type { Gender, Patient } from '../../types/clinic';

interface PatientsModuleProps {
  initialSelectedPatientId?: string | null;
  mode?: 'patients' | 'medical_records';
  onOpenInvoice?: (invoiceId: string) => void;
}

export const PatientsModule: React.FC<PatientsModuleProps> = ({
  initialSelectedPatientId,
  mode = 'patients',
}) => {
  const {
    store,
    lang,
    addPatient,
    updatePatient,
    deletePatient,
    addPrescription,
    deletePrescription,
    addRadiograph,
    deleteRadiograph,
    getPatientBalance,
    pushToast,
  } = useClinic();
  const isAr = lang === 'ar';

  const [selectedId, setSelectedId] = useState<string | null>(
    initialSelectedPatientId ?? (mode === 'medical_records' ? store.patients[0]?.id ?? null : null)
  );
  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'with_balance' | 'with_allergies'>('all');
  const [profileTab, setProfileTab] = useState<
    'info' | 'medical' | 'chart' | 'treatments' | 'prescriptions' | 'radiographs' | 'appointments' | 'billing'
  >(mode === 'medical_records' ? 'medical' : 'info');

  // Prescription form state
  const [rxMed, setRxMed] = useState('');
  const [rxDose, setRxDose] = useState('500 mg — 2×/jour');
  const [rxDuration, setRxDuration] = useState('7 jours');
  const [rxInstructions, setRxInstructions] = useState('');

  // Radiograph form state
  const [radTitle, setRadTitle] = useState('');
  const [radKind, setRadKind] = useState<'panoramic' | 'periapical' | 'intraoral' | 'cbct'>('intraoral');
  const [radTooth, setRadTooth] = useState('');
  const [radPreview, setRadPreview] = useState<string>(MEDIA_ASSETS.intraoralMouth);
  const [radLightbox, setRadLightbox] = useState<string | null>(null);

  // Add / Edit modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPatient, setEditingPatient] = useState<Patient | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Form fields
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [gender, setGender] = useState<Gender>('female');
  const [dob, setDob] = useState('1990-01-01');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('Tiaret');
  const [bloodType, setBloodType] = useState('O+');
  const [historyText, setHistoryText] = useState('');
  const [allergiesText, setAllergiesText] = useState('');
  const [medsText, setMedsText] = useState('');
  const [notes, setNotes] = useState('');

  const filteredPatients = useMemo(() => {
    const q = search.trim().toLowerCase();
    return store.patients.filter((p) => {
      const matchSearch =
        !q ||
        `${p.firstName} ${p.lastName}`.toLowerCase().includes(q) ||
        p.phone.toLowerCase().includes(q) ||
        p.code.toLowerCase().includes(q);
      if (!matchSearch) return false;
      if (filterMode === 'with_balance') return getPatientBalance(p.id) > 0;
      if (filterMode === 'with_allergies') return p.allergies.length > 0;
      return true;
    });
  }, [store.patients, search, filterMode, getPatientBalance]);

  const selectedPatient = useMemo(
    () => store.patients.find((p) => p.id === selectedId) ?? null,
    [store.patients, selectedId]
  );

  const openAddModal = () => {
    setEditingPatient(null);
    setFirstName('');
    setLastName('');
    setGender('female');
    setDob('1992-05-15');
    setPhone('0550 00 ');
    setEmail('');
    setAddress('Tiaret');
    setBloodType('O+');
    setHistoryText('');
    setAllergiesText('');
    setMedsText('');
    setNotes('');
    setModalOpen(true);
  };

  const openEditModal = (p: Patient) => {
    setEditingPatient(p);
    setFirstName(p.firstName);
    setLastName(p.lastName);
    setGender(p.gender);
    setDob(p.dateOfBirth);
    setPhone(p.phone);
    setEmail(p.email);
    setAddress(p.address);
    setBloodType(p.bloodType);
    setHistoryText(p.medicalHistory.join(', '));
    setAllergiesText(p.allergies.join(', '));
    setMedsText(p.medications.join(', '));
    setNotes(p.notes);
    setModalOpen(true);
  };

  const handleSaveForm = (e: React.FormEvent) => {
    e.preventDefault();
    const parseList = (txt: string) =>
      txt
        .split(',')
        .map((x) => x.trim())
        .filter(Boolean);

    if (editingPatient) {
      updatePatient(editingPatient.id, {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        gender,
        dateOfBirth: dob,
        phone: phone.trim(),
        email: email.trim(),
        address: address.trim(),
        bloodType,
        medicalHistory: parseList(historyText),
        allergies: parseList(allergiesText),
        medications: parseList(medsText),
        notes: notes.trim(),
      });
      pushToast(
        lang === 'ar' ? 'تم تحديث ملف المريض' : lang === 'en' ? 'Patient updated' : 'Fiche patient mise à jour'
      );
    } else {
      const created = addPatient({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        gender,
        dateOfBirth: dob,
        phone: phone.trim(),
        email: email.trim(),
        address: address.trim(),
        bloodType,
        medicalHistory: parseList(historyText),
        allergies: parseList(allergiesText),
        medications: parseList(medsText),
        notes: notes.trim(),
      });
      setSelectedId(created.id);
      pushToast(
        lang === 'ar' ? 'تمت إضافة المريض بنجاح' : lang === 'en' ? 'Patient added' : 'Nouveau patient créé'
      );
    }
    setModalOpen(false);
  };

  const confirmDelete = () => {
    if (!confirmDeleteId) return;
    deletePatient(confirmDeleteId);
    if (selectedId === confirmDeleteId) setSelectedId(null);
    setConfirmDeleteId(null);
    pushToast(
      lang === 'ar' ? 'تم حذف ملف المريض' : lang === 'en' ? 'Patient deleted' : 'Dossier patient supprimé',
      'warning'
    );
  };

  // Detailed Patient Profile View
  if (selectedPatient) {
    const pTreatments = store.treatments.filter((t) => t.patientId === selectedPatient.id);
    const pAppointments = store.appointments
      .filter((a) => a.patientId === selectedPatient.id)
      .sort((a, b) => b.date.localeCompare(a.date));
    const pInvoices = store.invoices.filter((i) => i.patientId === selectedPatient.id);
    const balance = getPatientBalance(selectedPatient.id);

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            onClick={() => setSelectedId(null)}
            className="inline-flex items-center gap-2 text-sm font-medium text-[#0A3D49] hover:text-[#00A8B5] transition-colors"
          >
            {isAr ? <ArrowRight className="w-4 h-4" /> : <ArrowLeft className="w-4 h-4" />}
            <span>
              {lang === 'ar' ? 'العودة إلى قائمة المرضى' : lang === 'en' ? 'Back to patients' : 'Retour aux patients'}
            </span>
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setProfileTab('chart')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0A3D49] text-white text-xs font-semibold hover:bg-[#0E5261]"
            >
              <Scan className="w-3.5 h-3.5" />
              <span>{lang === 'ar' ? 'مخطط الأسنان' : lang === 'en' ? 'Dental chart' : 'Odontogramme'}</span>
            </button>
            <button
              onClick={() => openEditModal(selectedPatient)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#0A3D49]/20 text-[#0A3D49] text-xs font-medium hover:bg-[#F0F8FA]"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>{lang === 'ar' ? 'تعديل' : lang === 'en' ? 'Edit' : 'Modifier'}</span>
            </button>
            <button
              onClick={() => setConfirmDeleteId(selectedPatient.id)}
              className="p-1.5 rounded-lg bg-white border border-red-200 text-red-700 hover:bg-red-50"
              aria-label="Delete patient"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Profile Summary Card */}
        <div className="bg-white border border-[#0A3D49]/12 rounded-2xl p-5 sm:p-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-full bg-gradient-to-br from-[#0A3D49] to-[#00A8B5] text-white font-display text-xl font-semibold flex items-center justify-center shrink-0">
                {selectedPatient.firstName[0]}
                {selectedPatient.lastName[0]}
              </div>
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#071E26]">
                  {selectedPatient.firstName} {selectedPatient.lastName}
                </h2>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#526C76] mt-1 font-mono tabular-nums">
                  <span>{selectedPatient.code}</span>
                  <span aria-hidden="true">·</span>
                  <span>{selectedPatient.dateOfBirth}</span>
                  <span aria-hidden="true">·</span>
                  <span>{selectedPatient.bloodType}</span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-6">
              {selectedPatient.allergies.length > 0 && (
                <div className="inline-flex items-center gap-2 text-xs font-semibold text-red-800 bg-red-50 border border-red-200 px-3 py-1.5 rounded-lg">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>
                    {lang === 'ar' ? 'حساسية: ' : lang === 'en' ? 'Allergy: ' : 'Allergie : '}
                    {selectedPatient.allergies.join(', ')}
                  </span>
                </div>
              )}
              <div className="text-end">
                <div className="text-[11px] text-[#526C76]">
                  {lang === 'ar' ? 'الرصيد المتبقي' : lang === 'en' ? 'Balance due' : 'Solde restant'}
                </div>
                <div
                  className={`font-mono text-lg font-bold tabular-nums ${
                    balance > 0 ? 'text-amber-700' : 'text-emerald-700'
                  }`}
                >
                  {formatDZD(balance, lang)}
                </div>
              </div>
            </div>
          </div>

          {/* Profile Tabs */}
          <div className="mt-6 pt-4 border-t border-[#0A3D49]/10 flex items-center gap-1 overflow-x-auto">
            {(
              [
                { id: 'info', label: lang === 'ar' ? 'معلومات شخصية' : lang === 'en' ? 'Personal' : 'Informations' },
                { id: 'medical', label: lang === 'ar' ? 'التاريخ الطبي' : lang === 'en' ? 'Medical history' : 'Dossier médical' },
                { id: 'chart', label: lang === 'ar' ? 'مخطط الأسنان' : lang === 'en' ? 'Dental chart' : 'Odontogramme' },
                { id: 'treatments', label: `${lang === 'ar' ? 'العلاجات' : lang === 'en' ? 'Treatments' : 'Traitements'} (${pTreatments.length})` },
                { id: 'prescriptions', label: `${lang === 'ar' ? 'الوصفات' : lang === 'en' ? 'Prescriptions' : 'Ordonnances'} (${selectedPatient.prescriptions?.length ?? 0})` },
                { id: 'radiographs', label: `${lang === 'ar' ? 'الأشعة والصور' : lang === 'en' ? 'Imaging' : 'Imagerie'} (${selectedPatient.radiographs?.length ?? 0})` },
                { id: 'appointments', label: `${lang === 'ar' ? 'المواعيد' : lang === 'en' ? 'Visits' : 'RDV'} (${pAppointments.length})` },
                { id: 'billing', label: `${lang === 'ar' ? 'الفواتير' : lang === 'en' ? 'Billing' : 'Factures'} (${pInvoices.length})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setProfileTab(tab.id)}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  profileTab === tab.id
                    ? 'bg-[#0A3D49] text-white'
                    : 'text-[#526C76] hover:bg-[#F0F8FA] hover:text-[#0A3D49]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Active Tab Content */}
        {profileTab === 'info' && (
          <div className="grid md:grid-cols-2 gap-5">
            <div className="bg-white border border-[#0A3D49]/12 rounded-2xl p-5 space-y-4 text-sm">
              <h3 className="font-semibold text-[#071E26]">
                {lang === 'ar' ? 'بيانات الاتصال' : lang === 'en' ? 'Contact details' : 'Coordonnées'}
              </h3>
              <div className="space-y-3 text-[#3B5560]">
                <div className="flex items-center gap-3">
                  <Phone className="w-4 h-4 text-[#00A8B5]" />
                  <span className="font-mono" dir="ltr">{selectedPatient.phone}</span>
                </div>
                <div className="flex items-center gap-3">
                  <Mail className="w-4 h-4 text-[#00A8B5]" />
                  <span>{selectedPatient.email || '—'}</span>
                </div>
                <div className="flex items-center gap-3">
                  <MapPin className="w-4 h-4 text-[#00A8B5]" />
                  <span>{selectedPatient.address}</span>
                </div>
              </div>
            </div>

            <div className="bg-white border border-[#0A3D49]/12 rounded-2xl p-5 space-y-3">
              <h3 className="font-semibold text-[#071E26]">
                {lang === 'ar' ? 'ملاحظات الطبيب' : lang === 'en' ? 'Clinical notes' : 'Notes cliniques'}
              </h3>
              <p className="text-sm text-[#3B5560] leading-relaxed">
                {selectedPatient.notes || '—'}
              </p>
            </div>
          </div>
        )}

        {profileTab === 'medical' && (
          <div className="grid md:grid-cols-3 gap-5">
            <div className="bg-white border border-[#0A3D49]/12 rounded-2xl p-5 space-y-3">
              <h3 className="text-sm font-semibold text-[#071E26]">
                {lang === 'ar' ? 'السوابق الطبية' : lang === 'en' ? 'Medical history' : 'Antécédents médicaux'}
              </h3>
              {selectedPatient.medicalHistory.length === 0 ? (
                <p className="text-xs text-[#526C76]">RAS</p>
              ) : (
                <ul className="space-y-2 text-sm text-[#3B5560]">
                  {selectedPatient.medicalHistory.map((m, i) => (
                    <li key={i} className="pb-2 border-b border-[#0A3D49]/8 last:border-b-0">{m}</li>
                  ))}
                </ul>
              )}
            </div>

            <div className="bg-white border border-[#0A3D49]/12 rounded-2xl p-5 space-y-3">
              <h3 className="text-sm font-semibold text-red-800">
                {lang === 'ar' ? 'الحساسية' : lang === 'en' ? 'Allergies' : 'Allergies connues'}
              </h3>
              {selectedPatient.allergies.length === 0 ? (
                <p className="text-xs text-[#526C76]">
                  {lang === 'ar' ? 'لا توجد حساسية مسجلة' : lang === 'en' ? 'No known allergies' : 'Aucune allergie connue'}
                </p>
              ) : (
                <ul className="space-y-2 text-sm text-red-700 font-medium">
                  {selectedPatient.allergies.map((a, i) => (
                    <li key={i} className="pb-2 border-b border-red-100 last:border-b-0">{a}</li>
                  ))}
                </ul>
              )}
            </div>

            <div className="bg-white border border-[#0A3D49]/12 rounded-2xl p-5 space-y-3">
              <h3 className="text-sm font-semibold text-[#071E26]">
                {lang === 'ar' ? 'الأدوية الحالية' : lang === 'en' ? 'Current medications' : 'Traitements en cours'}
              </h3>
              {selectedPatient.medications.length === 0 ? (
                <p className="text-xs text-[#526C76]">
                  {lang === 'ar' ? 'لا يوجد دواء مسجل' : lang === 'en' ? 'None recorded' : 'Aucun médicament'}
                </p>
              ) : (
                <ul className="space-y-2 text-sm text-[#3B5560]">
                  {selectedPatient.medications.map((med, i) => (
                    <li key={i} className="pb-2 border-b border-[#0A3D49]/8 last:border-b-0">{med}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}

        {profileTab === 'chart' && (
          <DentalChart
            patient={selectedPatient}
            allPatients={store.patients}
            onPatientChange={(id) => setSelectedId(id)}
          />
        )}

        {profileTab === 'treatments' && (
          <div className="bg-white border border-[#0A3D49]/12 rounded-2xl overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#F0F8FA] text-[#0A3D49] text-xs font-semibold">
                <tr>
                  <th className="text-start px-4 py-3">{lang === 'ar' ? 'التاريخ' : 'Date'}</th>
                  <th className="text-start px-4 py-3">{lang === 'ar' ? 'السن' : 'FDI'}</th>
                  <th className="text-start px-4 py-3">{lang === 'ar' ? 'العلاج' : 'Acte'}</th>
                  <th className="text-start px-4 py-3">{lang === 'ar' ? 'الحالة' : 'Statut'}</th>
                  <th className="text-end px-4 py-3">{lang === 'ar' ? 'التكلفة' : 'Montant'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#0A3D49]/8">
                {pTreatments.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-[#526C76]">—</td>
                  </tr>
                ) : (
                  pTreatments.map((t) => (
                    <tr key={t.id} className="hover:bg-[#F8FAFB]">
                      <td className="px-4 py-3 font-mono text-xs tabular-nums">{t.date}</td>
                      <td className="px-4 py-3 font-mono text-xs font-bold text-[#0A3D49]">{t.toothFdi ?? '—'}</td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-[#071E26]">{t.description}</div>
                        <div className="text-xs text-[#526C76]">{TREATMENT_LABELS[lang][t.category]}</div>
                      </td>
                      <td className="px-4 py-3 text-xs">{TREATMENT_STATUS_LABELS[lang][t.status]}</td>
                      <td className="px-4 py-3 text-end font-mono tabular-nums font-medium">{formatDZD(t.cost, lang)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {profileTab === 'prescriptions' && (
          <div className="grid lg:grid-cols-12 gap-5">
            <div className="lg:col-span-5 bg-white border border-[#0A3D49]/12 rounded-2xl p-5 space-y-4">
              <div className="flex items-center gap-2">
                <Pill className="w-4 h-4 text-[#00A8B5]" />
                <h3 className="text-sm font-semibold text-[#071E26]">
                  {lang === 'ar' ? 'إضافة وصفة تجريبية' : lang === 'en' ? 'New demo prescription' : 'Nouvelle ordonnance (démo)'}
                </h3>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!rxMed.trim()) return;
                  addPrescription(selectedPatient.id, {
                    date: new Date().toISOString().split('T')[0],
                    medication: rxMed.trim(),
                    dosage: rxDose.trim(),
                    duration: rxDuration.trim(),
                    instructions: rxInstructions.trim(),
                    doctor: store.settings.doctorName,
                  });
                  setRxMed('');
                  setRxInstructions('');
                  pushToast(lang === 'ar' ? 'تمت إضافة الوصفة للملف' : 'Prescription added');
                }}
                className="space-y-3"
              >
                <input
                  required
                  value={rxMed}
                  onChange={(e) => setRxMed(e.target.value)}
                  placeholder={lang === 'ar' ? 'الدواء (مثال: Amoxicilline)' : 'Medication (e.g., Amoxicilline)'}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#0A3D49]/20"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    value={rxDose}
                    onChange={(e) => setRxDose(e.target.value)}
                    placeholder={lang === 'ar' ? 'الجرعة' : 'Dosage'}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#0A3D49]/20"
                  />
                  <input
                    value={rxDuration}
                    onChange={(e) => setRxDuration(e.target.value)}
                    placeholder={lang === 'ar' ? 'المدة' : 'Duration'}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#0A3D49]/20"
                  />
                </div>
                <textarea
                  rows={2}
                  value={rxInstructions}
                  onChange={(e) => setRxInstructions(e.target.value)}
                  placeholder={lang === 'ar' ? 'تعليمات الاستخدام...' : 'Instructions...'}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-[#0A3D49]/20"
                />
                <button
                  type="submit"
                  className="w-full py-2 rounded-lg bg-[#0A3D49] hover:bg-[#0E5261] text-white text-xs font-semibold"
                >
                  {lang === 'ar' ? 'إضافة الوصفة' : lang === 'en' ? 'Add prescription' : 'Ajouter à l’ordonnance'}
                </button>
              </form>
              <p className="text-[11px] text-[#526C76]">
                {lang === 'ar'
                  ? 'بيانات تجريبية للعرض فقط وليست وصفات طبية فعلية.'
                  : 'Demo record only — not a real clinical prescription.'}
              </p>
            </div>

            <div className="lg:col-span-7 bg-white border border-[#0A3D49]/12 rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-[#071E26]">
                  {lang === 'ar' ? 'سجل الوصفات' : lang === 'en' ? 'Prescription history' : 'Ordonnances enregistrées'}
                </h3>
                {(selectedPatient.prescriptions?.length ?? 0) > 0 && (
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0891A5] hover:underline"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>{lang === 'ar' ? 'طباعة' : 'Imprimer'}</span>
                  </button>
                )}
              </div>
              {!(selectedPatient.prescriptions && selectedPatient.prescriptions.length > 0) ? (
                <p className="py-10 text-center text-xs text-[#526C76]">—</p>
              ) : (
                <div className="space-y-2.5">
                  {selectedPatient.prescriptions.map((rx) => (
                    <div key={rx.id} className="p-3.5 rounded-xl bg-[#F8FAFB] border border-[#0A3D49]/10 flex items-start justify-between gap-3">
                      <div>
                        <div className="font-semibold text-sm text-[#071E26]">{rx.medication}</div>
                        <div className="text-xs font-mono text-[#0891A5] mt-0.5">
                          {rx.dosage} · {rx.duration}
                        </div>
                        {rx.instructions && <p className="text-xs text-[#3B5560] mt-1">{rx.instructions}</p>}
                        <div className="text-[10px] font-mono text-[#526C76] mt-1">
                          {rx.date} · {rx.doctor}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => deletePrescription(selectedPatient.id, rx.id)}
                        className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg"
                        aria-label="Delete prescription"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {profileTab === 'radiographs' && (
          <div className="space-y-5">
            <div className="bg-white border border-[#0A3D49]/12 rounded-2xl p-5">
              <div className="flex items-center gap-2 mb-3">
                <ImagePlus className="w-4 h-4 text-[#00A8B5]" />
                <h3 className="text-sm font-semibold text-[#071E26]">
                  {lang === 'ar' ? 'إضافة صورة سريرية أو أشعة' : lang === 'en' ? 'Add radiograph / image' : 'Ajouter une radiographie / image'}
                </h3>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!radTitle.trim()) return;
                  addRadiograph(selectedPatient.id, {
                    date: new Date().toISOString().split('T')[0],
                    title: radTitle.trim(),
                    kind: radKind,
                    toothFdi: radTooth ? Number(radTooth) : null,
                    imageUrl: radPreview,
                    notes: lang === 'ar' ? 'صورة توضيحية تجريبية' : 'Demonstration imaging entry',
                  });
                  setRadTitle('');
                  setRadTooth('');
                  pushToast(lang === 'ar' ? 'تمت إضافة الصورة للملف' : 'Image added to record');
                }}
                className="grid sm:grid-cols-12 gap-3 items-end"
              >
                <div className="sm:col-span-4">
                  <label className="block text-[11px] font-medium text-[#0A3D49] mb-1">
                    {lang === 'ar' ? 'العنوان' : 'Title'}
                  </label>
                  <input
                    required
                    value={radTitle}
                    onChange={(e) => setRadTitle(e.target.value)}
                    placeholder={lang === 'ar' ? 'مثال: صورة أمامية' : 'e.g., Frontal control'}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-[#0A3D49]/20"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-medium text-[#0A3D49] mb-1">Type</label>
                  <select
                    value={radKind}
                    onChange={(e) => setRadKind(e.target.value as typeof radKind)}
                    className="w-full px-2.5 py-2 text-xs rounded-lg border border-[#0A3D49]/20 bg-white"
                  >
                    <option value="intraoral">Intraoral</option>
                    <option value="panoramic">Panoramic</option>
                    <option value="periapical">Periapical</option>
                    <option value="cbct">CBCT 3D</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-medium text-[#0A3D49] mb-1">FDI</label>
                  <input
                    type="number"
                    min={11}
                    max={85}
                    value={radTooth}
                    onChange={(e) => setRadTooth(e.target.value)}
                    placeholder="16"
                    className="w-full px-2.5 py-2 text-xs font-mono rounded-lg border border-[#0A3D49]/20"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-medium text-[#0A3D49] mb-1">
                    {lang === 'ar' ? 'ملف محلي' : 'File'}
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const reader = new FileReader();
                      reader.onload = () => {
                        if (typeof reader.result === 'string') setRadPreview(reader.result);
                      };
                      reader.readAsDataURL(file);
                    }}
                    className="w-full text-[11px] text-[#526C76] file:me-2 file:py-1.5 file:px-2 file:rounded file:border-0 file:bg-[#E6F4F7] file:text-[#0A3D49] file:font-semibold"
                  />
                </div>
                <div className="sm:col-span-2">
                  <button
                    type="submit"
                    className="w-full py-2 px-3 rounded-lg bg-[#0A3D49] text-white text-xs font-semibold hover:bg-[#0E5261]"
                  >
                    {lang === 'ar' ? 'إضافة' : 'Ajouter'}
                  </button>
                </div>
              </form>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {((selectedPatient.radiographs && selectedPatient.radiographs.length > 0)
                ? selectedPatient.radiographs
                : [
                    {
                      id: 'demo-rad-1',
                      date: selectedPatient.createdAt,
                      title: lang === 'ar' ? 'صورة أمامية مرجعية (عرض تجريبي)' : 'Reference frontal photo (Demo)',
                      kind: 'intraoral' as const,
                      toothFdi: null,
                      imageUrl: MEDIA_ASSETS.intraoralMouth,
                      notes: 'Demo visual asset',
                    },
                  ]
              ).map((rad) => (
                <div key={rad.id} className="bg-white border border-[#0A3D49]/12 rounded-2xl overflow-hidden group">
                  <button
                    type="button"
                    onClick={() => setRadLightbox(rad.imageUrl)}
                    className="block w-full aspect-[16/10] bg-[#071E26] overflow-hidden"
                  >
                    <img
                      src={rad.imageUrl}
                      alt={rad.title}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </button>
                  <div className="p-3.5 flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#071E26] truncate">{rad.title}</div>
                      <div className="text-[10px] font-mono text-[#526C76] mt-0.5 uppercase">
                        {rad.kind}{rad.toothFdi ? ` · #${rad.toothFdi}` : ''} · {rad.date}
                      </div>
                    </div>
                    {rad.id !== 'demo-rad-1' && (
                      <button
                        type="button"
                        onClick={() => deleteRadiograph(selectedPatient.id, rad.id)}
                        className="p-1 text-red-600 hover:bg-red-50 rounded"
                        aria-label="Delete image"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {radLightbox && (
              <div
                onClick={() => setRadLightbox(null)}
                className="fixed inset-0 z-50 bg-[#071E26]/85 backdrop-blur-sm flex items-center justify-center p-4"
              >
                <button
                  type="button"
                  onClick={() => setRadLightbox(null)}
                  className="absolute top-5 end-5 p-2 rounded-full bg-white/15 text-white hover:bg-white/25"
                >
                  <X className="w-5 h-5" />
                </button>
                <img
                  src={radLightbox}
                  alt="Clinical imaging preview"
                  className="max-w-full max-h-[85vh] rounded-xl shadow-2xl"
                />
              </div>
            )}
          </div>
        )}

        {profileTab === 'appointments' && (
          <div className="bg-white border border-[#0A3D49]/12 rounded-2xl divide-y divide-[#0A3D49]/8">
            {pAppointments.length === 0 ? (
              <p className="p-8 text-center text-sm text-[#526C76]">—</p>
            ) : (
              pAppointments.map((a) => (
                <div key={a.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="font-mono text-sm font-semibold text-[#0A3D49] tabular-nums">
                      {a.date} · {a.time} ({a.duration} min)
                    </div>
                    <div className="text-xs text-[#526C76] mt-0.5">
                      {TREATMENT_LABELS[lang][a.type]} — {a.notes}
                    </div>
                  </div>
                  <span className={`text-xs font-medium px-2.5 py-1 rounded border ${APPOINTMENT_STATUS_COLOR[a.status]}`}>
                    {APPT_STATUS_LABELS[lang][a.status]}
                  </span>
                </div>
              ))
            )}
          </div>
        )}

        {profileTab === 'billing' && (
          <div className="bg-white border border-[#0A3D49]/12 rounded-2xl overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#F0F8FA] text-[#0A3D49] text-xs font-semibold">
                <tr>
                  <th className="text-start px-4 py-3">{lang === 'ar' ? 'رقم الفاتورة' : 'N°'}</th>
                  <th className="text-start px-4 py-3">{lang === 'ar' ? 'التاريخ' : 'Date'}</th>
                  <th className="text-end px-4 py-3">{lang === 'ar' ? 'الإجمالي' : 'Total'}</th>
                  <th className="text-end px-4 py-3">{lang === 'ar' ? 'المدفوع' : 'Payé'}</th>
                  <th className="text-start px-4 py-3">{lang === 'ar' ? 'الحالة' : 'Statut'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#0A3D49]/8">
                {pInvoices.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-[#526C76]">—</td>
                  </tr>
                ) : (
                  pInvoices.map((inv) => {
                    const st = getInvoiceStatus(inv);
                    return (
                      <tr key={inv.id}>
                        <td className="px-4 py-3 font-mono text-xs font-semibold">{inv.number}</td>
                        <td className="px-4 py-3 font-mono text-xs tabular-nums">{inv.date}</td>
                        <td className="px-4 py-3 text-end font-mono tabular-nums">{formatDZD(getInvoiceTotal(inv), lang)}</td>
                        <td className="px-4 py-3 text-end font-mono tabular-nums">{formatDZD(getInvoicePaid(inv), lang)}</td>
                        <td className={`px-4 py-3 text-xs font-semibold ${INVOICE_STATUS_COLOR[st]}`}>
                          {INVOICE_STATUS_LABELS[lang][st]}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Delete Confirmation Modal */}
        {confirmDeleteId && (
          <div className="fixed inset-0 z-50 bg-[#071E26]/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-sm w-full p-6 space-y-4">
              <h3 className="text-lg font-semibold text-[#071E26]">
                {lang === 'ar' ? 'تأكيد حذف المريض' : lang === 'en' ? 'Confirm patient deletion' : 'Confirmer la suppression'}
              </h3>
              <p className="text-sm text-[#526C76]">
                {lang === 'ar'
                  ? 'سيتم حذف جميع المواعيد والعلاجات والفواتير المرتبطة بهذا المريض.'
                  : lang === 'en'
                    ? 'All linked appointments, treatments, and invoices for this patient will also be removed.'
                    : 'Tous les rendez-vous, traitements et factures associés à ce patient seront supprimés.'}
              </p>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  onClick={() => setConfirmDeleteId(null)}
                  className="px-4 py-2 text-xs font-medium rounded-lg border border-[#0A3D49]/20 text-[#0A3D49]"
                >
                  {lang === 'ar' ? 'إلغاء' : 'Annuler'}
                </button>
                <button
                  onClick={confirmDelete}
                  className="px-4 py-2 text-xs font-semibold rounded-lg bg-red-600 text-white hover:bg-red-700"
                >
                  {lang === 'ar' ? 'حذف نهائي' : 'Supprimer'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#071E26]">
            {lang === 'ar' ? 'إدارة المرضى' : lang === 'en' ? 'Patients' : 'Patients'}
          </h1>
          <p className="text-xs text-[#526C76] mt-0.5 tabular-nums">
            {store.patients.length} {lang === 'ar' ? 'ملف طبي نشط' : lang === 'en' ? 'active clinical records' : 'dossiers patients fictifs'}
          </p>
        </div>

        <button
          onClick={openAddModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0A3D49] hover:bg-[#0E5261] text-white text-xs font-semibold transition-colors whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>{lang === 'ar' ? 'إضافة مريض جديد' : lang === 'en' ? 'New patient' : 'Nouveau patient'}</span>
        </button>
      </div>

      {/* Search + Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#526C76] absolute top-1/2 -translate-y-1/2 start-3.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={lang === 'ar' ? 'ابحث بالاسم أو رقم الهاتف أو الكود...' : lang === 'en' ? 'Search name, phone, or code...' : 'Rechercher par nom, téléphone ou code...'}
            className="w-full ps-10 pe-4 py-2.5 text-sm rounded-lg border border-[#0A3D49]/15 bg-white focus:outline-none focus:ring-2 focus:ring-[#00A8B5]/35"
          />
        </div>

        <div className="inline-flex items-center p-1 rounded-lg bg-[#E6F4F7] shrink-0 overflow-x-auto">
          {[
            { id: 'all', label: lang === 'ar' ? 'الكل' : lang === 'en' ? 'All' : 'Tous' },
            { id: 'with_balance', label: lang === 'ar' ? 'رصيد متبقي' : lang === 'en' ? 'Balance due' : 'Solde dû' },
            { id: 'with_allergies', label: lang === 'ar' ? 'حساسية' : lang === 'en' ? 'Allergies' : 'Allergies' },
          ].map((f) => (
            <button
              key={f.id}
              onClick={() => setFilterMode(f.id as typeof filterMode)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                filterMode === f.id ? 'bg-white text-[#0A3D49] shadow-sm' : 'text-[#526C76] hover:text-[#0A3D49]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Patient Directory Table */}
      <div className="bg-white border border-[#0A3D49]/12 rounded-2xl overflow-x-auto">
        <table className="w-full text-sm min-w-[680px]">
          <thead className="bg-[#F0F8FA] text-[#0A3D49] text-xs font-semibold">
            <tr>
              <th className="text-start px-4 py-3">{lang === 'ar' ? 'المريض' : 'Patient'}</th>
              <th className="text-start px-4 py-3">{lang === 'ar' ? 'الهاتف' : 'Téléphone'}</th>
              <th className="text-start px-4 py-3">{lang === 'ar' ? 'تاريخ الميلاد' : 'Naissance'}</th>
              <th className="text-start px-4 py-3">{lang === 'ar' ? 'الحساسية' : 'Allergies'}</th>
              <th className="text-end px-4 py-3">{lang === 'ar' ? 'الرصيد المتبقي' : 'Solde dû'}</th>
              <th className="text-end px-4 py-3">{lang === 'ar' ? 'إجراءات' : 'Actions'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#0A3D49]/8">
            {filteredPatients.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-[#526C76]">
                  {lang === 'ar' ? 'لم يتم العثور على مرضى.' : 'Aucun patient trouvé.'}
                </td>
              </tr>
            ) : (
              filteredPatients.map((p) => {
                const balance = getPatientBalance(p.id);
                return (
                  <tr
                    key={p.id}
                    onClick={() => setSelectedId(p.id)}
                    className="hover:bg-[#F8FAFB] cursor-pointer transition-colors"
                  >
                    <td className="px-4 py-3">
                      <div className="font-semibold text-[#071E26]">
                        {p.firstName} {p.lastName}
                      </div>
                      <div className="text-xs font-mono text-[#526C76]">{p.code}</div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs tabular-nums" dir="ltr">
                      {p.phone}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs tabular-nums text-[#526C76]">
                      {p.dateOfBirth}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      {p.allergies.length > 0 ? (
                        <span className="text-red-700 font-medium">{p.allergies.join(', ')}</span>
                      ) : (
                        <span className="text-[#526C76]">—</span>
                      )}
                    </td>
                    <td className={`px-4 py-3 text-end font-mono text-xs tabular-nums font-semibold ${balance > 0 ? 'text-amber-700' : 'text-emerald-700'}`}>
                      {formatDZD(balance, lang)}
                    </td>
                    <td className="px-4 py-3 text-end" onClick={(e) => e.stopPropagation()}>
                      <div className="inline-flex items-center gap-1">
                        <button
                          onClick={() => {
                            setSelectedId(p.id);
                            setProfileTab('chart');
                          }}
                          className="p-1.5 rounded-md text-[#0891A5] hover:bg-[#E6F4F7]"
                          title="Open dental chart"
                        >
                          <Scan className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => openEditModal(p)}
                          className="p-1.5 rounded-md text-[#0A3D49] hover:bg-[#E6F4F7]"
                          title="Edit"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setConfirmDeleteId(p.id)}
                          className="p-1.5 rounded-md text-red-700 hover:bg-red-50"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Add / Edit Patient Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-[#071E26]/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 my-8 shadow-xl">
            <div className="flex items-center justify-between pb-4 border-b border-[#0A3D49]/10">
              <h2 className="font-display text-2xl font-semibold text-[#071E26]">
                {editingPatient
                  ? lang === 'ar' ? 'تعديل ملف المريض' : 'Modifier le patient'
                  : lang === 'ar' ? 'إضافة مريض جديد' : 'Nouveau patient'}
              </h2>
              <button onClick={() => setModalOpen(false)} className="p-1.5 text-[#526C76] hover:text-[#071E26]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveForm} className="mt-5 grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#0A3D49] mb-1">
                  {lang === 'ar' ? 'الاسم' : 'Prénom'} *
                </label>
                <input required value={firstName} onChange={(e) => setFirstName(e.target.value)} className="w-full px-3 py-2 text-sm rounded-lg border border-[#0A3D49]/20" />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#0A3D49] mb-1">
                  {lang === 'ar' ? 'اللقب' : 'Nom'} *
                </label>
                <input required value={lastName} onChange={(e) => setLastName(e.target.value)} className="w-full px-3 py-2 text-sm rounded-lg border border-[#0A3D49]/20" />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#0A3D49] mb-1">
                  {lang === 'ar' ? 'الجنس' : 'Sexe'}
                </label>
                <select value={gender} onChange={(e) => setGender(e.target.value as Gender)} className="w-full px-3 py-2 text-sm rounded-lg border border-[#0A3D49]/20 bg-white">
                  <option value="female">{lang === 'ar' ? 'أنثى' : 'Femme'}</option>
                  <option value="male">{lang === 'ar' ? 'ذكر' : 'Homme'}</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#0A3D49] mb-1">
                  {lang === 'ar' ? 'تاريخ الميلاد' : 'Date de naissance'}
                </label>
                <input type="date" value={dob} onChange={(e) => setDob(e.target.value)} className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-[#0A3D49]/20" />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#0A3D49] mb-1">
                  {lang === 'ar' ? 'الهاتف' : 'Téléphone'} *
                </label>
                <input required dir="ltr" value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-[#0A3D49]/20" />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#0A3D49] mb-1">
                  {lang === 'ar' ? 'فصيلة الدم' : 'Groupe sanguin'}
                </label>
                <select value={bloodType} onChange={(e) => setBloodType(e.target.value)} className="w-full px-3 py-2 text-sm rounded-lg border border-[#0A3D49]/20 bg-white">
                  {['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'].map((b) => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#0A3D49] mb-1">Email</label>
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full px-3 py-2 text-sm rounded-lg border border-[#0A3D49]/20" />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#0A3D49] mb-1">
                  {lang === 'ar' ? 'العنوان' : 'Adresse'}
                </label>
                <input value={address} onChange={(e) => setAddress(e.target.value)} className="w-full px-3 py-2 text-sm rounded-lg border border-[#0A3D49]/20" />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#0A3D49] mb-1">
                  {lang === 'ar' ? 'السوابق الطبية (مفصولة بفاصلة)' : 'Antécédents médicaux (séparés par virgule)'}
                </label>
                <input value={historyText} onChange={(e) => setHistoryText(e.target.value)} className="w-full px-3 py-2 text-sm rounded-lg border border-[#0A3D49]/20" />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#0A3D49] mb-1">
                  {lang === 'ar' ? 'الحساسية (مفصولة بفاصلة)' : 'Allergies (virgules)'}
                </label>
                <input value={allergiesText} onChange={(e) => setAllergiesText(e.target.value)} className="w-full px-3 py-2 text-sm rounded-lg border border-[#0A3D49]/20" />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#0A3D49] mb-1">
                  {lang === 'ar' ? 'الأدوية الحالية' : 'Médicaments actuels'}
                </label>
                <input value={medsText} onChange={(e) => setMedsText(e.target.value)} className="w-full px-3 py-2 text-sm rounded-lg border border-[#0A3D49]/20" />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#0A3D49] mb-1">
                  {lang === 'ar' ? 'ملاحظات' : 'Notes'}
                </label>
                <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full px-3 py-2 text-sm rounded-lg border border-[#0A3D49]/20" />
              </div>

              <div className="sm:col-span-2 flex items-center justify-end gap-2 pt-3 border-t border-[#0A3D49]/10">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-xs font-medium rounded-lg border border-[#0A3D49]/20 text-[#0A3D49]">
                  {lang === 'ar' ? 'إلغاء' : 'Annuler'}
                </button>
                <button type="submit" className="px-5 py-2 text-xs font-semibold rounded-lg bg-[#0A3D49] text-white hover:bg-[#0E5261]">
                  {lang === 'ar' ? 'حفظ' : 'Enregistrer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirm Modal */}
      {confirmDeleteId && (
        <div className="fixed inset-0 z-50 bg-[#071E26]/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 space-y-4">
            <h3 className="text-lg font-semibold text-[#071E26]">
              {lang === 'ar' ? 'تأكيد الحذف' : 'Confirmer la suppression'}
            </h3>
            <p className="text-sm text-[#526C76]">
              {lang === 'ar'
                ? 'هل تريد حذف هذا الملف الطبي نهائياً من بيانات العرض؟'
                : 'Voulez-vous supprimer définitivement ce dossier patient de la démonstration ?'}
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button onClick={() => setConfirmDeleteId(null)} className="px-4 py-2 text-xs font-medium rounded-lg border border-[#0A3D49]/20 text-[#0A3D49]">
                {lang === 'ar' ? 'إلغاء' : 'Annuler'}
              </button>
              <button onClick={confirmDelete} className="px-4 py-2 text-xs font-semibold rounded-lg bg-red-600 text-white hover:bg-red-700">
                {lang === 'ar' ? 'حذف' : 'Supprimer'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
