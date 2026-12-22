import type { ToothCondition, ToothSurface, TreatmentCategory, AppointmentStatus, InvoiceStatus, TreatmentStatus } from '../types/clinic';

export const MEDIA_ASSETS = {
  logo: '/assets/aistudio/1797948200225_53e6e0ee.jpg',
  heroClinic: '/src/assets/images/velvet_hero_clinic_1797948249150.jpg',
  doctorPortrait: '/src/assets/images/dr_kacem_portrait_1797948251296.jpg',
  intraoralMouth: '/src/assets/images/clinical_intraoral_mouth_1797948250000.jpg',
  smileBefore: '/src/assets/images/gallery_smile_before_1797948250881.jpg',
  smileAfter: '/src/assets/images/gallery_smile_after_1797948249796.jpg',
  suiteTech: '/src/assets/images/velvet_suite_tech_1797948253062.jpg',
} as const;

export const CONDITION_META: Record<
  ToothCondition,
  { color: string; stroke: string; fillAlpha: number; badgeClass: string; textClass: string; shortCode: string }
> = {
  healthy: {
    color: '#10B981',
    stroke: '#059669',
    fillAlpha: 0.14,
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    textClass: 'text-emerald-700',
    shortCode: 'S',
  },
  caries: {
    color: '#DC2626',
    stroke: '#991B1B',
    fillAlpha: 0.42,
    badgeClass: 'bg-red-50 text-red-800 border-red-200',
    textClass: 'text-red-700',
    shortCode: 'C',
  },
  filling: {
    color: '#0284C7',
    stroke: '#075985',
    fillAlpha: 0.36,
    badgeClass: 'bg-sky-50 text-sky-800 border-sky-200',
    textClass: 'text-sky-700',
    shortCode: 'O',
  },
  crown: {
    color: '#C6A972',
    stroke: '#8F733E',
    fillAlpha: 0.44,
    badgeClass: 'bg-amber-50 text-amber-900 border-amber-200',
    textClass: 'text-amber-800',
    shortCode: 'Co',
  },
  root_canal: {
    color: '#7C3AED',
    stroke: '#5B21B6',
    fillAlpha: 0.38,
    badgeClass: 'bg-violet-50 text-violet-800 border-violet-200',
    textClass: 'text-violet-700',
    shortCode: 'En',
  },
  missing: {
    color: '#334155',
    stroke: '#0F172A',
    fillAlpha: 0.68,
    badgeClass: 'bg-slate-100 text-slate-800 border-slate-300',
    textClass: 'text-slate-700',
    shortCode: 'A',
  },
  extraction: {
    color: '#9F1239',
    stroke: '#881337',
    fillAlpha: 0.48,
    badgeClass: 'bg-rose-50 text-rose-900 border-rose-200',
    textClass: 'text-rose-800',
    shortCode: 'Ex',
  },
  implant: {
    color: '#00A8B5',
    stroke: '#0A3D49',
    fillAlpha: 0.42,
    badgeClass: 'bg-cyan-50 text-cyan-900 border-cyan-200',
    textClass: 'text-cyan-800',
    shortCode: 'Im',
  },
  temporary: {
    color: '#EA580C',
    stroke: '#9A3412',
    fillAlpha: 0.38,
    badgeClass: 'bg-orange-50 text-orange-800 border-orange-200',
    textClass: 'text-orange-700',
    shortCode: 'Pr',
  },
  under_treatment: {
    color: '#D97706',
    stroke: '#92400E',
    fillAlpha: 0.40,
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-300',
    textClass: 'text-amber-700',
    shortCode: 'ET',
  },
};

export const ALL_CONDITIONS: ToothCondition[] = [
  'healthy',
  'caries',
  'filling',
  'crown',
  'root_canal',
  'missing',
  'extraction',
  'implant',
  'temporary',
  'under_treatment',
];

export const ALL_SURFACES: ToothSurface[] = [
  'mesial',
  'distal',
  'buccal',
  'lingual',
  'occlusal',
];

export const ALL_TREATMENT_CATEGORIES: TreatmentCategory[] = [
  'consultation',
  'cleaning',
  'filling',
  'root_canal',
  'extraction',
  'crown',
  'implant',
  'orthodontics',
  'whitening',
  'cosmetic',
];

export const DEFAULT_TREATMENT_PRICES: Record<TreatmentCategory, number> = {
  consultation: 2500,
  cleaning: 5000,
  filling: 6500,
  root_canal: 14000,
  extraction: 4500,
  crown: 32000,
  implant: 95000,
  orthodontics: 140000,
  whitening: 28000,
  cosmetic: 45000,
};

export const APPOINTMENT_STATUS_COLOR: Record<AppointmentStatus, string> = {
  scheduled: 'text-sky-800 bg-sky-50 border-sky-200',
  confirmed: 'text-cyan-900 bg-cyan-50 border-cyan-200',
  waiting: 'text-amber-900 bg-amber-50 border-amber-200',
  completed: 'text-emerald-800 bg-emerald-50 border-emerald-200',
  cancelled: 'text-slate-600 bg-slate-100 border-slate-200',
};

export const INVOICE_STATUS_COLOR: Record<InvoiceStatus, string> = {
  paid: 'text-emerald-800',
  partially_paid: 'text-amber-800',
  unpaid: 'text-red-700',
};

export const TREATMENT_STATUS_COLOR: Record<TreatmentStatus, string> = {
  planned: 'text-slate-700',
  in_progress: 'text-amber-800',
  completed: 'text-emerald-800',
};

export const FDI_UPPER_RIGHT = [18, 17, 16, 15, 14, 13, 12, 11];
export const FDI_UPPER_LEFT = [21, 22, 23, 24, 25, 26, 27, 28];
export const FDI_LOWER_RIGHT = [48, 47, 46, 45, 44, 43, 42, 41];
export const FDI_LOWER_LEFT = [31, 32, 33, 34, 35, 36, 37, 38];

export const ALL_FDI_TEETH = [
  ...FDI_UPPER_RIGHT,
  ...FDI_UPPER_LEFT,
  ...FDI_LOWER_LEFT,
  ...FDI_LOWER_RIGHT,
];

export function formatDZD(amount: number, lang: 'fr' | 'ar' | 'en' = 'fr'): string {
  const formatted = new Intl.NumberFormat(lang === 'ar' ? 'ar-DZ' : lang === 'en' ? 'en-US' : 'fr-DZ', {
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
  return lang === 'ar' ? `${formatted} د.ج` : `${formatted} DZD`;
}
