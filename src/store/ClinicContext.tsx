import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import type {
  DemoStore,
  Language,
  Patient,
  Appointment,
  Treatment,
  Invoice,
  PaymentRecord,
  ClinicSettings,
  ToothCondition,
  ToothSurface,
  TreatmentCategory,
  AppointmentStatus,
  InvoiceStatus,
  PrescriptionRecord,
  RadiographRecord,
} from '../types/clinic';
import { INITIAL_DEMO_STORE, createBlankTeethMap } from '../data/seedData';
import { DEFAULT_TREATMENT_PRICES } from '../constants/media';

const STORAGE_KEY = 'velvet_dental_clinic_demo_v1';
const AUTH_KEY = 'velvet_dental_clinic_demo_auth';

export interface ToastItem {
  id: string;
  message: string;
  tone?: 'success' | 'info' | 'warning';
}

export function getInvoiceTotal(inv: Invoice): number {
  return inv.items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
}

export function getInvoicePaid(inv: Invoice): number {
  return inv.payments.reduce((sum, p) => sum + p.amount, 0);
}

export function getInvoiceStatus(inv: Invoice): InvoiceStatus {
  const total = getInvoiceTotal(inv);
  const paid = getInvoicePaid(inv);
  if (total <= 0 || paid >= total) return 'paid';
  if (paid > 0) return 'partially_paid';
  return 'unpaid';
}

interface ClinicContextValue {
  store: DemoStore;
  lang: Language;
  setLang: (lang: Language) => void;
  isAuthenticated: boolean;
  loginDemo: (username: string, password: string) => boolean;
  logoutDemo: () => void;
  resetDemoData: () => void;
  toasts: ToastItem[];
  pushToast: (message: string, tone?: ToastItem['tone']) => void;
  dismissToast: (id: string) => void;
  // Patient CRUD
  addPatient: (data: Omit<Patient, 'id' | 'code' | 'createdAt' | 'teeth'>) => Patient;
  updatePatient: (id: string, patch: Partial<Omit<Patient, 'id'>>) => void;
  deletePatient: (id: string) => void;
  // Tooth record update
  updateTooth: (
    patientId: string,
    fdi: number,
    payload: {
      condition: ToothCondition;
      surfaces: ToothSurface[];
      diagnosis: string;
      notes: string;
      registerTreatment?: { category: TreatmentCategory; description: string; cost?: number };
    }
  ) => void;
  // Prescriptions & Radiographs
  addPrescription: (patientId: string, data: Omit<PrescriptionRecord, 'id'>) => void;
  deletePrescription: (patientId: string, prescriptionId: string) => void;
  addRadiograph: (patientId: string, data: Omit<RadiographRecord, 'id'>) => void;
  deleteRadiograph: (patientId: string, radiographId: string) => void;
  // Appointments CRUD & availability
  isSlotAvailable: (
    date: string,
    time: string,
    duration?: number,
    excludeAppointmentId?: string
  ) => boolean;
  addAppointment: (data: Omit<Appointment, 'id' | 'createdAt'>) => Appointment;
  updateAppointment: (id: string, patch: Partial<Appointment>) => void;
  deleteAppointment: (id: string) => void;
  // Public booking helper
  submitPublicBooking: (payload: {
    fullName: string;
    phone: string;
    type: TreatmentCategory;
    date: string;
    time: string;
    notes: string;
  }) => Appointment;
  // Treatments CRUD
  addTreatment: (data: Omit<Treatment, 'id'>) => Treatment;
  updateTreatment: (id: string, patch: Partial<Treatment>) => void;
  deleteTreatment: (id: string) => void;
  // Invoices & Payments
  addInvoice: (data: Omit<Invoice, 'id' | 'number' | 'payments'>) => Invoice;
  deleteInvoice: (id: string) => void;
  addPayment: (invoiceId: string, payment: Omit<PaymentRecord, 'id'>) => void;
  // Settings
  updateSettings: (patch: Partial<ClinicSettings>) => void;
  // Computed patient balance helper
  getPatientBalance: (patientId: string) => number;
}

const ClinicContext = createContext<ClinicContextValue | null>(null);

function loadInitialStore(): DemoStore {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DemoStore;
      if (parsed && Array.isArray(parsed.patients) && Array.isArray(parsed.invoices)) {
        return parsed;
      }
    }
  } catch {
    // ignore corrupted storage
  }
  return structuredClone(INITIAL_DEMO_STORE);
}

export const ClinicProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [store, setStore] = useState<DemoStore>(loadInitialStore);
  const [lang, setLangState] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem('velvet_dental_lang') as Language | null;
      return saved === 'ar' || saved === 'en' || saved === 'fr' ? saved : 'fr';
    } catch {
      return 'fr';
    }
  });
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    try {
      return localStorage.getItem(AUTH_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  // Persist demo store
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch {
      // ignore quota errors
    }
  }, [store]);

  // Sync HTML lang + dir attribute
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    try {
      localStorage.setItem('velvet_dental_lang', lang);
    } catch {
      // ignore
    }
  }, [lang]);

  const setLang = useCallback((next: Language) => {
    setLangState(next);
  }, []);

  const pushToast = useCallback((message: string, tone: ToastItem['tone'] = 'success') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const loginDemo = useCallback((username: string, password: string) => {
    const ok = username.trim().toLowerCase() === 'demo' && password.trim() === 'VelvetDemo2026';
    if (ok) {
      setIsAuthenticated(true);
      try {
        localStorage.setItem(AUTH_KEY, 'true');
      } catch {
        // ignore
      }
    }
    return ok;
  }, []);

  const logoutDemo = useCallback(() => {
    setIsAuthenticated(false);
    try {
      localStorage.removeItem(AUTH_KEY);
    } catch {
      // ignore
    }
  }, []);

  const resetDemoData = useCallback(() => {
    const fresh = structuredClone(INITIAL_DEMO_STORE);
    setStore(fresh);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    } catch {
      // ignore
    }
    pushToast(
      lang === 'ar'
        ? 'تمت إعادة ضبط بيانات العرض إلى الحالة الأصلية'
        : lang === 'en'
          ? 'Demo data reset to its original state'
          : 'Données de démonstration réinitialisées',
      'info'
    );
  }, [lang, pushToast]);

  const addPatient = useCallback(
    (data: Omit<Patient, 'id' | 'code' | 'createdAt' | 'teeth'>): Patient => {
      const nextNum = store.patients.length + 1;
      const newPatient: Patient = {
        ...data,
        id: `pat-${Date.now()}`,
        code: `VDC-2026-${String(nextNum).padStart(3, '0')}`,
        createdAt: new Date().toISOString().split('T')[0],
        teeth: createBlankTeethMap(),
      };
      setStore((prev) => ({
        ...prev,
        patients: [newPatient, ...prev.patients],
      }));
      return newPatient;
    },
    [store.patients.length]
  );

  const updatePatient = useCallback((id: string, patch: Partial<Omit<Patient, 'id'>>) => {
    setStore((prev) => ({
      ...prev,
      patients: prev.patients.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    }));
  }, []);

  const deletePatient = useCallback((id: string) => {
    setStore((prev) => ({
      ...prev,
      patients: prev.patients.filter((p) => p.id !== id),
      appointments: prev.appointments.filter((a) => a.patientId !== id),
      treatments: prev.treatments.filter((t) => t.patientId !== id),
      invoices: prev.invoices.filter((i) => i.patientId !== id),
    }));
  }, []);

  const updateTooth = useCallback(
    (
      patientId: string,
      fdi: number,
      payload: {
        condition: ToothCondition;
        surfaces: ToothSurface[];
        diagnosis: string;
        notes: string;
        registerTreatment?: { category: TreatmentCategory; description: string; cost?: number };
      }
    ) => {
      const today = new Date().toISOString().split('T')[0];
      setStore((prev) => {
        const nextPatients = prev.patients.map((p) => {
          if (p.id !== patientId) return p;
          const existing = p.teeth[fdi] ?? {
            fdi,
            condition: 'healthy' as ToothCondition,
            surfaces: [],
            diagnosis: '',
            notes: '',
            updatedAt: today,
            history: [],
          };
          const entry = {
            id: `hist-${Date.now()}`,
            date: today,
            condition: payload.condition,
            surfaces: [...payload.surfaces],
            diagnosis: payload.diagnosis.trim(),
            notes: payload.notes.trim(),
            doctor: prev.settings.doctorName,
          };
          return {
            ...p,
            teeth: {
              ...p.teeth,
              [fdi]: {
                ...existing,
                condition: payload.condition,
                surfaces: [...payload.surfaces],
                diagnosis: payload.diagnosis.trim(),
                notes: payload.notes.trim(),
                updatedAt: today,
                history: [entry, ...existing.history],
              },
            },
          };
        });

        let nextTreatments = prev.treatments;
        if (payload.registerTreatment && payload.registerTreatment.description.trim()) {
          const cat = payload.registerTreatment.category;
          const newTrt: Treatment = {
            id: `trt-${Date.now()}`,
            patientId,
            toothFdi: fdi,
            category: cat,
            description: payload.registerTreatment.description.trim(),
            date: today,
            cost: payload.registerTreatment.cost ?? DEFAULT_TREATMENT_PRICES[cat],
            status: 'planned',
            notes: payload.notes.trim(),
          };
          nextTreatments = [newTrt, ...prev.treatments];
        }

        return {
          ...prev,
          patients: nextPatients,
          treatments: nextTreatments,
        };
      });
    },
    []
  );

  const addPrescription = useCallback(
    (patientId: string, data: Omit<PrescriptionRecord, 'id'>) => {
      const rec: PrescriptionRecord = { ...data, id: `rx-${Date.now()}` };
      setStore((prev) => ({
        ...prev,
        patients: prev.patients.map((p) =>
          p.id === patientId
            ? { ...p, prescriptions: [rec, ...(p.prescriptions ?? [])] }
            : p
        ),
      }));
    },
    []
  );

  const deletePrescription = useCallback((patientId: string, prescriptionId: string) => {
    setStore((prev) => ({
      ...prev,
      patients: prev.patients.map((p) =>
        p.id === patientId
          ? { ...p, prescriptions: (p.prescriptions ?? []).filter((r) => r.id !== prescriptionId) }
          : p
      ),
    }));
  }, []);

  const addRadiograph = useCallback(
    (patientId: string, data: Omit<RadiographRecord, 'id'>) => {
      const rec: RadiographRecord = { ...data, id: `rad-${Date.now()}` };
      setStore((prev) => ({
        ...prev,
        patients: prev.patients.map((p) =>
          p.id === patientId
            ? { ...p, radiographs: [rec, ...(p.radiographs ?? [])] }
            : p
        ),
      }));
    },
    []
  );

  const deleteRadiograph = useCallback((patientId: string, radiographId: string) => {
    setStore((prev) => ({
      ...prev,
      patients: prev.patients.map((p) =>
        p.id === patientId
          ? { ...p, radiographs: (p.radiographs ?? []).filter((r) => r.id !== radiographId) }
          : p
      ),
    }));
  }, []);

  const toMinutes = (hhmm: string) => {
    const [h, m] = hhmm.split(':').map(Number);
    return (h || 0) * 60 + (m || 0);
  };

  const isSlotAvailable = useCallback(
    (date: string, time: string, duration = 30, excludeAppointmentId?: string): boolean => {
      const start = toMinutes(time);
      const end = start + duration;
      return !store.appointments.some((a) => {
        if (a.status === 'cancelled') return false;
        if (excludeAppointmentId && a.id === excludeAppointmentId) return false;
        if (a.date !== date) return false;
        const aStart = toMinutes(a.time);
        const aEnd = aStart + (a.duration || 30);
        return start < aEnd && end > aStart;
      });
    },
    [store.appointments]
  );

  const addAppointment = useCallback((data: Omit<Appointment, 'id' | 'createdAt'>): Appointment => {
    const apt: Appointment = {
      ...data,
      bookingRef:
        data.bookingRef ||
        `VDC-${Math.floor(1000 + Math.random() * 9000)}`,
      id: `apt-${Date.now()}`,
      createdAt: new Date().toISOString().split('T')[0],
    };
    setStore((prev) => ({
      ...prev,
      appointments: [apt, ...prev.appointments],
    }));
    return apt;
  }, []);

  const updateAppointment = useCallback((id: string, patch: Partial<Appointment>) => {
    setStore((prev) => ({
      ...prev,
      appointments: prev.appointments.map((a) => (a.id === id ? { ...a, ...patch } : a)),
    }));
  }, []);

  const deleteAppointment = useCallback((id: string) => {
    setStore((prev) => ({
      ...prev,
      appointments: prev.appointments.filter((a) => a.id !== id),
    }));
  }, []);

  const submitPublicBooking = useCallback(
    (payload: {
      fullName: string;
      phone: string;
      type: TreatmentCategory;
      date: string;
      time: string;
      notes: string;
    }): Appointment => {
      const parts = payload.fullName.trim().split(/\s+/);
      const firstName = parts[0] || 'Patient';
      const lastName = parts.slice(1).join(' ') || 'Web';
      const today = new Date().toISOString().split('T')[0];

      const newPatId = `pat-web-${Date.now()}`;
      const bookingRef = `VDC-${Math.floor(1000 + Math.random() * 9000)}`;
      const newApt: Appointment = {
        id: `apt-web-${Date.now()}`,
        bookingRef,
        patientId: newPatId,
        patientName: payload.fullName.trim(),
        patientPhone: payload.phone.trim(),
        type: payload.type,
        date: payload.date,
        time: payload.time,
        duration: payload.type === 'consultation' ? 30 : 45,
        status: 'scheduled' as AppointmentStatus,
        notes: payload.notes.trim() || 'Demande envoyée depuis le site public.',
        source: 'website',
        createdAt: today,
      };

      setStore((prev) => {
        const nextNum = prev.patients.length + 1;
        const matched = prev.patients.find(
          (p) => p.phone.replace(/\s+/g, '') === payload.phone.replace(/\s+/g, '')
        );
        if (matched) {
          return {
            ...prev,
            appointments: [{ ...newApt, patientId: matched.id }, ...prev.appointments],
          };
        }
        const newPatient: Patient = {
          id: newPatId,
          code: `VDC-2026-${String(nextNum).padStart(3, '0')}`,
          firstName,
          lastName,
          gender: 'female',
          dateOfBirth: '1992-01-01',
          phone: payload.phone.trim(),
          email: '',
          address: 'Tiaret',
          bloodType: 'O+',
          medicalHistory: [],
          allergies: [],
          medications: [],
          notes: 'Fiche créée automatiquement depuis une demande en ligne (Démo).',
          createdAt: today,
          teeth: createBlankTeethMap(),
        };
        return {
          ...prev,
          patients: [newPatient, ...prev.patients],
          appointments: [newApt, ...prev.appointments],
        };
      });

      return newApt;
    },
    []
  );

  const addTreatment = useCallback((data: Omit<Treatment, 'id'>): Treatment => {
    const trt: Treatment = { ...data, id: `trt-${Date.now()}` };
    setStore((prev) => ({
      ...prev,
      treatments: [trt, ...prev.treatments],
    }));
    return trt;
  }, []);

  const updateTreatment = useCallback((id: string, patch: Partial<Treatment>) => {
    setStore((prev) => ({
      ...prev,
      treatments: prev.treatments.map((t) => (t.id === id ? { ...t, ...patch } : t)),
    }));
  }, []);

  const deleteTreatment = useCallback((id: string) => {
    setStore((prev) => ({
      ...prev,
      treatments: prev.treatments.filter((t) => t.id !== id),
    }));
  }, []);

  const addInvoice = useCallback(
    (data: Omit<Invoice, 'id' | 'number' | 'payments'>): Invoice => {
      const nextNum = 101 + store.invoices.length;
      const inv: Invoice = {
        ...data,
        id: `inv-${Date.now()}`,
        number: `VDC-2026-0${nextNum}`,
        payments: [],
      };
      setStore((prev) => ({
        ...prev,
        invoices: [inv, ...prev.invoices],
      }));
      return inv;
    },
    [store.invoices.length]
  );

  const deleteInvoice = useCallback((id: string) => {
    setStore((prev) => ({
      ...prev,
      invoices: prev.invoices.filter((i) => i.id !== id),
    }));
  }, []);

  const addPayment = useCallback((invoiceId: string, payment: Omit<PaymentRecord, 'id'>) => {
    const rec: PaymentRecord = { ...payment, id: `pay-${Date.now()}` };
    setStore((prev) => ({
      ...prev,
      invoices: prev.invoices.map((inv) =>
        inv.id === invoiceId ? { ...inv, payments: [...inv.payments, rec] } : inv
      ),
    }));
  }, []);

  const updateSettings = useCallback((patch: Partial<ClinicSettings>) => {
    setStore((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  }, []);

  const getPatientBalance = useCallback(
    (patientId: string): number => {
      return store.invoices
        .filter((inv) => inv.patientId === patientId)
        .reduce((acc, inv) => acc + Math.max(0, getInvoiceTotal(inv) - getInvoicePaid(inv)), 0);
    },
    [store.invoices]
  );

  return (
    <ClinicContext.Provider
      value={{
        store,
        lang,
        setLang,
        isAuthenticated,
        loginDemo,
        logoutDemo,
        resetDemoData,
        toasts,
        pushToast,
        dismissToast,
        addPatient,
        updatePatient,
        deletePatient,
        updateTooth,
        addPrescription,
        deletePrescription,
        addRadiograph,
        deleteRadiograph,
        isSlotAvailable,
        addAppointment,
        updateAppointment,
        deleteAppointment,
        submitPublicBooking,
        addTreatment,
        updateTreatment,
        deleteTreatment,
        addInvoice,
        deleteInvoice,
        addPayment,
        updateSettings,
        getPatientBalance,
      }}
    >
      {children}
    </ClinicContext.Provider>
  );
};

export function useClinic() {
  const ctx = useContext(ClinicContext);
  if (!ctx) throw new Error('useClinic must be used within ClinicProvider');
  return ctx;
}
