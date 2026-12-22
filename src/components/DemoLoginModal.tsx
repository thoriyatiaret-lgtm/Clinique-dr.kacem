import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, KeyRound, Lock, User, ShieldAlert, ArrowRight, Sparkles } from 'lucide-react';
import { useClinic } from '../store/ClinicContext';
import { VelvetLogo } from './VelvetLogo';
import { MEDIA_ASSETS } from '../constants/media';
import { VelvetThreeScene } from './fx/VelvetThreeScene';
import { MagneticButton, SpotlightCard } from './fx/LuxuryUI';

interface DemoLoginModalProps {
  onSuccess: () => void;
  onBack: () => void;
}

export const DemoLoginModal: React.FC<DemoLoginModalProps> = ({ onSuccess, onBack }) => {
  const { loginDemo, lang, setLang, pushToast } = useClinic();
  const [username, setUsername] = useState('demo');
  const [password, setPassword] = useState('VelvetDemo2026');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const isAr = lang === 'ar';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    window.setTimeout(() => {
      const ok = loginDemo(username, password);
      setLoading(false);
      if (ok) {
        pushToast(
          lang === 'ar'
            ? 'مرحباً د. قاسم بوبكر — الوضع التجريبي مفعل'
            : lang === 'en'
              ? 'Welcome Dr. Kacem Boubakeur — Demo mode active'
              : 'Bienvenue Dr. Kacem Boubakeur — Mode démo actif'
        );
        onSuccess();
      } else {
        setError(
          lang === 'ar'
            ? 'بيانات الدخول غير صحيحة. استخدم demo و VelvetDemo2026'
            : lang === 'en'
              ? 'Invalid demo credentials. Use demo / VelvetDemo2026'
              : 'Identifiants incorrects. Utilisez demo / VelvetDemo2026'
        );
      }
    }, 320);
  };

  return (
    <div className="min-h-screen w-full grid lg:grid-cols-12 bg-[#F8FAFB]">
      {/* Left Architectural Visual Panel */}
      <div className="relative hidden lg:flex lg:col-span-6 xl:col-span-7 flex-col justify-between p-12 overflow-hidden bg-[#041318] text-white">
        <img
          src={MEDIA_ASSETS.heroClinic}
          alt="Velvet Dental Clinic interior"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-40"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#041318] via-[#0A3D49]/62 to-[#041318]/72" />
        <VelvetThreeScene intensity="subtle" />

        <div className="relative z-10 flex items-center justify-between">
          <button
            onClick={onBack}
            className="inline-flex items-center gap-2 text-sm text-white/85 hover:text-white transition-colors whitespace-nowrap"
          >
            {isAr ? <ArrowRight className="w-4 h-4" /> : <ArrowLeft className="w-4 h-4" />}
            <span>
              {lang === 'ar' ? 'العودة إلى الموقع العام' : lang === 'en' ? 'Back to public site' : 'Retour au site public'}
            </span>
          </button>
          <span className="text-xs font-mono tracking-widest uppercase text-[#C6A972]">
            DEMO · TIARET
          </span>
        </div>

        <div className="relative z-10 max-w-xl">
          <VelvetLogo size="lg" interactive className="mb-8" />
          <p className="text-xs uppercase tracking-[0.2em] text-[#C6A972] mb-3">
            {lang === 'ar' ? 'منصة إدارة العيادة' : lang === 'en' ? 'Clinical Management Suite' : 'Suite de gestion clinique'}
          </p>
          <h1 className="font-display text-4xl xl:text-5xl font-semibold leading-tight text-balance mb-5">
            {lang === 'ar'
              ? 'مساحة عمل رقمية مصممة خصيصاً لعيادة د. قاسم بوبكر'
              : lang === 'en'
                ? 'A digital workspace crafted exclusively for Dr. Kacem Boubakeur'
                : 'Un espace clinique conçu sur mesure pour le Dr. Kacem Boubakeur'}
          </h1>
          <p className="text-sm xl:text-base text-white/80 leading-relaxed max-w-lg">
            {lang === 'ar'
              ? 'استكشف مخطط الأسنان التفاعلي بصورة فم حقيقية، ملفات المرضى، المواعيد، الفوترة بالدينار الجزائري والتقارير الحية.'
              : lang === 'en'
                ? 'Explore the realistic intraoral dental chart, patient records, calendar, DZD billing, and live analytics.'
                : 'Explorez l’odontogramme photographique réaliste, les dossiers patients, l’agenda, la facturation en DZD et les rapports en temps réel.'}
          </p>
        </div>

        <div className="relative z-10 flex items-center gap-6 text-xs text-white/70 border-t border-white/15 pt-6">
          <span>Velvet Dental Clinic</span>
          <span aria-hidden="true">·</span>
          <span>18 {lang === 'ar' ? 'ملف مريض افتراضي' : lang === 'en' ? 'fictional patients' : 'patients fictifs'}</span>
          <span aria-hidden="true">·</span>
          <span>{lang === 'ar' ? 'تخزين محلي تجريبي' : lang === 'en' ? 'Local demo storage' : 'Stockage local démo'}</span>
        </div>
      </div>

      {/* Right Login Form Panel */}
      <div className="lg:col-span-6 xl:col-span-5 flex flex-col justify-between p-6 sm:p-10 lg:p-14">
        <div className="flex items-center justify-between">
          <button
            onClick={onBack}
            className="lg:hidden inline-flex items-center gap-2 text-sm text-[#0A3D49] hover:text-[#00A8B5] transition-colors"
          >
            {isAr ? <ArrowRight className="w-4 h-4" /> : <ArrowLeft className="w-4 h-4" />}
            <span>{lang === 'ar' ? 'الموقع' : lang === 'en' ? 'Website' : 'Site'}</span>
          </button>

          <div className="ms-auto flex items-center gap-1 p-1 rounded-lg bg-[#E6F4F7]">
            {(['fr', 'ar', 'en'] as const).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => setLang(code)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  lang === code ? 'bg-white text-[#0A3D49] shadow-sm' : 'text-[#526C76] hover:text-[#0A3D49]'
                }`}
              >
                {code === 'ar' ? 'العربية' : code.toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="w-full max-w-md mx-auto my-10"
        >
          <div className="flex items-center gap-3.5 mb-8">
            <VelvetLogo size="sm" interactive />
            <div>
              <p className="font-display text-2xl font-semibold text-[#071E26] leading-none">
                Velvet Dental Clinic
              </p>
              <p className="text-xs text-[#526C76] mt-1">
                Dr. Kacem Boubakeur · {lang === 'ar' ? 'نسخة تجريبية' : 'DEMO'}
              </p>
            </div>
          </div>

          <h2 className="text-2xl font-semibold text-[#071E26] tracking-tight">
            {lang === 'ar' ? 'تسجيل الدخول إلى العرض التجريبي' : lang === 'en' ? 'Sign in to the Doctor Demo' : 'Accès démonstration docteur'}
          </h2>
          <p className="text-sm text-[#526C76] mt-2 leading-relaxed">
            {lang === 'ar'
              ? 'استخدم بيانات العرض التوضيحي أدناه لاستكشاف كامل مميزات النظام.'
              : lang === 'en'
                ? 'Use the non-production demo credentials below to explore every clinical feature.'
                : 'Utilisez les identifiants de démonstration ci-dessous pour tester librement chaque module.'}
          </p>

          {/* Credentials Notice Box */}
          <SpotlightCard className="mt-6 p-4 rounded-xl bg-[#F0F8FA] border border-[#00A8B5]/25">
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0A3D49]">
                <KeyRound className="w-3.5 h-3.5 text-[#00A8B5]" />
                {lang === 'ar' ? 'بيانات الدخول التجريبية' : lang === 'en' ? 'Demo Credentials' : 'Identifiants de démonstration'}
              </span>
              <button
                type="button"
                onClick={() => {
                  setUsername('demo');
                  setPassword('VelvetDemo2026');
                  setError('');
                }}
                className="text-xs font-medium text-[#0891A5] hover:underline whitespace-nowrap"
              >
                {lang === 'ar' ? 'تعبئة تلقائية' : lang === 'en' ? 'Autofill' : 'Remplir'}
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs font-mono">
              <div className="bg-white border border-[#0A3D49]/10 rounded-lg px-3 py-2">
                <div className="text-[10px] text-[#526C76] uppercase mb-0.5 font-sans">
                  {lang === 'ar' ? 'اسم المستخدم' : lang === 'en' ? 'Username' : 'Utilisateur'}
                </div>
                <div className="text-[#071E26] font-semibold">demo</div>
              </div>
              <div className="bg-white border border-[#0A3D49]/10 rounded-lg px-3 py-2">
                <div className="text-[10px] text-[#526C76] uppercase mb-0.5 font-sans">
                  {lang === 'ar' ? 'كلمة المرور' : lang === 'en' ? 'Password' : 'Mot de passe'}
                </div>
                <div className="text-[#071E26] font-semibold">VelvetDemo2026</div>
              </div>
            </div>
          </SpotlightCard>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#0A3D49] mb-1.5">
                {lang === 'ar' ? 'اسم المستخدم' : lang === 'en' ? 'Username' : 'Nom d’utilisateur'}
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-[#526C76] absolute top-1/2 -translate-y-1/2 start-3.5" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  className="w-full ps-10 pe-4 py-2.5 text-sm rounded-lg border border-[#0A3D49]/20 bg-white text-[#071E26] focus:outline-none focus:ring-2 focus:ring-[#00A8B5]/40 focus:border-[#00A8B5]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#0A3D49] mb-1.5">
                {lang === 'ar' ? 'كلمة المرور' : lang === 'en' ? 'Password' : 'Mot de passe'}
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#526C76] absolute top-1/2 -translate-y-1/2 start-3.5" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="w-full ps-10 pe-4 py-2.5 text-sm rounded-lg border border-[#0A3D49]/20 bg-white text-[#071E26] focus:outline-none focus:ring-2 focus:ring-[#00A8B5]/40 focus:border-[#00A8B5]"
                />
              </div>
            </div>

            {error && (
              <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                {error}
              </p>
            )}

            <MagneticButton
              type="submit"
              disabled={loading}
              className="w-full py-3.5 px-5 rounded-lg bg-[#0A3D49] hover:bg-[#0E5261] text-white text-sm font-semibold transition-colors shadow-[0_12px_30px_-10px_rgba(10,61,73,0.55)] flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <Sparkles className="w-4 h-4 text-[#C6A972]" />
              <span>
                {loading
                  ? lang === 'ar'
                    ? 'جاري الدخول...'
                    : lang === 'en'
                      ? 'Opening dashboard...'
                      : 'Ouverture du tableau de bord...'
                  : lang === 'ar'
                    ? 'الدخول إلى لوحة التحكم'
                    : lang === 'en'
                      ? 'Enter Doctor Dashboard'
                      : 'Ouvrir le tableau de bord'}
              </span>
            </MagneticButton>
          </form>

          <div className="mt-6 flex items-start gap-2.5 text-xs text-[#526C76] leading-relaxed">
            <ShieldAlert className="w-4 h-4 text-[#C6A972] shrink-0 mt-0.5" />
            <span>
              {lang === 'ar'
                ? 'تنبيه: هذا النظام بيئة عرض تجريبية باستخدام بيانات وهمية مخزنة محلياً في المتصفح فقط. لا تستخدم بيانات مرضى حقيقيين.'
                : lang === 'en'
                  ? 'Notice: Non-production demonstration using fictional data persisted only in your browser local storage. Do not enter real patient records.'
                  : 'Avis : Environnement de démonstration non productif utilisant des données fictives stockées localement dans votre navigateur. Ne saisissez aucune donnée médicale réelle.'}
            </span>
          </div>
        </motion.div>

        <div className="text-center text-xs text-[#526C76]">
          Velvet Dental Clinic · Tiaret, Algeria
        </div>
      </div>
    </div>
  );
};
