export type Language = 'fr' | 'ar' | 'en';

export type Gender = 'male' | 'female';

export type ToothCondition =
  | 'healthy'
  | 'caries'
  | 'filling'
  | 'crown'
  | 'root_canal'
  | 'missing'
  | 'extraction'
  | 'implant'
  | 'temporary'
  | 'under_treatment';

export type ToothSurface = 'mesial' | 'distal' | 'buccal' | 'lingual' | 'occlusal';

export interface ToothHistoryEntry {
  id: string;
  date: string; // ISO date
  condition: ToothCondition;
  surfaces: ToothSurface[];
  diagnosis: string;
  notes: string;
  doctor: string;
}

export interface ToothRecord {
  fdi: number;
  condition: ToothCondition;
  surfaces: ToothSurface[];
  diagnosis: string;
  notes: string;
  updatedAt: string;
  history: ToothHistoryEntry[];
}

export interface PrescriptionRecord {
  id: string;
  date: string;
  medication: string;
  dosage: string;
  duration: string;
  instructions: string;
  doctor: string;
}

export interface RadiographRecord {
  id: string;
  date: string;
  title: string;
  kind: 'panoramic' | 'periapical' | 'intraoral' | 'cbct';
  toothFdi?: number | null;
  imageUrl: string;
  notes: string;
}

export interface Patient {
  id: string;
  code: string;
  firstName: string;
  lastName: string;
  gender: Gender;
  dateOfBirth: string;
  phone: string;
  email: string;
  address: string;
  bloodType: string;
  medicalHistory: string[];
  dentalHistory?: string;
  allergies: string[];
  medications: string[];
  prescriptions?: PrescriptionRecord[];
  radiographs?: RadiographRecord[];
  notes: string;
  createdAt: string;
  teeth: Record<number, ToothRecord>;
}

export type AppointmentStatus =
  | 'scheduled'
  | 'confirmed'
  | 'waiting'
  | 'completed'
  | 'cancelled';

export type TreatmentCategory =
  | 'consultation'
  | 'cleaning'
  | 'filling'
  | 'root_canal'
  | 'extraction'
  | 'crown'
  | 'implant'
  | 'orthodontics'
  | 'whitening'
  | 'cosmetic';

export interface Appointment {
  id: string;
  bookingRef?: string;
  patientId: string;
  patientName?: string; // for quick public booking display if not matched
  patientPhone?: string;
  type: TreatmentCategory;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  duration: number; // minutes
  status: AppointmentStatus;
  notes: string;
  source?: 'clinic' | 'website';
  createdAt: string;
}

export type TreatmentStatus = 'planned' | 'in_progress' | 'completed';

export interface Treatment {
  id: string;
  patientId: string;
  toothFdi: number | null;
  category: TreatmentCategory;
  description: string;
  date: string; // YYYY-MM-DD
  cost: number; // DZD
  status: TreatmentStatus;
  notes: string;
}

export interface InvoiceLineItem {
  id: string;
  treatmentId?: string;
  description: string;
  toothFdi?: number | null;
  quantity: number;
  unitPrice: number;
}

export interface PaymentRecord {
  id: string;
  date: string;
  amount: number;
  method: 'cash' | 'card' | 'transfer' | 'cheque';
  reference: string;
  notes: string;
}

export type InvoiceStatus = 'paid' | 'partially_paid' | 'unpaid';

export interface Invoice {
  id: string;
  number: string;
  patientId: string;
  date: string;
  dueDate: string;
  items: InvoiceLineItem[];
  payments: PaymentRecord[];
  notes: string;
}

export interface ClinicSettings {
  clinicName: string;
  doctorName: string;
  specialty: string;
  city: string;
  address: string;
  phone: string;
  whatsapp: string;
  email: string;
  hours: string;
  currency: string;
  invoiceFooter: string;
}

export interface DemoStore {
  patients: Patient[];
  appointments: Appointment[];
  treatments: Treatment[];
  invoices: Invoice[];
  settings: ClinicSettings;
}

export type DashboardSection =
  | 'overview'
  | 'patients'
  | 'appointments'
  | 'medical_records'
  | 'dental_chart'
  | 'treatments'
  | 'invoices'
  | 'payments'
  | 'reports'
  | 'settings';
