import React, { useState, useRef } from 'react';
import {
  motion,
  AnimatePresence,
  useScroll,
  useTransform,
  useMotionValue,
  useSpring,
} from 'framer-motion';
import {
  Phone,
  MapPin,
  Clock,
  MessageCircle,
  Calendar,
  ArrowUpRight,
  ShieldCheck,
  Menu,
  X,
  ChevronDown,
  MoveHorizontal,
  ExternalLink,
  Play,
  Sparkles,
  Scan,
  Award,
} from 'lucide-react';
import { useClinic } from '../store/ClinicContext';
import { UI_COPY } from '../i18n/translations';
import { MEDIA_ASSETS } from '../constants/media';
import { VelvetLogo } from './VelvetLogo';
import { VelvetThreeScene } from './fx/VelvetThreeScene';
import { PublicBookingWizard } from './PublicBookingWizard';
import {
  ScrollProgressBar,
  MagneticButton,
  SpotlightCard,
  ScrollReveal,
} from './fx/LuxuryUI';
import type { TreatmentCategory } from '../types/clinic';

interface PublicWebsiteProps {
  onOpenDoctorDemo: () => void;
  onReplayIntro?: () => void;
}

interface ServiceItem {
  num: string;
  category: TreatmentCategory;
  title: Record<'fr' | 'ar' | 'en', string>;
  summary: Record<'fr' | 'ar' | 'en', string>;
  detail: Record<'fr' | 'ar' | 'en', string>;
}

const SERVICES: ServiceItem[] = [
  {
    num: '01',
    category: 'cosmetic',
    title: { fr: 'Dentisterie esthétique & facettes', ar: 'طب الأسنان التجميلي والعدسات', en: 'Cosmetic dentistry & veneers' },
    summary: { fr: 'Facettes E-max ultrafines et design numérique du sourire.', ar: 'عدسات إي ماكس الرقيقة وتصميم الابتسامة الرقمي.', en: 'Ultra-thin E-max veneers and Digital Smile Design.' },
    detail: {
      fr: 'Simulation photographique et essayage esthétique préalable permettant de valider les proportions, la luminosité et l’harmonie gingivale avant tout acte définitif.',
      ar: 'محاكاة رقمية وتجربة مؤقتة تتيح لك معاينة شكل الابتسامة وتناسقها مع ملامح الوجه قبل التثبيت النهائي.',
      en: 'Mock-up previews allow you to approve tooth proportions, shade translucency, and gingival symmetry prior to final bonding.',
    },
  },
  {
    num: '02',
    category: 'implant',
    title: { fr: 'Implantologie dentaire', ar: 'زراعة الأسنان', en: 'Dental implants' },
    summary: { fr: 'Remplacement fixe et durable par implants titane biocompatibles.', ar: 'تعويض ثابت ودائم بغرسات التيتانيوم المتوافقة حيوياً.', en: 'Fixed, long-term tooth replacement with biocompatible titanium implants.' },
    detail: {
      fr: 'Planification radiographique 3D, chirurgie mini-invasive sous anesthésie locale douce et couronnes zircone parfaitement intégrées.',
      ar: 'تخطيط إشعاعي ثلاثي الأبعاد وجراحة لطيفة دقيقة مع تيجان زيركون متطابقة طبيعياً مع الأسنان المجاورة.',
      en: '3D radiographic planning, minimally invasive placement, and custom zirconia crowns matched seamlessly to adjacent teeth.',
    },
  },
  {
    num: '03',
    category: 'orthodontics',
    title: { fr: 'Orthodontie adulte & ado', ar: 'تقويم الأسنان', en: 'Orthodontics' },
    summary: { fr: 'Aligneurs transparents discrets et attaches esthétiques céramiques.', ar: 'قوالب شفافة وتقويم خزفي تجميلي للبالغين والمراهقين.', en: 'Discreet clear aligners and ceramic aesthetic braces.' },
    detail: {
      fr: 'Correction fonctionnelle et esthétique de l’alignement dentaire avec suivi mensuel numérique pour des résultats prévisibles.',
      ar: 'تصحيح وظيفي وتجميلي لاصطفاف الأسنان مع متابعة رقمية منتظمة لتحقيق نتائج دقيقة.',
      en: 'Functional and aesthetic arch alignment supported by predictable monthly digital progression tracking.',
    },
  },
  {
    num: '04',
    category: 'whitening',
    title: { fr: 'Blanchiment dentaire clinique', ar: 'تبييض الأسنان العلاجي', en: 'Teeth whitening' },
    summary: { fr: 'Éclaircissement sécurisé respectant l’émail et la sensibilité.', ar: 'تفتيح آمن وفعال يحافظ على المينا ويقلل الحساسية.', en: 'Enamel-safe clinical brightening tailored for low sensitivity.' },
    detail: {
      fr: 'Protocole combiné au fauteuil sous protection gingivale et suivi ambulatoire sur mesure pour une luminosité naturelle durable.',
      ar: 'بروتوكول مزدوج في العيادة مع حماية اللثة وقوالب منزلية مخصصة لنتيجة طبيعية تدوم طويلاً.',
      en: 'In-office gingival-protected protocol optionally paired with custom take-home trays for enduring natural brightness.',
    },
  },
  {
    num: '05',
    category: 'root_canal',
    title: { fr: 'Endodontie conservatrice', ar: 'علاج الجذور والأعصاب', en: 'Endodontics' },
    summary: { fr: 'Traitements canalaires précis sous instrumentation mécanisée.', ar: 'علاج دقيق لقنوات الجذور بأحدث الأجهزة الدوارة.', en: 'Precision root canal therapy using rotary instrumentation.' },
    detail: {
      fr: 'Élimination indolore de l’infection pulpaire, désinfection complète et obturation tridimensionnelle pour préserver la dent naturelle.',
      ar: 'إزالة غير مؤلمة للالتهاب وتعقيم شامل مع حشو ثلاثي الأبعاد للحفاظ على السن الطبيعي.',
      en: 'Comfortable disinfection and three-dimensional obturation focused on preserving your natural tooth structure.',
    },
  },
  {
    num: '06',
    category: 'filling',
    title: { fr: 'Restauration & prothèse céramique', ar: 'الترميم والتيجان الخزفية', en: 'Dental restoration & crowns' },
    summary: { fr: 'Composites stratifiés invisibles, inlays et couronnes zircone.', ar: 'حشوات تجميلية خفية وتركيبات خزفية عالية المتانة.', en: 'Invisible layered composites, inlays, and zirconia crowns.' },
    detail: {
      fr: 'Reconstruction biomimétique respectant la teinte naturelle, la morphologie occlusale et la longévité mécanique.',
      ar: 'إعادة بناء تحاكي بنية السن الطبيعية بدقة لونية وإطباقية ممتازة.',
      en: 'Biomimetic restoration balancing natural translucency, occlusal comfort, and lasting strength.',
    },
  },
  {
    num: '07',
    category: 'cleaning',
    title: { fr: 'Dentisterie pédiatrique & prévention', ar: 'طب أسنان الأطفال والوقاية', en: 'Pediatric dentistry & prevention' },
    summary: { fr: 'Approche douce pour enfants, scellement des sillons et détartrage.', ar: 'رعاية لطيفة للأطفال، سد الشقوق والتنظيف الوقائي.', en: 'Gentle pediatric care, fissure sealants, and prophylaxis.' },
    detail: {
      fr: 'Accueil rassurant pour instaurer des habitudes d’hygiène positives dès le plus jeune âge sans appréhension.',
      ar: 'بيئة ودودة ومطمئنة لبناء عادات صحية سليمة لدى الأطفال دون خوف.',
      en: 'Calm, encouraging visits designed to build lifelong oral hygiene confidence from an early age.',
    },
  },
];

export const PublicWebsite: React.FC<PublicWebsiteProps> = ({
  onOpenDoctorDemo,
  onReplayIntro,
}) => {
  const { lang, setLang, store } = useClinic();
  const copy = UI_COPY[lang];
  const isAr = lang === 'ar';
  const heroRef = useRef<HTMLElement | null>(null);
  const { scrollYProgress: heroScroll } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const bgParallaxY = useTransform(heroScroll, [0, 1], ['0%', '22%']);
  const bgScale = useTransform(heroScroll, [0, 1], [1.02, 1.1]);
  const stageParallaxY = useTransform(heroScroll, [0, 1], ['0%', '-10%']);

  // Interactive cursor depth parallax for the 3D orbital stage
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const smoothX = useSpring(mouseX, { stiffness: 120, damping: 20 });
  const smoothY = useSpring(mouseY, { stiffness: 120, damping: 20 });
  const stageRotateY = useTransform(smoothX, [-1, 1], [-10, 10]);
  const stageRotateX = useTransform(smoothY, [-1, 1], [8, -8]);
  const badgeShiftX = useTransform(smoothX, [-1, 1], [-14, 14]);
  const badgeShiftY = useTransform(smoothY, [-1, 1], [-10, 10]);
  const badgeInvShiftX = useTransform(smoothX, [-1, 1], [12, -12]);
  const badgeInvShiftY = useTransform(smoothY, [-1, 1], [9, -9]);

  const handleHeroPointerMove = (e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    mouseX.set(nx);
    mouseY.set(ny);
  };

  const handleHeroPointerLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  const marqueeItems =
    lang === 'ar'
      ? [
          'تصميم الابتسامة الرقمي 3D',
          'زراعة الأسنان الموجهة',
          'عدسات إي ماكس التجميلية',
          'التقويم الشفاف',
          'البصمة الضوئية ثلاثية الأبعاد',
          'التعقيم الطبي الفئة B',
          'تيارت · الجزائر',
        ]
      : lang === 'en'
        ? [
            '3D Digital Smile Design',
            'Guided Implantology',
            'Ultra-Thin E-max Veneers',
            'Invisible Clear Aligners',
            '38 µm Optical Scanning',
            'ISO Class B Sterilization',
            'Tiaret · Algeria',
          ]
        : [
            'Digital Smile Design 3D',
            'Implantologie guidée',
            'Facettes E-max ultrafines',
            'Aligneurs transparents',
            'Empreinte optique 38 µm',
            'Stérilisation Classe B',
            'Tiaret · Algérie',
          ];

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [expandedService, setExpandedService] = useState<string>('01');
  const [sliderPos, setSliderPos] = useState(50);
  const [bookingType, setBookingType] = useState<TreatmentCategory>('consultation');

  const handleBookService = (cat: TreatmentCategory) => {
    setBookingType(cat);
    document.getElementById('booking')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#F8FAFB] text-[#0A2530] overflow-x-clip">
      <ScrollProgressBar />
      {/* Top Bar — Clean 3-Zone Contract */}
      <header className="sticky top-0 z-40 bg-white/82 backdrop-blur-xl border-b border-[#0A3D49]/10">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-6">
          {/* Zone 1: Brand mark */}
          <a href="#top" className="flex items-center gap-3 whitespace-nowrap shrink-0">
            <VelvetLogo size="xs" interactive={false} showShadow={false} />
            <span className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[#071E26] whitespace-nowrap">
              Velvet Dental Clinic
            </span>
          </a>

          {/* Zone 2: 4 concise single-line links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#526C76]">
            <a href="#clinic" className="hover:text-[#0A3D49] transition-colors whitespace-nowrap shrink-0">
              {copy.navClinic}
            </a>
            <a href="#services" className="hover:text-[#0A3D49] transition-colors whitespace-nowrap shrink-0">
              {copy.navServices}
            </a>
            <a href="#gallery" className="hover:text-[#0A3D49] transition-colors whitespace-nowrap shrink-0">
              {copy.navGallery}
            </a>
            <a href="#contact" className="hover:text-[#0A3D49] transition-colors whitespace-nowrap shrink-0">
              {copy.navContact}
            </a>
          </nav>

          {/* Zone 3: 1 primary action (+ mobile menu toggle) */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={onOpenDoctorDemo}
              className="px-4 py-2 rounded-lg bg-[#0A3D49] hover:bg-[#0E5261] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              {copy.navDoctorDemo}
            </button>
            <button
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="md:hidden p-2 rounded-lg text-[#0A3D49] hover:bg-[#E6F4F7]"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-white border-t border-[#0A3D49]/10 px-6 py-4 space-y-3">
            {[
              { href: '#clinic', label: copy.navClinic },
              { href: '#services', label: copy.navServices },
              { href: '#gallery', label: copy.navGallery },
              { href: '#booking', label: copy.heroPrimaryCta },
              { href: '#contact', label: copy.navContact },
            ].map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className="block py-1.5 text-sm font-medium text-[#0A2530]"
              >
                {item.label}
              </a>
            ))}
            <div className="pt-3 border-t border-[#0A3D49]/10 flex items-center gap-2">
              {(['fr', 'ar', 'en'] as const).map((code) => (
                <button
                  key={code}
                  onClick={() => {
                    setLang(code);
                    setMobileMenuOpen(false);
                  }}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md ${
                    lang === code ? 'bg-[#0A3D49] text-white' : 'bg-[#E6F4F7] text-[#0A3D49]'
                  }`}
                >
                  {code === 'ar' ? 'العربية' : code.toUpperCase()}
                </button>
              ))}
            </div>
          </div>
        )}
      </header>

      {/* 1. CINEMATIC HERO SECTION WITH LIVE THREE.JS 3D DEPTH & ORBITAL STAGE */}
      <section
        ref={heroRef}
        id="top"
        onMouseMove={handleHeroPointerMove}
        onMouseLeave={handleHeroPointerLeave}
        className="relative bg-[#041318] text-white overflow-hidden"
      >
        {/* Parallax Architectural Backdrop */}
        <motion.div
          style={{ y: bgParallaxY, scale: bgScale }}
          className="absolute inset-0 will-change-transform"
        >
          <img
            src={MEDIA_ASSETS.heroClinic}
            alt="Velvet Dental Clinic Tiaret sanctuary"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center opacity-40"
          />
        </motion.div>

        {/* Dual Volumetric Aurora Glows */}
        <div
          aria-hidden="true"
          className="velvet-aurora pointer-events-none absolute -top-36 -end-32 w-[680px] h-[680px] rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(0,168,181,0.38) 0%, rgba(198,169,114,0.16) 40%, transparent 72%)',
          }}
        />
        <div
          aria-hidden="true"
          className="velvet-aurora pointer-events-none absolute -bottom-44 -start-32 w-[560px] h-[560px] rounded-full opacity-55"
          style={{
            background:
              'radial-gradient(circle, rgba(8,145,165,0.3) 0%, rgba(4,19,24,0) 70%)',
            animationDelay: '-7s',
          }}
        />

        {/* Subtle Architectural Grid Overlay */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(217,190,134,0.7) 1px, transparent 1px), linear-gradient(to bottom, rgba(217,190,134,0.7) 1px, transparent 1px)',
            backgroundSize: '72px 72px',
          }}
        />

        {/* Contrast Gradient Scrim */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: isAr
              ? 'linear-gradient(270deg, rgba(4,19,24,0.92) 0%, rgba(10,61,73,0.68) 54%, rgba(4,19,24,0.46) 100%)'
              : 'linear-gradient(90deg, rgba(4,19,24,0.92) 0%, rgba(10,61,73,0.68) 54%, rgba(4,19,24,0.46) 100%)',
          }}
        />

        {/* Live Interactive Three.js WebGL Orbital Sculpture & Particles */}
        <VelvetThreeScene intensity="hero" />

        <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 pt-10 pb-20 sm:pt-14 sm:pb-24">
          {/* Kicker + Replay 3D Intro + Language Switcher Row */}
          <div className="flex flex-wrap items-center justify-between gap-4 mb-10 sm:mb-14">
            <div className="flex items-center gap-3">
              <span className="h-px w-8 bg-[#C6A972]" />
              <span className="text-xs sm:text-sm tracking-[0.16em] uppercase text-[#D9BE86] font-medium">
                {copy.heroKicker}
              </span>
            </div>
            <div className="flex items-center gap-2.5">
              {onReplayIntro && (
                <button
                  type="button"
                  onClick={onReplayIntro}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#071E26]/85 hover:bg-[#0A3D49] border border-[#C6A972]/40 text-[#D9BE86] text-xs font-medium transition-colors whitespace-nowrap"
                >
                  <Play className="w-3 h-3 fill-current" />
                  <span>
                    {lang === 'ar'
                      ? 'إعادة المقدمة 3D'
                      : lang === 'en'
                        ? 'Replay 3D Intro'
                        : 'Revoir l’intro 3D'}
                  </span>
                </button>
              )}
              <div className="hidden sm:flex items-center gap-1 p-1 rounded-lg bg-[#071E26]/85 border border-white/15">
                {(['fr', 'ar', 'en'] as const).map((code) => (
                  <button
                    key={code}
                    onClick={() => setLang(code)}
                    className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      lang === code ? 'bg-white text-[#071E26]' : 'text-white/80 hover:text-white'
                    }`}
                  >
                    {code === 'ar' ? 'العربية' : code === 'fr' ? 'FR' : 'EN'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid lg:grid-cols-12 gap-12 lg:gap-10 items-center">
            <motion.div
              initial={{ opacity: 0, y: 28 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-7"
            >
              <h1 className="font-display text-[clamp(2.75rem,5.4vw,4.9rem)] font-semibold leading-[1.03] text-balance tracking-tight velvet-gradient-text drop-shadow-[0_10px_30px_rgba(0,0,0,0.4)]">
                {copy.heroTitle}
              </h1>
              <p className="mt-6 text-base sm:text-lg text-white/85 leading-relaxed max-w-xl">
                {copy.heroSubtitle}
              </p>

              <div className="mt-9 flex flex-wrap items-center gap-4">
                <MagneticButton
                  href="#booking"
                  className="inline-flex items-center gap-2 px-7 py-3.5 rounded-lg bg-[#00A8B5] hover:bg-[#0891A5] text-white text-sm font-semibold transition-colors shadow-[0_16px_40px_-10px_rgba(0,168,181,0.75)] whitespace-nowrap"
                >
                  <Calendar className="w-4 h-4" />
                  <span>{copy.heroPrimaryCta}</span>
                </MagneticButton>
                <MagneticButton
                  onClick={onOpenDoctorDemo}
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-lg bg-[#071E26]/88 hover:bg-[#0A3D49] border border-[#C6A972]/50 text-white text-sm font-medium transition-colors whitespace-nowrap"
                >
                  <span>{copy.heroSecondaryCta}</span>
                  <ArrowUpRight className="w-4 h-4 text-[#D9BE86]" />
                </MagneticButton>
              </div>
            </motion.div>

            {/* Right Interactive 3D Gyroscopic Orbital Stage */}
            <motion.div
              initial={{ opacity: 0, scale: 0.86 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 1.0, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
              style={{ y: stageParallaxY, perspective: 1200 }}
              className="hidden lg:flex lg:col-span-5 flex-col items-center justify-center relative py-6"
            >
              <motion.div
                style={{
                  rotateY: stageRotateY,
                  rotateX: stageRotateX,
                  transformStyle: 'preserve-3d',
                }}
                className="relative w-[360px] h-[360px] flex items-center justify-center"
              >
                {/* Outer Champagne Gyroscopic Precision Ring */}
                <div
                  aria-hidden="true"
                  className="velvet-orbit-1 pointer-events-none absolute w-[348px] h-[348px] rounded-full border border-dashed border-[#C6A972]/55 shadow-[0_0_40px_rgba(198,169,114,0.22)]"
                />
                {/* Inner Turquoise Luminous Gyroscopic Ring */}
                <div
                  aria-hidden="true"
                  className="velvet-orbit-2 pointer-events-none absolute w-[286px] h-[286px] rounded-full border-t-2 border-b-2 border-[#00D2E0]/80 border-x border-[#00A8B5]/20 shadow-[0_0_50px_rgba(0,168,181,0.35)]"
                />

                {/* Soft Volumetric Core Halo */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute w-64 h-64 rounded-full"
                  style={{
                    background:
                      'radial-gradient(circle, rgba(0,168,181,0.36) 0%, rgba(198,169,114,0.14) 45%, transparent 72%)',
                  }}
                />

                {/* Levitating Official Emblem with Periodic Light Sweep */}
                <div className="velvet-float relative z-10 p-3.5 rounded-full bg-[#041318]/80 border border-[#C6A972]/45 shadow-[0_28px_80px_-14px_rgba(0,168,181,0.68)]">
                  <div className="relative rounded-full overflow-hidden velvet-auto-sheen">
                    <VelvetLogo
                      size="xl"
                      interactive
                      className="!w-52 !h-52 ring-2 ring-[#C6A972]/45"
                    />
                  </div>
                </div>

                {/* Floating Depth Badge 1 — 3D DSD Planning */}
                <motion.div
                  style={{ x: badgeShiftX, y: badgeShiftY, transform: 'translateZ(48px)' }}
                  className="absolute top-3 -start-5 z-20 flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#041318]/90 border border-[#00A8B5]/45 shadow-[0_18px_40px_-12px_rgba(0,0,0,0.65)]"
                >
                  <div className="w-8 h-8 rounded-lg bg-[#00A8B5]/20 text-[#7DE8F2] flex items-center justify-center">
                    <Scan className="w-4 h-4" />
                  </div>
                  <div className="text-start">
                    <div className="text-[11px] font-semibold text-white leading-tight">
                      {lang === 'ar' ? 'تخطيط DSD 3D' : '3D DSD Planning'}
                    </div>
                    <div className="text-[10px] font-mono text-[#7DE8F2]">38 µm</div>
                  </div>
                </motion.div>

                {/* Floating Depth Badge 2 — ISO Class B */}
                <motion.div
                  style={{ x: badgeInvShiftX, y: badgeInvShiftY, transform: 'translateZ(56px)' }}
                  className="absolute bottom-6 -end-6 z-20 flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#041318]/90 border border-[#C6A972]/45 shadow-[0_18px_40px_-12px_rgba(0,0,0,0.65)]"
                >
                  <div className="w-8 h-8 rounded-lg bg-[#C6A972]/20 text-[#D9BE86] flex items-center justify-center">
                    <Award className="w-4 h-4" />
                  </div>
                  <div className="text-start">
                    <div className="text-[11px] font-semibold text-white leading-tight">
                      {lang === 'ar' ? 'تعقيم فئة B' : 'ISO Class B'}
                    </div>
                    <div className="text-[10px] font-mono text-[#D9BE86]">100% Traced</div>
                  </div>
                </motion.div>

                {/* Floating Depth Badge 3 — Signature Location */}
                <motion.div
                  style={{ x: badgeShiftX, y: badgeInvShiftY, transform: 'translateZ(36px)' }}
                  className="absolute -bottom-3 start-10 z-20 flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#071E26]/92 border border-white/20 text-[10px] tracking-[0.18em] uppercase text-[#D9BE86] shadow-lg"
                >
                  <Sparkles className="w-3 h-3 text-[#00D2E0]" />
                  <span>Tiaret · Algeria</span>
                </motion.div>
              </motion.div>
            </motion.div>
          </div>

          {/* Animated Scroll Cue */}
          <motion.a
            href="#clinic"
            aria-label="Scroll to clinic section"
            animate={{ y: [0, 6, 0] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
            className="hidden sm:inline-flex items-center gap-2 mt-12 text-[11px] uppercase tracking-[0.22em] text-white/55 hover:text-[#D9BE86] transition-colors"
          >
            <ChevronDown className="w-4 h-4" />
            <span>{lang === 'ar' ? 'اكتشف العيادة' : lang === 'en' ? 'Explore' : 'Découvrir'}</span>
          </motion.a>
        </div>
      </section>

      {/* Sleek Animated Marquee Ticker Ribbon */}
      <div className="bg-[#071E26] border-y border-[#C6A972]/25 py-3.5 overflow-hidden select-none" dir="ltr">
        <div className="velvet-marquee-track items-center gap-10">
          {[...marqueeItems, ...marqueeItems].map((label, idx) => (
            <div key={idx} className="flex items-center gap-10 whitespace-nowrap">
              <span className="text-xs sm:text-[13px] font-medium tracking-[0.16em] uppercase text-white/85">
                {label}
              </span>
              <span className="w-1.5 h-1.5 rotate-45 bg-[#C6A972] shrink-0" />
            </div>
          ))}
        </div>
      </div>

      {/* 4-Column Full-Width Editorial Strip */}
      <section className="bg-white border-b border-[#0A3D49]/10">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-x divide-[#0A3D49]/10 rtl:divide-x-reverse">
          {[
            { value: copy.heroStatYears, label: copy.heroStatYearsLabel },
            { value: copy.heroStatTech, label: copy.heroStatTechLabel },
            { value: copy.heroStatCare, label: copy.heroStatCareLabel },
            { value: copy.heroStatLang, label: copy.heroStatLangLabel },
          ].map((stat, idx) => (
            <SpotlightCard key={idx} className="py-6 px-4 sm:px-6 text-center lg:text-start">
              <div className="font-display text-2xl sm:text-3xl font-semibold text-[#0A3D49] tabular-nums">
                {stat.value}
              </div>
              <div className="text-xs text-[#526C76] mt-1">{stat.label}</div>
            </SpotlightCard>
          ))}
        </div>
      </section>

      {/* 2. DOCTOR PROFILE */}
      <section id="clinic" className="max-w-7xl mx-auto px-5 sm:px-8 py-20 sm:py-24">
        <ScrollReveal>
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-14 items-stretch">
            <div className="lg:col-span-5">
              <div className="group relative h-[440px] lg:h-full rounded-2xl overflow-hidden border border-[#0A3D49]/12 bg-[#E6F4F7] shadow-[0_24px_60px_-28px_rgba(10,61,73,0.45)]">
                <img
                  src={MEDIA_ASSETS.doctorPortrait}
                  alt="Dr. Kacem Boubakeur — Velvet Dental Clinic"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-[50%_18%] transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#071E26]/92 via-[#071E26]/40 to-transparent p-6 text-white">
                  <p className="font-display text-2xl font-semibold">Dr. Kacem Boubakeur</p>
                  <p className="text-xs text-[#C6A972] mt-1">Tiaret, Algérie</p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 flex flex-col justify-center">
              <p className="text-xs uppercase tracking-[0.2em] text-[#0891A5] font-semibold mb-3">
                {copy.doctorEyebrow}
              </p>
              <h2 className="font-display text-3xl sm:text-5xl font-semibold text-[#071E26] leading-tight text-balance">
                {copy.doctorTitle}
              </h2>
              <p className="text-sm font-medium text-[#C6A972] mt-2">{copy.doctorRole}</p>

              <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-[#3B5560] max-w-2xl">
                <p>{copy.doctorBio1}</p>
                <p>{copy.doctorBio2}</p>
              </div>

              <div className="mt-8 pt-7 border-t border-[#0A3D49]/12 grid sm:grid-cols-3 gap-4">
                {[copy.doctorCred1, copy.doctorCred2, copy.doctorCred3].map((item, idx) => (
                  <SpotlightCard
                    key={idx}
                    className="p-4 rounded-xl bg-white border border-[#0A3D49]/10 hover:border-[#00A8B5]/40 transition-colors"
                  >
                    <div className="text-xs font-mono text-[#00A8B5]">0{idx + 1}</div>
                    <p className="text-sm font-medium text-[#071E26] leading-snug mt-1.5">{item}</p>
                  </SpotlightCard>
                ))}
              </div>
            </div>
          </div>
        </ScrollReveal>
      </section>

      {/* 3. ABOUT THE CLINIC & DIGITAL SUITE */}
      <section className="bg-[#071E26] text-white py-20 sm:py-24 relative overflow-hidden">
        <div
          aria-hidden="true"
          className="velvet-aurora pointer-events-none absolute -bottom-28 -start-28 w-[520px] h-[520px] rounded-full opacity-45"
          style={{
            background:
              'radial-gradient(circle, rgba(0,168,181,0.28) 0%, rgba(198,169,114,0.12) 45%, transparent 72%)',
          }}
        />
        <ScrollReveal className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 grid lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-5">
            <h2 className="font-display text-3xl sm:text-4xl font-semibold leading-tight text-balance">
              {copy.aboutTitle}
            </h2>
            <p className="mt-4 text-sm sm:text-base text-white/75 leading-relaxed">
              {copy.aboutSubtitle}
            </p>
            <div className="mt-8 space-y-4 text-sm">
              {[
                {
                  title: lang === 'ar' ? 'التصوير الرقمي بدون طبعات مزعجة' : lang === 'en' ? 'Impression-free digital scanning' : 'Empreinte optique 3D sans pâte',
                  desc: lang === 'ar' ? 'دقة ميكرونية للتيجان والعدسات والتقويم.' : lang === 'en' ? 'Micron precision for crowns, veneers, and aligners.' : 'Précision micrométrique pour couronnes, facettes et aligneurs.',
                },
                {
                  title: lang === 'ar' ? 'ملف طبي رقمي متكامل' : lang === 'en' ? 'Unified digital clinical chart' : 'Dossier médical & odontogramme photo',
                  desc: lang === 'ar' ? 'تتبع كل سن وعلاج مع شفافية تامة.' : lang === 'en' ? 'Track every tooth and treatment with complete clarity.' : 'Suivi photographique dent par dent intégré au cabinet.',
                },
                {
                  title: lang === 'ar' ? 'سلسلة تعقيم صارمة' : lang === 'en' ? 'Hospital-grade sterilization' : 'Chaîne de stérilisation tracée',
                  desc: lang === 'ar' ? 'تعقيم فئة B لكل أداة قبل كل مريض.' : lang === 'en' ? 'Class B autoclave cycle logged for every visit.' : 'Cycles autoclave classe B contrôlés avant chaque patient.',
                },
              ].map((item, idx) => (
                <div key={idx} className="pb-4 border-b border-white/10 last:border-b-0">
                  <div className="font-semibold text-white">{item.title}</div>
                  <div className="text-white/70 mt-1 text-xs sm:text-sm">{item.desc}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7 relative">
            <div className="group relative rounded-2xl overflow-hidden border border-[#C6A972]/30 bg-[#0A3D49]/30 aspect-[4/3] shadow-[0_34px_90px_-30px_rgba(0,168,181,0.48)]">
              <img
                src={MEDIA_ASSETS.suiteTech}
                alt="Velvet Dental Clinic digital operatory suite"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#041318]/75 via-transparent to-transparent pointer-events-none" />
              {/* Subtle Corner Technical Telemetry Badges */}
              <div className="absolute top-4 start-4 px-3.5 py-2 rounded-xl bg-[#041318]/86 border border-[#00A8B5]/45 text-white shadow-lg">
                <div className="text-[10px] uppercase tracking-[0.14em] text-[#7DE8F2]">
                  {lang === 'ar' ? 'دقة المسح الضوئي' : 'Optical Accuracy'}
                </div>
                <div className="font-mono text-sm font-bold tabular-nums mt-0.5">38 µm</div>
              </div>
              <div className="absolute bottom-4 end-4 px-3.5 py-2 rounded-xl bg-[#041318]/86 border border-[#C6A972]/45 text-white shadow-lg">
                <div className="text-[10px] uppercase tracking-[0.14em] text-[#D9BE86]">
                  {lang === 'ar' ? 'سلسلة التعقيم' : 'Autoclave Cycle'}
                </div>
                <div className="font-mono text-sm font-bold mt-0.5">Class B · ISO</div>
              </div>
            </div>
          </div>
        </ScrollReveal>
      </section>

      {/* 4. TREATMENTS & SERVICES */}
      <section id="services" className="max-w-7xl mx-auto px-5 sm:px-8 py-20 sm:py-24">
        <ScrollReveal>
          <div className="max-w-2xl mb-12">
            <h2 className="font-display text-3xl sm:text-5xl font-semibold text-[#071E26] text-balance">
              {copy.servicesTitle}
            </h2>
            <p className="mt-3 text-base text-[#526C76] leading-relaxed">{copy.servicesSubtitle}</p>
          </div>

          <div className="divide-y divide-[#0A3D49]/12 border-y border-[#0A3D49]/12">
            {SERVICES.map((srv) => {
              const isOpen = expandedService === srv.num;
              return (
                <div
                  key={srv.num}
                  className={`py-5 sm:py-6 px-3 sm:px-4 -mx-3 sm:-mx-4 rounded-xl transition-colors ${
                    isOpen ? 'bg-[#F0F8FA]/80 border-s-2 border-[#00A8B5]' : 'hover:bg-[#F8FAFB]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setExpandedService(isOpen ? '' : srv.num)}
                    className="w-full flex items-start sm:items-center justify-between gap-4 text-start group"
                  >
                    <div className="flex items-baseline gap-4 sm:gap-8">
                      <span
                        className={`font-mono text-xs shrink-0 transition-colors ${
                          isOpen ? 'text-[#00A8B5] font-bold' : 'text-[#526C76]'
                        }`}
                      >
                        {srv.num}
                      </span>
                      <div>
                        <h3
                          className={`text-lg sm:text-xl font-semibold transition-colors ${
                            isOpen
                              ? 'text-[#0A3D49]'
                              : 'text-[#071E26] group-hover:text-[#0891A5]'
                          }`}
                        >
                          {srv.title[lang]}
                        </h3>
                        <p className="text-sm text-[#526C76] mt-1">{srv.summary[lang]}</p>
                      </div>
                    </div>
                    <ChevronDown
                      className={`w-5 h-5 text-[#0A3D49] shrink-0 transition-transform duration-300 mt-1 sm:mt-0 ${
                        isOpen ? 'rotate-180 text-[#00A8B5]' : ''
                      }`}
                    />
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        key="detail"
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                        className="overflow-hidden"
                      >
                        <div className="pt-4 ps-9 sm:ps-14 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                          <p className="text-sm text-[#3B5560] leading-relaxed max-w-2xl">
                            {srv.detail[lang]}
                          </p>
                          <button
                            type="button"
                            onClick={() => handleBookService(srv.category)}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0A3D49] hover:bg-[#00A8B5] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                          >
                            <span>{copy.heroPrimaryCta}</span>
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </ScrollReveal>
      </section>

      {/* 5. CLINICAL GALLERY & BEFORE/AFTER INTERACTIVE SLIDER */}
      <section id="gallery" className="bg-[#F0F8FA] border-y border-[#0A3D49]/10 py-20 sm:py-24">
        <ScrollReveal className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div className="max-w-2xl">
              <h2 className="font-display text-3xl sm:text-5xl font-semibold text-[#071E26] text-balance">
                {copy.galleryTitle}
              </h2>
              <p className="mt-3 text-base text-[#526C76]">{copy.gallerySubtitle}</p>
            </div>
            <span className="text-xs text-[#0A3D49] font-medium whitespace-nowrap">
              {copy.demoImageNotice}
            </span>
          </div>

          <div className="grid lg:grid-cols-12 gap-8 items-stretch">
            {/* Interactive Before/After Comparison Slider */}
            <div className="lg:col-span-7 flex flex-col">
              <div className="relative rounded-2xl overflow-hidden border border-[#0A3D49]/12 bg-[#071E26] aspect-[4/3] select-none shadow-[0_24px_60px_-28px_rgba(10,61,73,0.4)]">
                {/* After base image */}
                <img
                  src={MEDIA_ASSETS.smileAfter}
                  alt="Demonstration smile after cosmetic treatment"
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 w-full h-full object-cover"
                  draggable={false}
                />
                {/* Before clipped overlay */}
                <div
                  className="absolute inset-0 overflow-hidden"
                  style={{ clipPath: `inset(0 ${100 - sliderPos}% 0 0)` }}
                >
                  <img
                    src={MEDIA_ASSETS.smileBefore}
                    alt="Demonstration smile before cosmetic treatment"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                    draggable={false}
                  />
                </div>

                {/* Vertical divider handle */}
                <div
                  className="absolute inset-y-0 w-0.5 bg-white shadow-[0_0_16px_rgba(0,168,181,0.8)] pointer-events-none"
                  style={{ left: `${sliderPos}%` }}
                >
                  <div className="relative top-1/2 -translate-x-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white text-[#0A3D49] ring-4 ring-[#00A8B5]/35 shadow-[0_10px_28px_rgba(0,0,0,0.45)] flex items-center justify-center overflow-hidden velvet-auto-sheen">
                    <MoveHorizontal className="relative z-10 w-4 h-4" />
                  </div>
                </div>

                {/* Clear Labels */}
                <span className="absolute top-4 left-4 text-xs font-semibold text-white bg-[#071E26]/75 backdrop-blur-sm px-3 py-1 rounded">
                  {copy.beforeLabel}
                </span>
                <span className="absolute top-4 right-4 text-xs font-semibold text-white bg-[#00A8B5]/90 backdrop-blur-sm px-3 py-1 rounded">
                  {copy.afterLabel}
                </span>

                {/* Accessible Range Input */}
                <input
                  type="range"
                  min={5}
                  max={95}
                  value={sliderPos}
                  onChange={(e) => setSliderPos(Number(e.target.value))}
                  aria-label="Compare before and after demonstration images"
                  className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize"
                />
              </div>
              <div className="flex items-center justify-between mt-3 text-xs text-[#526C76]">
                <span>{copy.slideHint}</span>
                <span>{copy.demoImageNotice}</span>
              </div>
            </div>

            {/* Secondary Clinical Visuals */}
            <div className="lg:col-span-5 grid grid-cols-1 gap-6">
              <SpotlightCard className="rounded-2xl border border-[#0A3D49]/12 bg-white hover:border-[#00A8B5]/40 transition-colors">
                <div className="aspect-[16/10] overflow-hidden">
                  <img
                    src={MEDIA_ASSETS.heroClinic}
                    alt="Treatment lounge"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover hover:scale-[1.03] transition-transform duration-500"
                  />
                </div>
                <div className="p-4 flex items-center justify-between text-xs">
                  <span className="font-medium text-[#071E26]">
                    {lang === 'ar' ? 'جناح العلاج الرئيسي' : lang === 'en' ? 'Primary operatory suite' : 'Cabinet principal de soins'}
                  </span>
                  <span className="text-[#526C76]">Tiaret</span>
                </div>
              </SpotlightCard>

              <SpotlightCard className="rounded-2xl border border-[#0A3D49]/12 bg-white hover:border-[#00A8B5]/40 transition-colors">
                <div className="aspect-[16/10] overflow-hidden">
                  <img
                    src={MEDIA_ASSETS.suiteTech}
                    alt="Digital 3D intraoral scanning"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover hover:scale-[1.03] transition-transform duration-500"
                  />
                </div>
                <div className="p-4 flex items-center justify-between text-xs">
                  <span className="font-medium text-[#071E26]">
                    {lang === 'ar' ? 'وحدة البصمة الرقمية ثلاثية الأبعاد' : lang === 'en' ? '3D optical scanning station' : 'Station d’empreinte optique 3D'}
                  </span>
                  <span className="text-[#526C76]">Velvet Tech</span>
                </div>
              </SpotlightCard>
            </div>
          </div>
        </ScrollReveal>
      </section>

      {/* 6. APPOINTMENT BOOKING */}
      <section id="booking" className="max-w-7xl mx-auto px-5 sm:px-8 py-20 sm:py-24">
        <ScrollReveal className="grid lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-5">
            <h2 className="font-display text-3xl sm:text-5xl font-semibold text-[#071E26] text-balance">
              {copy.bookingTitle}
            </h2>
            <p className="mt-4 text-sm sm:text-base text-[#526C76] leading-relaxed">
              {copy.bookingSubtitle}
            </p>
            <div className="mt-8 space-y-3 text-sm text-[#3B5560]">
              <div className="flex items-center gap-3">
                <ShieldCheck className="w-4 h-4 text-[#00A8B5] shrink-0" />
                <span>
                  {lang === 'ar' ? 'تأكيد سريع من أمانة العيادة' : lang === 'en' ? 'Rapid confirmation from our reception' : 'Confirmation rapide par le secrétariat'}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <Clock className="w-4 h-4 text-[#00A8B5] shrink-0" />
                <span>{store.settings.hours}</span>
              </div>
              <div className="flex items-center gap-3">
                <Phone className="w-4 h-4 text-[#00A8B5] shrink-0" />
                <span className="font-mono tabular-nums" dir="ltr">
                  {store.settings.phone}
                </span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <PublicBookingWizard
              initialService={bookingType}
              onOpenDoctorDemo={onOpenDoctorDemo}
            />
          </div>
        </ScrollReveal>
      </section>

      {/* 7. CONTACT, MAP & WHATSAPP */}
      <section id="contact" className="bg-white border-t border-[#0A3D49]/10 py-16 sm:py-20">
        <ScrollReveal className="max-w-7xl mx-auto px-5 sm:px-8 grid lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-5 flex flex-col justify-between space-y-6">
            <div>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#071E26]">
                {copy.contactTitle}
              </h2>
              <div className="mt-6 space-y-4 text-sm">
                <div className="flex items-start gap-3">
                  <MapPin className="w-4 h-4 text-[#00A8B5] shrink-0 mt-1" />
                  <div>
                    <div className="font-medium text-[#071E26]">{copy.addressLabel}</div>
                    <div className="text-[#526C76] mt-0.5">{store.settings.address}</div>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Clock className="w-4 h-4 text-[#00A8B5] shrink-0 mt-1" />
                  <div>
                    <div className="font-medium text-[#071E26]">{copy.hoursLabel}</div>
                    <div className="text-[#526C76] mt-0.5">{store.settings.hours}</div>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Phone className="w-4 h-4 text-[#00A8B5] shrink-0 mt-1" />
                  <div className="font-mono text-[#071E26] tabular-nums" dir="ltr">
                    {store.settings.phone}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <MagneticButton
                href={`https://wa.me/${store.settings.whatsapp.replace(/\D/g, '')}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#0A3D49] hover:bg-[#0E5261] text-white text-sm font-semibold transition-colors whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4 text-[#00A8B5]" />
                <span>{copy.whatsappCta}</span>
              </MagneticButton>
              <MagneticButton
                onClick={onOpenDoctorDemo}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-[#0A3D49]/20 text-[#0A3D49] hover:bg-[#F0F8FA] text-sm font-medium transition-colors whitespace-nowrap"
              >
                <span>{copy.navDoctorDemo}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </MagneticButton>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="rounded-2xl overflow-hidden border border-[#0A3D49]/12 bg-[#E6F4F7] h-[340px] relative shadow-[0_20px_50px_-28px_rgba(10,61,73,0.3)]">
              <iframe
                title="Velvet Dental Clinic — Tiaret, Algeria"
                src="https://www.openstreetmap.org/export/embed.html?bbox=1.298%2C35.356%2C1.345%2C35.388&layer=mapnik&marker=35.3710%2C1.3170"
                className="w-full h-full border-0"
                loading="lazy"
              />
            </div>
          </div>
        </ScrollReveal>
      </section>

      {/* 8. FOOTER */}
      <footer className="bg-[#071E26] text-white/80 py-12">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
          <div className="flex items-center gap-4">
            <VelvetLogo size="sm" interactive showShadow={false} />
            <div>
              <div className="font-display text-xl font-semibold text-white">Velvet Dental Clinic</div>
              <div className="text-xs text-white/65 mt-0.5">{copy.footerTagline}</div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs">
            {onReplayIntro && (
              <button
                type="button"
                onClick={onReplayIntro}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white/10 hover:bg-white/18 text-[#D9BE86] font-medium transition-colors"
              >
                <Play className="w-3 h-3 fill-current" />
                <span>{lang === 'ar' ? 'إعادة المقدمة' : lang === 'en' ? 'Replay intro' : 'Revoir l’intro'}</span>
              </button>
            )}
            <div className="flex items-center gap-1 p-1 rounded-lg bg-white/10">
              {(['fr', 'ar', 'en'] as const).map((code) => (
                <button
                  key={code}
                  onClick={() => setLang(code)}
                  className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                    lang === code ? 'bg-white text-[#071E26]' : 'text-white/75 hover:text-white'
                  }`}
                >
                  {code === 'ar' ? 'العربية' : code.toUpperCase()}
                </button>
              ))}
            </div>
            <span className="text-white/40">|</span>
            <span>© 2026 Velvet Dental Clinic · Dr. Kacem Boubakeur</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
