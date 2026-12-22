import React, { useState } from 'react';
import { RotateCcw, ShieldAlert, Save } from 'lucide-react';
import { useClinic } from '../../store/ClinicContext';

export const SettingsModule: React.FC = () => {
  const { store, lang, setLang, updateSettings, resetDemoData, pushToast } = useClinic();
  const [form, setForm] = useState(store.settings);
  const [confirmReset, setConfirmReset] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings(form);
    pushToast(lang === 'ar' ? 'تم حفظ إعدادات العيادة' : 'Paramètres enregistrés');
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="font-display text-3xl font-semibold text-[#071E26]">
          {lang === 'ar' ? 'إعدادات العيادة' : lang === 'en' ? 'Clinic settings' : 'Paramètres'}
        </h1>
        <p className="text-xs text-[#526C76] mt-0.5">
          {lang === 'ar' ? 'تحديث بيانات الترويسة والفواتير والموقع العام.' : 'Informations affichées sur le site public et les factures imprimables.'}
        </p>
      </div>

      <form onSubmit={handleSave} className="bg-white border border-[#0A3D49]/12 rounded-2xl p-6 space-y-4">
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#0A3D49] mb-1">
              {lang === 'ar' ? 'اسم العيادة' : 'Nom de la clinique'}
            </label>
            <input
              value={form.clinicName}
              onChange={(e) => setForm({ ...form, clinicName: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-[#0A3D49]/20"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#0A3D49] mb-1">
              {lang === 'ar' ? 'اسم الطبيب' : 'Praticien'}
            </label>
            <input
              value={form.doctorName}
              onChange={(e) => setForm({ ...form, doctorName: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-[#0A3D49]/20"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#0A3D49] mb-1">
              {lang === 'ar' ? 'الهاتف' : 'Téléphone'}
            </label>
            <input
              dir="ltr"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-[#0A3D49]/20"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#0A3D49] mb-1">WhatsApp</label>
            <input
              dir="ltr"
              value={form.whatsapp}
              onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
              className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-[#0A3D49]/20"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-[#0A3D49] mb-1">
              {lang === 'ar' ? 'العنوان' : 'Adresse'}
            </label>
            <input
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-[#0A3D49]/20"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-[#0A3D49] mb-1">
              {lang === 'ar' ? 'أوقات العمل' : 'Horaires d’ouverture'}
            </label>
            <input
              value={form.hours}
              onChange={(e) => setForm({ ...form, hours: e.target.value })}
              className="w-full px-3 py-2 text-sm rounded-lg border border-[#0A3D49]/20"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-[#0A3D49] mb-1">
              {lang === 'ar' ? 'لغة الواجهة الافتراضية' : 'Langue de l’interface'}
            </label>
            <div className="inline-flex items-center p-1 rounded-lg bg-[#E6F4F7]">
              {(['fr', 'ar', 'en'] as const).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLang(code)}
                  className={`px-4 py-1.5 rounded-md text-xs font-semibold ${
                    lang === code ? 'bg-white text-[#0A3D49] shadow-sm' : 'text-[#526C76]'
                  }`}
                >
                  {code === 'ar' ? 'العربية (RTL)' : code === 'fr' ? 'Français (LTR)' : 'English (LTR)'}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="pt-3 border-t border-[#0A3D49]/10 flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0A3D49] hover:bg-[#0E5261] text-white text-xs font-semibold"
          >
            <Save className="w-4 h-4" />
            <span>{lang === 'ar' ? 'حفظ التغييرات' : 'Enregistrer'}</span>
          </button>
        </div>
      </form>

      {/* Demo Data Separation & Reset */}
      <div className="bg-[#F0F8FA] border border-[#00A8B5]/30 rounded-2xl p-6 space-y-4">
        <div className="flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-[#0891A5] shrink-0 mt-0.5" />
          <div>
            <h2 className="text-sm font-semibold text-[#071E26]">
              {lang === 'ar' ? 'إدارة بيئة العرض التجريبية' : 'Environnement de démonstration local'}
            </h2>
            <p className="text-xs text-[#3B5560] mt-1 leading-relaxed">
              {lang === 'ar'
                ? 'جميع التغييرات تُحفظ محلياً في متصفحك (Local Storage) فقط للعرض والتجربة، وهي منفصلة تماماً عن أي بنية طبية إنتاجية.'
                : 'Toutes vos modifications sont sauvegardées localement dans votre navigateur (Local Storage) à des fins de démonstration uniquement. Ce stockage temporaire est distinct d’une infrastructure médicale de production sécurisée.'}
            </p>
          </div>
        </div>

        <div className="pt-2">
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white border border-red-200 text-red-700 hover:bg-red-50 text-xs font-semibold"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{lang === 'ar' ? 'إعادة ضبط جميع بيانات العرض' : 'Réinitialiser les données de démo'}</span>
          </button>
        </div>
      </div>

      {confirmReset && (
        <div className="fixed inset-0 z-50 bg-[#071E26]/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 space-y-4">
            <h3 className="text-lg font-semibold text-[#071E26]">
              {lang === 'ar' ? 'تأكيد إعادة الضبط' : 'Réinitialiser la démo ?'}
            </h3>
            <p className="text-sm text-[#526C76]">
              {lang === 'ar'
                ? 'سيتم استرجاع 18 مريضاً وجميع المواعيد والفواتير الأصلية.'
                : 'Les 18 patients fictifs, rendez-vous, graphiques dentaires et factures seront restaurés à leur état initial.'}
            </p>
            <div className="flex justify-end gap-2">
              <button onClick={() => setConfirmReset(false)} className="px-4 py-2 text-xs font-medium rounded-lg border border-[#0A3D49]/20 text-[#0A3D49]">
                {lang === 'ar' ? 'إلغاء' : 'Annuler'}
              </button>
              <button
                onClick={() => {
                  resetDemoData();
                  setConfirmReset(false);
                }}
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-red-600 text-white hover:bg-red-700"
              >
                {lang === 'ar' ? 'إعادة الضبط' : 'Réinitialiser'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
