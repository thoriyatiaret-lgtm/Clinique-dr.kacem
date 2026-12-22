import React, { useState, useMemo } from 'react';
import { Plus, Search, Edit3, Trash2, X } from 'lucide-react';
import { useClinic } from '../../store/ClinicContext';
import {
  ALL_TREATMENT_CATEGORIES,
  ALL_FDI_TEETH,
  DEFAULT_TREATMENT_PRICES,
  formatDZD,
  TREATMENT_STATUS_COLOR,
} from '../../constants/media';
import { TREATMENT_LABELS, TREATMENT_STATUS_LABELS } from '../../i18n/translations';
import type { Treatment, TreatmentCategory, TreatmentStatus } from '../../types/clinic';

export const TreatmentsModule: React.FC = () => {
  const { store, lang, addTreatment, updateTreatment, deleteTreatment, pushToast } = useClinic();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | TreatmentCategory>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | TreatmentStatus>('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Treatment | null>(null);
  const [patientId, setPatientId] = useState(store.patients[0]?.id ?? '');
  const [toothFdi, setToothFdi] = useState<string>('');
  const [category, setCategory] = useState<TreatmentCategory>('filling');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [cost, setCost] = useState(DEFAULT_TREATMENT_PRICES.filling);
  const [status, setStatus] = useState<TreatmentStatus>('planned');
  const [notes, setNotes] = useState('');

  const getPatientName = (id: string) => {
    const p = store.patients.find((x) => x.id === id);
    return p ? `${p.firstName} ${p.lastName}` : '—';
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return store.treatments
      .filter((t) => {
        if (categoryFilter !== 'all' && t.category !== categoryFilter) return false;
        if (statusFilter !== 'all' && t.status !== statusFilter) return false;
        if (!q) return true;
        return (
          t.description.toLowerCase().includes(q) ||
          getPatientName(t.patientId).toLowerCase().includes(q) ||
          String(t.toothFdi ?? '').includes(q)
        );
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [store.treatments, search, categoryFilter, statusFilter, store.patients]);

  const totalCost = useMemo(() => filtered.reduce((s, t) => s + t.cost, 0), [filtered]);

  const openNew = () => {
    setEditing(null);
    setPatientId(store.patients[0]?.id ?? '');
    setToothFdi('');
    setCategory('filling');
    setDescription('');
    setDate(new Date().toISOString().split('T')[0]);
    setCost(DEFAULT_TREATMENT_PRICES.filling);
    setStatus('planned');
    setNotes('');
    setModalOpen(true);
  };

  const openEdit = (t: Treatment) => {
    setEditing(t);
    setPatientId(t.patientId);
    setToothFdi(t.toothFdi ? String(t.toothFdi) : '');
    setCategory(t.category);
    setDescription(t.description);
    setDate(t.date);
    setCost(t.cost);
    setStatus(t.status);
    setNotes(t.notes);
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      patientId,
      toothFdi: toothFdi ? Number(toothFdi) : null,
      category,
      description: description.trim() || TREATMENT_LABELS[lang][category],
      date,
      cost: Number(cost) || 0,
      status,
      notes: notes.trim(),
    };
    if (editing) {
      updateTreatment(editing.id, payload);
      pushToast(lang === 'ar' ? 'تم تحديث العلاج' : 'Traitement mis à jour');
    } else {
      addTreatment(payload);
      pushToast(lang === 'ar' ? 'تم تسجيل العلاج' : 'Traitement ajouté');
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#071E26]">
            {lang === 'ar' ? 'إدارة العلاجات' : lang === 'en' ? 'Treatments' : 'Traitements'}
          </h1>
          <p className="text-xs text-[#526C76] mt-0.5 tabular-nums">
            {filtered.length} {lang === 'ar' ? 'إجراء' : 'actes'} · {formatDZD(totalCost, lang)}
          </p>
        </div>

        <button
          onClick={openNew}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0A3D49] hover:bg-[#0E5261] text-white text-xs font-semibold self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>{lang === 'ar' ? 'إضافة علاج' : 'Nouveau traitement'}</span>
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#526C76] absolute top-1/2 -translate-y-1/2 start-3.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={lang === 'ar' ? 'بحث بالمريض أو رقم السن أو الوصف...' : 'Rechercher patient, dent FDI, acte...'}
            className="w-full ps-10 pe-4 py-2 text-sm rounded-lg border border-[#0A3D49]/15 bg-white"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value as typeof categoryFilter)}
          className="px-3 py-2 text-xs rounded-lg border border-[#0A3D49]/15 bg-white"
        >
          <option value="all">{lang === 'ar' ? 'كل الفئات' : 'Toutes catégories'}</option>
          {ALL_TREATMENT_CATEGORIES.map((c) => (
            <option key={c} value={c}>{TREATMENT_LABELS[lang][c]}</option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
          className="px-3 py-2 text-xs rounded-lg border border-[#0A3D49]/15 bg-white"
        >
          <option value="all">{lang === 'ar' ? 'كل الحالات' : 'Tous statuts'}</option>
          {(['planned', 'in_progress', 'completed'] as const).map((s) => (
            <option key={s} value={s}>{TREATMENT_STATUS_LABELS[lang][s]}</option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="bg-white border border-[#0A3D49]/12 rounded-2xl overflow-x-auto">
        <table className="w-full text-sm min-w-[720px]">
          <thead className="bg-[#F0F8FA] text-[#0A3D49] text-xs font-semibold">
            <tr>
              <th className="text-start px-4 py-3">{lang === 'ar' ? 'التاريخ' : 'Date'}</th>
              <th className="text-start px-4 py-3">{lang === 'ar' ? 'المريض' : 'Patient'}</th>
              <th className="text-start px-4 py-3">{lang === 'ar' ? 'السن' : 'FDI'}</th>
              <th className="text-start px-4 py-3">{lang === 'ar' ? 'العلاج' : 'Acte'}</th>
              <th className="text-start px-4 py-3">{lang === 'ar' ? 'الحالة' : 'Statut'}</th>
              <th className="text-end px-4 py-3">{lang === 'ar' ? 'التكلفة' : 'Tarif'}</th>
              <th className="text-end px-4 py-3">{lang === 'ar' ? 'إجراء' : 'Actions'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#0A3D49]/8">
            {filtered.map((t) => (
              <tr key={t.id} className="hover:bg-[#F8FAFB]">
                <td className="px-4 py-3 font-mono text-xs tabular-nums">{t.date}</td>
                <td className="px-4 py-3 font-medium text-[#071E26]">{getPatientName(t.patientId)}</td>
                <td className="px-4 py-3 font-mono text-xs font-bold text-[#0891A5]">{t.toothFdi ?? '—'}</td>
                <td className="px-4 py-3">
                  <div className="text-[#071E26] font-medium">{t.description}</div>
                  <div className="text-xs text-[#526C76]">{TREATMENT_LABELS[lang][t.category]}</div>
                </td>
                <td className={`px-4 py-3 text-xs font-semibold ${TREATMENT_STATUS_COLOR[t.status]}`}>
                  {TREATMENT_STATUS_LABELS[lang][t.status]}
                </td>
                <td className="px-4 py-3 text-end font-mono text-xs font-semibold tabular-nums">
                  {formatDZD(t.cost, lang)}
                </td>
                <td className="px-4 py-3 text-end">
                  <div className="inline-flex items-center gap-1">
                    <button onClick={() => openEdit(t)} className="p-1.5 rounded hover:bg-[#E6F4F7] text-[#0A3D49]">
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => {
                        deleteTreatment(t.id);
                        pushToast(lang === 'ar' ? 'تم حذف العلاج' : 'Traitement supprimé', 'warning');
                      }}
                      className="p-1.5 rounded hover:bg-red-50 text-red-700"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-[#071E26]/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl">
            <div className="flex items-center justify-between pb-4 border-b border-[#0A3D49]/10">
              <h2 className="font-display text-2xl font-semibold text-[#071E26]">
                {editing ? (lang === 'ar' ? 'تعديل العلاج' : 'Modifier l’acte') : (lang === 'ar' ? 'إضافة علاج جديد' : 'Nouvel acte')}
              </h2>
              <button onClick={() => setModalOpen(false)} className="p-1.5 text-[#526C76]">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#0A3D49] mb-1">Patient</label>
                <select value={patientId} onChange={(e) => setPatientId(e.target.value)} className="w-full px-3 py-2 text-sm rounded-lg border border-[#0A3D49]/20 bg-white">
                  {store.patients.map((p) => (
                    <option key={p.id} value={p.id}>{p.firstName} {p.lastName}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#0A3D49] mb-1">{lang === 'ar' ? 'الفئة' : 'Catégorie'}</label>
                  <select
                    value={category}
                    onChange={(e) => {
                      const c = e.target.value as TreatmentCategory;
                      setCategory(c);
                      if (!editing) setCost(DEFAULT_TREATMENT_PRICES[c]);
                    }}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-[#0A3D49]/20 bg-white"
                  >
                    {ALL_TREATMENT_CATEGORIES.map((c) => (
                      <option key={c} value={c}>{TREATMENT_LABELS[lang][c]}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#0A3D49] mb-1">{lang === 'ar' ? 'السن (اختياري)' : 'Dent FDI'}</label>
                  <select value={toothFdi} onChange={(e) => setToothFdi(e.target.value)} className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-[#0A3D49]/20 bg-white">
                    <option value="">—</option>
                    {ALL_FDI_TEETH.sort((a, b) => a - b).map((fdi) => (
                      <option key={fdi} value={fdi}>#{fdi}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#0A3D49] mb-1">{lang === 'ar' ? 'الوصف' : 'Description'}</label>
                <input required value={description} onChange={(e) => setDescription(e.target.value)} className="w-full px-3 py-2 text-sm rounded-lg border border-[#0A3D49]/20" />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#0A3D49] mb-1">Date</label>
                  <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full px-2.5 py-2 text-sm font-mono rounded-lg border border-[#0A3D49]/20" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#0A3D49] mb-1">{lang === 'ar' ? 'التكلفة (د.ج)' : 'Tarif (DZD)'}</label>
                  <input type="number" min={0} value={cost} onChange={(e) => setCost(Number(e.target.value))} className="w-full px-2.5 py-2 text-sm font-mono rounded-lg border border-[#0A3D49]/20" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#0A3D49] mb-1">{lang === 'ar' ? 'الحالة' : 'Statut'}</label>
                  <select value={status} onChange={(e) => setStatus(e.target.value as TreatmentStatus)} className="w-full px-2.5 py-2 text-sm rounded-lg border border-[#0A3D49]/20 bg-white">
                    {(['planned', 'in_progress', 'completed'] as const).map((s) => (
                      <option key={s} value={s}>{TREATMENT_STATUS_LABELS[lang][s]}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#0A3D49] mb-1">{lang === 'ar' ? 'ملاحظات' : 'Notes'}</label>
                <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full px-3 py-2 text-sm rounded-lg border border-[#0A3D49]/20" />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-[#0A3D49]/10">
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
    </div>
  );
};
