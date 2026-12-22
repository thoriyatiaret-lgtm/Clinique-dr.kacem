import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion } from 'framer-motion';
import {
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Eye,
  EyeOff,
  Hash,
  Camera,
  LayoutGrid,
  Save,
  History,
  AlertCircle,
  Check,
  Plus,
} from 'lucide-react';
import type {
  Patient,
  ToothCondition,
  ToothSurface,
  TreatmentCategory,
} from '../types/clinic';
import { useClinic } from '../store/ClinicContext';
import {
  MEDIA_ASSETS,
  CONDITION_META,
  ALL_CONDITIONS,
  ALL_SURFACES,
  ALL_TREATMENT_CATEGORIES,
  DEFAULT_TREATMENT_PRICES,
  FDI_UPPER_RIGHT,
  FDI_UPPER_LEFT,
  FDI_LOWER_RIGHT,
  FDI_LOWER_LEFT,
  formatDZD,
} from '../constants/media';
import {
  CONDITION_LABELS,
  SURFACE_LABELS,
  TREATMENT_LABELS,
  getToothName,
} from '../i18n/translations';

interface ToothPolygonDef {
  fdi: number;
  points: string;
  labelX: number;
  labelY: number;
  posterior?: boolean;
}

/**
 * Calibrated anatomical tooth polygons aligned to
 * /src/assets/images/clinical_intraoral_mouth_1797948250000.jpg (viewBox 1600x900).
 * Midline sits at x = 800.
 */
const PHOTO_TOOTH_REGIONS: ToothPolygonDef[] = [
  // UPPER RIGHT (patient's right = viewer left)
  { fdi: 18, points: '140,350 198,350 198,412 140,412', labelX: 169, labelY: 381, posterior: true },
  { fdi: 17, points: '234,344 267,338 269,424 238,420', labelX: 252, labelY: 384 },
  { fdi: 16, points: '268,336 312,326 314,430 269,424', labelX: 291, labelY: 382 },
  { fdi: 15, points: '313,322 368,308 370,438 315,432', labelX: 342, labelY: 378 },
  { fdi: 14, points: '369,302 440,288 442,448 370,440', labelX: 406, labelY: 374 },
  { fdi: 13, points: '442,276 544,282 544,448 494,470 444,446', labelX: 494, labelY: 376 },
  { fdi: 12, points: '546,294 648,290 648,450 546,448', labelX: 597, labelY: 374 },
  { fdi: 11, points: '650,276 798,278 796,456 650,452', labelX: 724, labelY: 368 },

  // UPPER LEFT (patient's left = viewer right)
  { fdi: 21, points: '802,278 948,276 946,454 804,458', labelX: 876, labelY: 368 },
  { fdi: 22, points: '950,290 1054,294 1052,450 950,450', labelX: 1002, labelY: 374 },
  { fdi: 23, points: '1056,282 1158,278 1154,448 1106,468 1056,448', labelX: 1106, labelY: 376 },
  { fdi: 24, points: '1158,292 1232,306 1230,442 1156,448', labelX: 1194, labelY: 374 },
  { fdi: 25, points: '1234,312 1288,324 1286,434 1232,438', labelX: 1260, labelY: 378 },
  { fdi: 26, points: '1290,326 1336,338 1334,424 1288,430', labelX: 1312, labelY: 382 },
  { fdi: 27, points: '1338,340 1370,348 1368,420 1336,424', labelX: 1352, labelY: 384 },
  { fdi: 28, points: '1402,350 1460,350 1460,412 1402,412', labelX: 1431, labelY: 381, posterior: true },

  // LOWER RIGHT (patient's right = viewer left)
  { fdi: 48, points: '154,530 212,530 212,592 154,592', labelX: 183, labelY: 561, posterior: true },
  { fdi: 47, points: '260,498 296,496 300,602 266,596', labelX: 281, labelY: 550 },
  { fdi: 46, points: '298,496 346,502 350,628 302,608', labelX: 325, labelY: 558 },
  { fdi: 45, points: '348,502 408,506 410,652 352,632', labelX: 380, labelY: 572 },
  { fdi: 44, points: '410,506 482,512 484,676 412,656', labelX: 448, labelY: 586 },
  { fdi: 43, points: '484,512 598,534 596,696 486,680', labelX: 540, labelY: 604 },
  { fdi: 42, points: '600,534 704,536 702,702 598,698', labelX: 651, labelY: 616 },
  { fdi: 41, points: '706,536 798,538 796,704 704,702', labelX: 751, labelY: 618 },

  // LOWER LEFT (patient's left = viewer right)
  { fdi: 31, points: '802,538 896,536 894,702 804,704', labelX: 850, labelY: 618 },
  { fdi: 32, points: '898,536 996,534 994,698 896,702', labelX: 946, labelY: 616 },
  { fdi: 33, points: '998,534 1110,512 1106,680 996,696', labelX: 1054, labelY: 604 },
  { fdi: 34, points: '1112,512 1188,506 1184,656 1108,676', labelX: 1148, labelY: 586 },
  { fdi: 35, points: '1190,506 1250,502 1246,632 1186,652', labelX: 1218, labelY: 572 },
  { fdi: 36, points: '1252,502 1300,496 1296,610 1248,628', labelX: 1274, labelY: 558 },
  { fdi: 37, points: '1302,496 1338,498 1332,598 1298,604', labelX: 1317, labelY: 550 },
  { fdi: 38, points: '1388,530 1446,530 1446,592 1388,592', labelX: 1417, labelY: 561, posterior: true },
];

const FDI_PRIMARY_UPPER = [55, 54, 53, 52, 51, 61, 62, 63, 64, 65];
const FDI_PRIMARY_LOWER = [85, 84, 83, 82, 81, 71, 72, 73, 74, 75];

const AnatomicalToothIcon: React.FC<{
  fdi: number;
  fill: string;
  stroke: string;
  isUpper: boolean;
}> = ({ fdi, fill, stroke, isUpper }) => {
  const unit = fdi % 10;
  const isMolar = unit >= 6 || (fdi >= 54 && fdi <= 85 && unit >= 4);
  const isPremolar = fdi < 50 && (unit === 4 || unit === 5);
  const isCanine = unit === 3;
  // Flip lower teeth vertically so roots always face away from occlusal midline
  return (
    <svg
      viewBox="0 0 36 48"
      className={`w-7 h-10 sm:w-8 sm:h-11 ${isUpper ? '' : 'rotate-180'}`}
      aria-hidden="true"
    >
      {isMolar ? (
        <path
          d="M7 22 C4 14, 7 5, 13 6 C15 6, 17 12, 18 12 C19 12, 21 6, 23 6 C29 5, 32 14, 29 22 C31 28, 30 39, 24 41 C21 42, 19 39, 18 39 C17 39, 15 42, 12 41 C6 39, 5 28, 7 22 Z"
          fill={fill}
          stroke={stroke}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      ) : isPremolar ? (
        <path
          d="M11 23 C10 15, 12 6, 18 6 C24 6, 26 15, 25 23 C28 29, 27 40, 21 41 C19 41, 18 39, 18 39 C18 39, 17 41, 15 41 C9 40, 8 29, 11 23 Z"
          fill={fill}
          stroke={stroke}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      ) : isCanine ? (
        <path
          d="M12 24 C12 14, 14 4, 18 4 C22 4, 24 14, 24 24 C27 31, 25 36, 18 44 C11 36, 9 31, 12 24 Z"
          fill={fill}
          stroke={stroke}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      ) : (
        <path
          d="M11 24 C11 14, 13 5, 18 5 C23 5, 25 14, 25 24 C26 32, 25 41, 18 41 C11 41, 10 32, 11 24 Z"
          fill={fill}
          stroke={stroke}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
};

interface DentalChartProps {
  patient: Patient;
  onPatientChange?: (patientId: string) => void;
  allPatients?: Patient[];
}

export const DentalChart: React.FC<DentalChartProps> = ({
  patient,
  onPatientChange,
  allPatients,
}) => {
  const { lang, updateTooth, pushToast } = useClinic();
  const [selectedFdi, setSelectedFdi] = useState<number>(11);
  const [hoveredFdi, setHoveredFdi] = useState<number | null>(null);
  const [viewMode, setViewMode] = useState<'photo' | 'odontogram'>('photo');
  const [dentition, setDentition] = useState<'permanent' | 'primary'>('permanent');
  const [showNumbers, setShowNumbers] = useState(true);
  const [showOverlays, setShowOverlays] = useState(true);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  // Editor form state for selected tooth
  const currentRecord = patient.teeth[selectedFdi] ?? {
    fdi: selectedFdi,
    condition: 'healthy' as ToothCondition,
    surfaces: [],
    diagnosis: '',
    notes: '',
    updatedAt: '',
    history: [],
  };

  const [condition, setCondition] = useState<ToothCondition>(currentRecord.condition);
  const [surfaces, setSurfaces] = useState<ToothSurface[]>(currentRecord.surfaces);
  const [diagnosis, setDiagnosis] = useState(currentRecord.diagnosis);
  const [notes, setNotes] = useState(currentRecord.notes);
  const [addTreatmentToggle, setAddTreatmentToggle] = useState(false);
  const [trtCategory, setTrtCategory] = useState<TreatmentCategory>('filling');
  const [trtDesc, setTrtDesc] = useState('');
  const [trtCost, setTrtCost] = useState(DEFAULT_TREATMENT_PRICES.filling);

  useEffect(() => {
    const rec = patient.teeth[selectedFdi];
    setCondition(rec?.condition ?? 'healthy');
    setSurfaces(rec?.surfaces ?? []);
    setDiagnosis(rec?.diagnosis ?? '');
    setNotes(rec?.notes ?? '');
    setAddTreatmentToggle(false);
    setTrtDesc('');
  }, [patient.id, selectedFdi, patient.teeth]);

  const conditionCounts = useMemo(() => {
    const counts: Record<ToothCondition, number> = {
      healthy: 0,
      caries: 0,
      filling: 0,
      crown: 0,
      root_canal: 0,
      missing: 0,
      extraction: 0,
      implant: 0,
      temporary: 0,
      under_treatment: 0,
    };
    Object.values(patient.teeth).forEach((t) => {
      counts[t.condition] = (counts[t.condition] ?? 0) + 1;
    });
    return counts;
  }, [patient.teeth]);

  const toggleSurface = (surf: ToothSurface) => {
    setSurfaces((prev) => (prev.includes(surf) ? prev.filter((s) => s !== surf) : [...prev, surf]));
  };

  const handleSave = () => {
    updateTooth(patient.id, selectedFdi, {
      condition,
      surfaces,
      diagnosis,
      notes,
      registerTreatment:
        addTreatmentToggle && trtDesc.trim()
          ? { category: trtCategory, description: trtDesc, cost: trtCost }
          : undefined,
    });
    pushToast(
      lang === 'ar'
        ? `تم حفظ حالة السن ${selectedFdi} في ملف ${patient.firstName}`
        : lang === 'en'
          ? `Tooth ${selectedFdi} saved to ${patient.firstName}’s record`
          : `Dent ${selectedFdi} enregistrée dans le dossier de ${patient.firstName}`
    );
    setAddTreatmentToggle(false);
    setTrtDesc('');
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (zoom <= 1) return;
    if ((e.target as HTMLElement).closest('g[data-tooth]')) return;
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: pan.x,
      origY: pan.y,
    };
    setIsDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    setPan({
      x: Math.max(-280, Math.min(280, dragRef.current.origX + dx)),
      y: Math.max(-180, Math.min(180, dragRef.current.origY + dy)),
    });
  };

  const handlePointerUp = () => {
    dragRef.current = null;
    setIsDragging(false);
  };

  const resetZoom = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const activeConditionMeta = CONDITION_META[condition];

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-[#0A3D49]/12 rounded-xl px-4 py-3">
        <div className="flex flex-wrap items-center gap-3">
          {allPatients && onPatientChange && (
            <select
              value={patient.id}
              onChange={(e) => onPatientChange(e.target.value)}
              className="px-3 py-1.5 text-sm font-medium rounded-lg border border-[#0A3D49]/20 bg-[#F8FAFB] text-[#071E26] focus:outline-none focus:ring-2 focus:ring-[#00A8B5]/35"
            >
              {allPatients.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.firstName} {p.lastName} · {p.code}
                </option>
              ))}
            </select>
          )}

          <div className="inline-flex items-center p-1 rounded-lg bg-[#E6F4F7]">
            <button
              type="button"
              onClick={() => setViewMode('photo')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                viewMode === 'photo' ? 'bg-white text-[#0A3D49] shadow-sm' : 'text-[#526C76] hover:text-[#0A3D49]'
              }`}
            >
              <Camera className="w-3.5 h-3.5" />
              <span>
                {lang === 'ar' ? 'صورة الفم الحقيقية' : lang === 'en' ? 'Clinical photo' : 'Photo intra-orale'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('odontogram')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                viewMode === 'odontogram' ? 'bg-white text-[#0A3D49] shadow-sm' : 'text-[#526C76] hover:text-[#0A3D49]'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>
                {lang === 'ar' ? 'المخطط الكلاسيكي' : lang === 'en' ? 'Odontogram grid' : 'Odontogramme classique'}
              </span>
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {viewMode === 'photo' && (
            <>
              <button
                type="button"
                onClick={() => setShowNumbers((v) => !v)}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                  showNumbers
                    ? 'bg-[#0A3D49] text-white border-[#0A3D49]'
                    : 'bg-white text-[#526C76] border-[#0A3D49]/15'
                }`}
                title="Toggle FDI numbers"
              >
                <Hash className="w-3.5 h-3.5" />
                <span>FDI</span>
              </button>
              <button
                type="button"
                onClick={() => setShowOverlays((v) => !v)}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                  showOverlays
                    ? 'bg-[#00A8B5] text-white border-[#00A8B5]'
                    : 'bg-white text-[#526C76] border-[#0A3D49]/15'
                }`}
                title="Toggle condition tint overlays"
              >
                {showOverlays ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              </button>
              <div className="flex items-center border border-[#0A3D49]/15 rounded-lg overflow-hidden bg-white">
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(1, Number((z - 0.5).toFixed(1))))}
                  className="p-1.5 hover:bg-[#F0F8FA] text-[#0A3D49]"
                  aria-label="Zoom out"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <span className="px-2 text-xs font-mono tabular-nums text-[#071E26] border-x border-[#0A3D49]/10">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(2.5, Number((z + 0.5).toFixed(1))))}
                  className="p-1.5 hover:bg-[#F0F8FA] text-[#0A3D49]"
                  aria-label="Zoom in"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
                {zoom > 1 && (
                  <button
                    type="button"
                    onClick={resetZoom}
                    className="p-1.5 hover:bg-[#F0F8FA] text-[#0A3D49] border-s border-[#0A3D49]/10"
                    aria-label="Reset zoom"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Main Split: Realistic Mouth / Odontogram + Inspector Panel */}
      <div className="grid xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-8 space-y-4">
          {viewMode === 'photo' ? (
            <div className="bg-[#071E26] rounded-2xl border border-[#0A3D49]/20 overflow-hidden shadow-sm">
              {/* Top Orientation Strip */}
              <div className="flex items-center justify-between px-4 py-2 text-[11px] font-mono text-white/75 border-b border-white/10">
                <span>{lang === 'ar' ? 'يمين المريض (18–11 / 48–41)' : lang === 'en' ? 'Patient Right (18–11 · 48–41)' : 'Droite patient (18–11 · 48–41)'}</span>
                <span className="text-[#C6A972]">
                  {hoveredFdi ? `FDI #${hoveredFdi} · ${CONDITION_LABELS[lang][patient.teeth[hoveredFdi]?.condition ?? 'healthy']}` : `FDI #${selectedFdi}`}
                </span>
                <span>{lang === 'ar' ? 'يسار المريض (21–28 / 31–38)' : lang === 'en' ? 'Patient Left (21–28 · 31–38)' : 'Gauche patient (21–28 · 31–38)'}</span>
              </div>

              {/* Interactive Intraoral Photograph + Anatomical SVG Overlay */}
              <div
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerLeave={handlePointerUp}
                className={`relative w-full aspect-[16/9] overflow-hidden select-none ${
                  zoom > 1 ? (isDragging ? 'cursor-grabbing' : 'cursor-grab') : ''
                }`}
              >
                <div
                  className="w-full h-full transition-transform duration-200 ease-out origin-center"
                  style={{
                    transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                  }}
                >
                  <img
                    src={MEDIA_ASSETS.intraoralMouth}
                    alt="Clinical frontal intraoral human mouth photograph"
                    referrerPolicy="no-referrer"
                    draggable={false}
                    className="w-full h-full object-cover"
                  />

                  {/* SVG Interactive Tooth Layer */}
                  <svg
                    viewBox="0 0 1600 900"
                    className="absolute inset-0 w-full h-full"
                    role="group"
                    aria-label="Interactive FDI dental chart overlay"
                  >
                    {/* Subtle Posterior arch guide lines for 18/28/38/48 */}
                    <line x1="198" y1="381" x2="234" y2="381" stroke="rgba(255,255,255,0.4)" strokeWidth="2" strokeDasharray="4 4" />
                    <line x1="1368" y1="381" x2="1402" y2="381" stroke="rgba(255,255,255,0.4)" strokeWidth="2" strokeDasharray="4 4" />
                    <line x1="212" y1="561" x2="260" y2="554" stroke="rgba(255,255,255,0.4)" strokeWidth="2" strokeDasharray="4 4" />
                    <line x1="1338" y1="554" x2="1388" y2="561" stroke="rgba(255,255,255,0.4)" strokeWidth="2" strokeDasharray="4 4" />

                    {/* Center midline subtle marker */}
                    <line x1="800" y1="240" x2="800" y2="725" stroke="rgba(198,169,114,0.45)" strokeWidth="1.5" strokeDasharray="6 6" />

                    {PHOTO_TOOTH_REGIONS.map((region) => {
                      const rec = patient.teeth[region.fdi];
                      const cond = rec?.condition ?? 'healthy';
                      const meta = CONDITION_META[cond];
                      const isSelected = selectedFdi === region.fdi;
                      const isHovered = hoveredFdi === region.fdi;
                      const isModified = cond !== 'healthy';

                      const fillOpacity = !showOverlays
                        ? isSelected
                          ? 0.24
                          : isHovered
                            ? 0.16
                            : 0
                        : isSelected
                          ? Math.max(meta.fillAlpha, 0.45)
                          : isModified
                            ? meta.fillAlpha
                            : isHovered
                              ? 0.2
                              : 0.04;

                      return (
                        <g
                          key={region.fdi}
                          data-tooth={region.fdi}
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedFdi(region.fdi);
                          }}
                          onMouseEnter={() => setHoveredFdi(region.fdi)}
                          onMouseLeave={() => setHoveredFdi(null)}
                          className="cursor-pointer focus:outline-none"
                          tabIndex={0}
                          role="button"
                          aria-label={`Tooth ${region.fdi} — ${CONDITION_LABELS[lang][cond]}`}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              setSelectedFdi(region.fdi);
                            }
                          }}
                        >
                          <polygon
                            points={region.points}
                            fill={
                              isSelected && cond === 'healthy'
                                ? '#00A8B5'
                                : meta.color
                            }
                            fillOpacity={fillOpacity}
                            stroke={
                              isSelected
                                ? '#FFFFFF'
                                : isHovered
                                  ? '#00E5F5'
                                  : isModified && showOverlays
                                    ? meta.stroke
                                    : region.posterior
                                      ? 'rgba(255,255,255,0.55)'
                                      : 'rgba(255,255,255,0.22)'
                            }
                            strokeWidth={isSelected ? 4.5 : isHovered ? 3 : isModified ? 2.2 : 1.2}
                            strokeLinejoin="round"
                          />

                          {/* Missing tooth X indicator */}
                          {showOverlays && cond === 'missing' && !region.posterior && (
                            <g stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" opacity="0.9">
                              <line x1={region.labelX - 18} y1={region.labelY - 28} x2={region.labelX + 18} y2={region.labelY + 28} />
                              <line x1={region.labelX + 18} y1={region.labelY - 28} x2={region.labelX - 18} y2={region.labelY + 28} />
                            </g>
                          )}

                          {/* FDI Label pill inside each tooth */}
                          {(showNumbers || isSelected || isHovered || region.posterior) && (
                            <g pointerEvents="none">
                              <rect
                                x={region.labelX - 17}
                                y={region.labelY - 12}
                                width="34"
                                height="24"
                                rx="6"
                                fill={
                                  isSelected
                                    ? '#071E26'
                                    : isModified && showOverlays
                                      ? meta.stroke
                                      : 'rgba(7,30,38,0.68)'
                                }
                                stroke={isSelected ? '#00E5F5' : 'rgba(255,255,255,0.35)'}
                                strokeWidth={isSelected ? 2 : 1}
                              />
                              <text
                                x={region.labelX}
                                y={region.labelY + 5}
                                textAnchor="middle"
                                fill="#FFFFFF"
                                fontSize="14"
                                fontWeight="700"
                                fontFamily="JetBrains Mono, monospace"
                              >
                                {region.fdi}
                              </text>
                            </g>
                          )}
                        </g>
                      );
                    })}
                  </svg>
                </div>
              </div>

              {/* Bottom Arch Quick Hint */}
              <div className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-white/70 border-t border-white/10">
                <span>
                  {lang === 'ar'
                    ? 'انقر مباشرة على أي سن لتحديد حالته وأسطحه الخمسة · الأضراس الخلفية (18، 28، 38، 48) على الجوانب.'
                    : lang === 'en'
                      ? 'Click any tooth directly to inspect conditions and 5 surfaces · Third molars (18, 28, 38, 48) sit on flanks.'
                      : 'Cliquez directement sur chaque dent pour gérer son état et ses 5 faces · Dents de sagesse (18, 28, 38, 48) sur les côtés.'}
                </span>
                <span className="font-mono text-[#C6A972]">FDI 32</span>
              </div>
            </div>
          ) : (
            /* Alternative Anatomical Odontogram Grid (Permanent 32 & Primary 20) */
            <div className="bg-white rounded-2xl border border-[#0A3D49]/12 p-5 sm:p-6 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex items-center p-1 rounded-lg bg-[#E6F4F7]">
                  <button
                    type="button"
                    onClick={() => {
                      setDentition('permanent');
                      if (selectedFdi >= 51) setSelectedFdi(11);
                    }}
                    className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors ${
                      dentition === 'permanent' ? 'bg-white text-[#0A3D49] shadow-sm' : 'text-[#526C76]'
                    }`}
                  >
                    {lang === 'ar' ? 'دائمة (32)' : lang === 'en' ? 'Permanent (32)' : 'Permanente (32)'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDentition('primary');
                      if (selectedFdi < 51) setSelectedFdi(51);
                    }}
                    className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors ${
                      dentition === 'primary' ? 'bg-white text-[#0A3D49] shadow-sm' : 'text-[#526C76]'
                    }`}
                  >
                    {lang === 'ar' ? 'لبنية / أطفال (20)' : lang === 'en' ? 'Primary / Pediatric (20)' : 'Lactéale / Enfant (20)'}
                  </button>
                </div>
                <span className="text-[11px] font-mono text-[#526C76]">
                  {dentition === 'permanent' ? 'FDI 11–48' : 'FDI 51–85'}
                </span>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs font-medium text-[#526C76] mb-3">
                  <span>
                    {dentition === 'permanent'
                      ? lang === 'ar' ? 'الفك العلوي — اليمين (18–11)' : 'Maxillaire droit (18–11)'
                      : lang === 'ar' ? 'الفك العلوي — لبنية (55–51)' : 'Arcade sup. droite (55–51)'}
                  </span>
                  <span>
                    {dentition === 'permanent'
                      ? lang === 'ar' ? 'الفك العلوي — اليسار (21–28)' : 'Maxillaire gauche (21–28)'
                      : lang === 'ar' ? 'الفك العلوي — لبنية (61–65)' : 'Arcade sup. gauche (61–65)'}
                  </span>
                </div>
                <div
                  className={`grid gap-1.5 ${dentition === 'permanent' ? 'grid-cols-8 sm:grid-cols-16' : 'grid-cols-5 sm:grid-cols-10'}`}
                  dir="ltr"
                >
                  {(dentition === 'permanent'
                    ? [...FDI_UPPER_RIGHT, ...FDI_UPPER_LEFT]
                    : FDI_PRIMARY_UPPER
                  ).map((fdi) => {
                    const cond = patient.teeth[fdi]?.condition ?? 'healthy';
                    const meta = CONDITION_META[cond];
                    const active = selectedFdi === fdi;
                    return (
                      <button
                        key={fdi}
                        type="button"
                        onClick={() => setSelectedFdi(fdi)}
                        className={`flex flex-col items-center justify-between p-1.5 rounded-lg border transition-all ${
                          active
                            ? 'ring-2 ring-[#00A8B5] border-[#0A3D49] bg-[#F0F8FA] scale-[1.03]'
                            : 'border-[#0A3D49]/10 hover:border-[#00A8B5]'
                        }`}
                      >
                        <span className="font-mono text-[10px] font-bold text-[#071E26]">{fdi}</span>
                        <AnatomicalToothIcon
                          fdi={fdi}
                          isUpper
                          fill={cond === 'healthy' ? '#F8FAFB' : meta.color}
                          stroke={cond === 'healthy' ? '#94A3B8' : meta.stroke}
                        />
                        <span className="text-[8px] font-mono font-bold text-[#526C76] uppercase">
                          {cond === 'healthy' ? 'OK' : meta.shortCode}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="border-t border-dashed border-[#0A3D49]/20 pt-5">
                <div
                  className={`grid gap-1.5 ${dentition === 'permanent' ? 'grid-cols-8 sm:grid-cols-16' : 'grid-cols-5 sm:grid-cols-10'}`}
                  dir="ltr"
                >
                  {(dentition === 'permanent'
                    ? [...FDI_LOWER_RIGHT, ...FDI_LOWER_LEFT]
                    : FDI_PRIMARY_LOWER
                  ).map((fdi) => {
                    const cond = patient.teeth[fdi]?.condition ?? 'healthy';
                    const meta = CONDITION_META[cond];
                    const active = selectedFdi === fdi;
                    return (
                      <button
                        key={fdi}
                        type="button"
                        onClick={() => setSelectedFdi(fdi)}
                        className={`flex flex-col items-center justify-between p-1.5 rounded-lg border transition-all ${
                          active
                            ? 'ring-2 ring-[#00A8B5] border-[#0A3D49] bg-[#F0F8FA] scale-[1.03]'
                            : 'border-[#0A3D49]/10 hover:border-[#00A8B5]'
                        }`}
                      >
                        <span className="text-[8px] font-mono font-bold text-[#526C76] uppercase">
                          {cond === 'healthy' ? 'OK' : meta.shortCode}
                        </span>
                        <AnatomicalToothIcon
                          fdi={fdi}
                          isUpper={false}
                          fill={cond === 'healthy' ? '#F8FAFB' : meta.color}
                          stroke={cond === 'healthy' ? '#94A3B8' : meta.stroke}
                        />
                        <span className="font-mono text-[10px] font-bold text-[#071E26]">{fdi}</span>
                      </button>
                    );
                  })}
                </div>
                <div className="flex items-center justify-between text-xs font-medium text-[#526C76] mt-3">
                  <span>
                    {dentition === 'permanent'
                      ? lang === 'ar' ? 'الفك السفلي — اليمين (48–41)' : 'Mandibule droite (48–41)'
                      : lang === 'ar' ? 'الفك السفلي — لبنية (85–81)' : 'Arcade inf. droite (85–81)'}
                  </span>
                  <span>
                    {dentition === 'permanent'
                      ? lang === 'ar' ? 'الفك السفلي — اليسار (31–38)' : 'Mandibule gauche (31–38)'
                      : lang === 'ar' ? 'الفك السفلي — لبنية (71–75)' : 'Arcade inf. gauche (71–75)'}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Complete 32-Tooth Quick Selector Strip (Always visible, great on mobile) */}
          <div className="bg-white border border-[#0A3D49]/12 rounded-xl p-3.5">
            <div className="flex flex-wrap gap-1.5 justify-center" dir="ltr">
              {[...FDI_UPPER_RIGHT, ...FDI_UPPER_LEFT].map((fdi) => {
                const cond = patient.teeth[fdi]?.condition ?? 'healthy';
                const active = selectedFdi === fdi;
                return (
                  <button
                    key={fdi}
                    type="button"
                    onClick={() => setSelectedFdi(fdi)}
                    className={`w-8 h-8 rounded-md text-[11px] font-mono font-semibold border transition-all ${
                      active
                        ? 'bg-[#0A3D49] text-white border-[#0A3D49] scale-105'
                        : cond !== 'healthy'
                          ? 'text-white border-transparent'
                          : 'bg-[#F8FAFB] text-[#3B5560] border-[#0A3D49]/12 hover:border-[#00A8B5]'
                    }`}
                    style={
                      !active && cond !== 'healthy'
                        ? { backgroundColor: CONDITION_META[cond].color }
                        : undefined
                    }
                    title={`${fdi}: ${CONDITION_LABELS[lang][cond]}`}
                  >
                    {fdi}
                  </button>
                );
              })}
            </div>
            <div className="flex flex-wrap gap-1.5 justify-center mt-1.5" dir="ltr">
              {[...FDI_LOWER_RIGHT, ...FDI_LOWER_LEFT].map((fdi) => {
                const cond = patient.teeth[fdi]?.condition ?? 'healthy';
                const active = selectedFdi === fdi;
                return (
                  <button
                    key={fdi}
                    type="button"
                    onClick={() => setSelectedFdi(fdi)}
                    className={`w-8 h-8 rounded-md text-[11px] font-mono font-semibold border transition-all ${
                      active
                        ? 'bg-[#0A3D49] text-white border-[#0A3D49] scale-105'
                        : cond !== 'healthy'
                          ? 'text-white border-transparent'
                          : 'bg-[#F8FAFB] text-[#3B5560] border-[#0A3D49]/12 hover:border-[#00A8B5]'
                    }`}
                    style={
                      !active && cond !== 'healthy'
                        ? { backgroundColor: CONDITION_META[cond].color }
                        : undefined
                    }
                    title={`${fdi}: ${CONDITION_LABELS[lang][cond]}`}
                  >
                    {fdi}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Clinical Legend */}
          <div className="bg-white border border-[#0A3D49]/12 rounded-xl p-4">
            <div className="flex flex-wrap gap-x-5 gap-y-2.5">
              {ALL_CONDITIONS.map((cond) => {
                const meta = CONDITION_META[cond];
                const cnt = conditionCounts[cond];
                return (
                  <button
                    key={cond}
                    type="button"
                    onClick={() => setCondition(cond)}
                    className="inline-flex items-center gap-2 text-xs text-[#3B5560] hover:text-[#071E26] transition-colors"
                  >
                    <span
                      className="w-3 h-3 rounded-sm shrink-0 border"
                      style={{ backgroundColor: meta.color, borderColor: meta.stroke }}
                    />
                    <span>{CONDITION_LABELS[lang][cond]}</span>
                    {cnt > 0 && cond !== 'healthy' && (
                      <span className="font-mono text-[11px] font-semibold text-[#0A3D49]">
                        ({cnt})
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Clinical Demo Disclaimer */}
          <div className="flex items-start gap-2 text-xs text-[#526C76] px-1">
            <AlertCircle className="w-4 h-4 text-[#C6A972] shrink-0 mt-0.5" />
            <span>
              {lang === 'ar'
                ? 'أداة توثيق تجريبية مخصصة للعرض فقط، وليست نظام تشخيص طبي آلي.'
                : lang === 'en'
                  ? 'Demonstration clinical charting tool only — not an autonomous diagnostic system.'
                  : 'Outil de démonstration et de documentation clinique uniquement — ne génère aucun diagnostic autonome.'}
            </span>
          </div>
        </div>

        {/* Right Side Clinical Tooth Inspector Panel */}
        <motion.div
          key={selectedFdi}
          initial={{ opacity: 0.75, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18 }}
          className="xl:col-span-4 bg-white border border-[#0A3D49]/15 rounded-2xl p-5 space-y-5"
        >
          {/* Selected Tooth Header */}
          <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#0A3D49]/10">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-2xl font-bold text-[#0A3D49] tabular-nums">
                  #{selectedFdi}
                </span>
                <span
                  className="text-xs font-semibold px-2.5 py-0.5 rounded border"
                  style={{
                    backgroundColor: `${activeConditionMeta.color}18`,
                    color: activeConditionMeta.stroke,
                    borderColor: `${activeConditionMeta.color}45`,
                  }}
                >
                  {CONDITION_LABELS[lang][condition]}
                </span>
              </div>
              <p className="text-xs text-[#526C76] mt-1">{getToothName(selectedFdi, lang)}</p>
            </div>
            {currentRecord.updatedAt && (
              <span className="text-[11px] font-mono text-[#526C76] shrink-0">
                {currentRecord.updatedAt}
              </span>
            )}
          </div>

          {/* Condition Selector */}
          <div>
            <label className="block text-xs font-semibold text-[#0A3D49] mb-2">
              {lang === 'ar' ? 'الحالة السريرية للسن' : lang === 'en' ? 'Clinical condition' : 'État clinique'}
            </label>
            <select
              value={condition}
              onChange={(e) => setCondition(e.target.value as ToothCondition)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-[#0A3D49]/20 bg-[#F8FAFB] text-[#071E26] focus:outline-none focus:ring-2 focus:ring-[#00A8B5]/35"
            >
              {ALL_CONDITIONS.map((cond) => (
                <option key={cond} value={cond}>
                  {CONDITION_LABELS[lang][cond]}
                </option>
              ))}
            </select>
          </div>

          {/* Interactive 5-Surface Picker (Mesial, Distal, Buccal, Lingual, Occlusal) */}
          <div>
            <label className="block text-xs font-semibold text-[#0A3D49] mb-2">
              {lang === 'ar' ? 'أسطح السن الخمسة' : lang === 'en' ? 'Tooth surfaces (5)' : 'Faces dentaires (5)'}
            </label>
            <div className="flex items-center gap-4">
              {/* Interactive Cross Diagram SVG */}
              <svg viewBox="0 0 100 100" className="w-24 h-24 shrink-0" aria-label="Five tooth surface selector">
                {/* Buccal (Top) */}
                <polygon
                  points="10,10 90,10 70,30 30,30"
                  fill={surfaces.includes('buccal') ? '#00A8B5' : '#E6F4F7'}
                  stroke="#0A3D49"
                  strokeWidth="1.5"
                  className="cursor-pointer transition-colors"
                  onClick={() => toggleSurface('buccal')}
                />
                {/* Lingual (Bottom) */}
                <polygon
                  points="30,70 70,70 90,90 10,90"
                  fill={surfaces.includes('lingual') ? '#00A8B5' : '#E6F4F7'}
                  stroke="#0A3D49"
                  strokeWidth="1.5"
                  className="cursor-pointer transition-colors"
                  onClick={() => toggleSurface('lingual')}
                />
                {/* Mesial (Left) */}
                <polygon
                  points="10,10 30,30 30,70 10,90"
                  fill={surfaces.includes('mesial') ? '#00A8B5' : '#E6F4F7'}
                  stroke="#0A3D49"
                  strokeWidth="1.5"
                  className="cursor-pointer transition-colors"
                  onClick={() => toggleSurface('mesial')}
                />
                {/* Distal (Right) */}
                <polygon
                  points="90,10 90,90 70,70 70,30"
                  fill={surfaces.includes('distal') ? '#00A8B5' : '#E6F4F7'}
                  stroke="#0A3D49"
                  strokeWidth="1.5"
                  className="cursor-pointer transition-colors"
                  onClick={() => toggleSurface('distal')}
                />
                {/* Occlusal (Center) */}
                <rect
                  x="30"
                  y="30"
                  width="40"
                  height="40"
                  fill={surfaces.includes('occlusal') ? '#0A3D49' : '#FFFFFF'}
                  stroke="#0A3D49"
                  strokeWidth="1.5"
                  className="cursor-pointer transition-colors"
                  onClick={() => toggleSurface('occlusal')}
                />
                <text x="50" y="24" textAnchor="middle" fontSize="9" fontWeight="700" fill={surfaces.includes('buccal') ? '#fff' : '#0A3D49'} pointerEvents="none">B</text>
                <text x="50" y="84" textAnchor="middle" fontSize="9" fontWeight="700" fill={surfaces.includes('lingual') ? '#fff' : '#0A3D49'} pointerEvents="none">L</text>
                <text x="20" y="53" textAnchor="middle" fontSize="9" fontWeight="700" fill={surfaces.includes('mesial') ? '#fff' : '#0A3D49'} pointerEvents="none">M</text>
                <text x="80" y="53" textAnchor="middle" fontSize="9" fontWeight="700" fill={surfaces.includes('distal') ? '#fff' : '#0A3D49'} pointerEvents="none">D</text>
                <text x="50" y="53" textAnchor="middle" fontSize="10" fontWeight="700" fill={surfaces.includes('occlusal') ? '#fff' : '#0A3D49'} pointerEvents="none">O</text>
              </svg>

              <div className="flex flex-wrap gap-1.5 flex-1">
                {ALL_SURFACES.map((s) => {
                  const active = surfaces.includes(s);
                  return (
                    <button
                      key={s}
                      type="button"
                      onClick={() => toggleSurface(s)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                        active
                          ? 'bg-[#0A3D49] text-white border-[#0A3D49]'
                          : 'bg-[#F8FAFB] text-[#3B5560] border-[#0A3D49]/15 hover:border-[#00A8B5]'
                      }`}
                    >
                      {active && <Check className="w-3 h-3" />}
                      <span>{SURFACE_LABELS[lang][s]}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Diagnosis & Notes */}
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-[#0A3D49] mb-1">
                {lang === 'ar' ? 'التشخيص / الملاحظة السريرية' : lang === 'en' ? 'Diagnosis' : 'Diagnostic clinique'}
              </label>
              <input
                type="text"
                value={diagnosis}
                onChange={(e) => setDiagnosis(e.target.value)}
                placeholder={lang === 'ar' ? 'مثال: تسوس عميق بالسطح الإطباقي' : lang === 'en' ? 'e.g., Moderate occlusal caries' : 'Ex : Carie dentinaire occlusale'}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#0A3D49]/20 bg-[#F8FAFB] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#00A8B5]/35"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0A3D49] mb-1">
                {lang === 'ar' ? 'ملاحظات الطبيب' : lang === 'en' ? 'Clinical notes' : 'Notes cliniques'}
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-[#0A3D49]/20 bg-[#F8FAFB] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#00A8B5]/35"
              />
            </div>
          </div>

          {/* Optional quick treatment registration */}
          <div className="pt-3 border-t border-[#0A3D49]/10">
            <button
              type="button"
              onClick={() => setAddTreatmentToggle((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0891A5] hover:text-[#0A3D49] transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>
                {lang === 'ar'
                  ? 'إضافة علاج مرتبط بهذا السن'
                  : lang === 'en'
                    ? 'Register linked treatment'
                    : 'Enregistrer un acte lié à cette dent'}
              </span>
            </button>

            {addTreatmentToggle && (
              <div className="mt-3 p-3 rounded-lg bg-[#F0F8FA] border border-[#00A8B5]/25 space-y-2.5">
                <select
                  value={trtCategory}
                  onChange={(e) => {
                    const cat = e.target.value as TreatmentCategory;
                    setTrtCategory(cat);
                    setTrtCost(DEFAULT_TREATMENT_PRICES[cat]);
                  }}
                  className="w-full px-2.5 py-1.5 text-xs rounded-md border border-[#0A3D49]/20 bg-white"
                >
                  {ALL_TREATMENT_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {TREATMENT_LABELS[lang][c]} ({formatDZD(DEFAULT_TREATMENT_PRICES[c], lang)})
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={trtDesc}
                  onChange={(e) => setTrtDesc(e.target.value)}
                  placeholder={lang === 'ar' ? 'وصف العلاج' : lang === 'en' ? 'Treatment description' : 'Description de l’acte'}
                  className="w-full px-2.5 py-1.5 text-xs rounded-md border border-[#0A3D49]/20 bg-white"
                />
                <input
                  type="number"
                  min={0}
                  value={trtCost}
                  onChange={(e) => setTrtCost(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 text-xs font-mono rounded-md border border-[#0A3D49]/20 bg-white"
                />
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handleSave}
            className="w-full py-2.5 px-4 rounded-lg bg-[#0A3D49] hover:bg-[#0E5261] text-white text-sm font-semibold transition-colors inline-flex items-center justify-center gap-2"
          >
            <Save className="w-4 h-4" />
            <span>
              {lang === 'ar' ? 'حفظ التغييرات في الملف' : lang === 'en' ? 'Save to patient record' : 'Enregistrer sur le dossier'}
            </span>
          </button>

          {/* Change History */}
          <div className="pt-4 border-t border-[#0A3D49]/10">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#0A3D49] mb-2.5">
              <History className="w-3.5 h-3.5 text-[#00A8B5]" />
              <span>
                {lang === 'ar' ? 'سجل التعديلات السابقة' : lang === 'en' ? 'History of changes' : 'Historique des modifications'}
              </span>
            </div>
            {currentRecord.history.length === 0 ? (
              <p className="text-xs text-[#526C76]">
                {lang === 'ar'
                  ? 'لا توجد تعديلات مسجلة بعد لهذا السن.'
                  : lang === 'en'
                    ? 'No prior changes recorded for this tooth yet.'
                    : 'Aucune modification antérieure enregistrée pour cette dent.'}
              </p>
            ) : (
              <div className="space-y-2 max-h-44 overflow-y-auto pe-1">
                {currentRecord.history.map((h) => (
                  <div key={h.id} className="text-xs p-2.5 rounded-lg bg-[#F8FAFB] border border-[#0A3D49]/10">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#071E26]">
                        {CONDITION_LABELS[lang][h.condition]}
                      </span>
                      <span className="font-mono text-[10px] text-[#526C76]">{h.date}</span>
                    </div>
                    {h.diagnosis && <p className="text-[#3B5560] mt-1">{h.diagnosis}</p>}
                    {h.surfaces.length > 0 && (
                      <p className="text-[10px] font-mono text-[#0891A5] mt-0.5 uppercase">
                        {h.surfaces.join(' · ')}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
};
