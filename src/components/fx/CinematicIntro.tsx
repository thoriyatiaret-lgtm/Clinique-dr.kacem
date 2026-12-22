import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { VelvetLogo } from '../VelvetLogo';
import { useClinic } from '../../store/ClinicContext';

interface CinematicIntroProps {
  visible: boolean;
  onComplete: () => void;
}

export const CinematicIntro: React.FC<CinematicIntroProps> = ({ visible, onComplete }) => {
  const { lang } = useClinic();
  const prefersReducedMotion = useReducedMotion();
  const [phase, setPhase] = useState<'logo' | 'title' | 'exit'>('logo');

  useEffect(() => {
    if (!visible) return;
    if (prefersReducedMotion) {
      onComplete();
      return;
    }

    setPhase('logo');
    const t1 = window.setTimeout(() => setPhase('title'), 850);
    const t2 = window.setTimeout(() => setPhase('exit'), 2350);
    const t3 = window.setTimeout(() => onComplete(), 2950);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [visible, prefersReducedMotion, onComplete]);

  return (
    <AnimatePresence>
      {visible && !prefersReducedMotion && (
        <motion.div
          initial={{ opacity: 1 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center text-white overflow-hidden select-none pointer-events-auto"
        >
          {/* Split Cinema Shutter Curtain — Top Half */}
          <motion.div
            aria-hidden="true"
            initial={{ y: '0%' }}
            animate={{ y: phase === 'exit' ? '-100%' : '0%' }}
            transition={{ duration: 0.72, ease: [0.76, 0, 0.24, 1] }}
            className="absolute inset-x-0 top-0 h-1/2 bg-[#041318] border-b border-[#C6A972]/35 pointer-events-none"
          />
          {/* Split Cinema Shutter Curtain — Bottom Half */}
          <motion.div
            aria-hidden="true"
            initial={{ y: '0%' }}
            animate={{ y: phase === 'exit' ? '100%' : '0%' }}
            transition={{ duration: 0.72, ease: [0.76, 0, 0.24, 1] }}
            className="absolute inset-x-0 bottom-0 h-1/2 bg-[#041318] border-t border-[#C6A972]/35 pointer-events-none"
          />

          {/* Volumetric radial lighting */}
          <motion.div
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: phase === 'exit' ? 2.4 : 1.3, opacity: phase === 'exit' ? 0 : 1 }}
            transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
            className="absolute w-[680px] h-[680px] rounded-full pointer-events-none"
            style={{
              background:
                'radial-gradient(circle, rgba(0,168,181,0.36) 0%, rgba(198,169,114,0.16) 38%, rgba(4,19,24,0) 70%)',
            }}
          />

          {/* Subtle champagne horizon line */}
          <motion.div
            initial={{ scaleX: 0, opacity: 0 }}
            animate={{
              scaleX: phase === 'title' ? 1 : phase === 'exit' ? 1.6 : 0.4,
              opacity: phase === 'exit' ? 0 : 0.65,
            }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            className="absolute w-full max-w-3xl h-px bg-gradient-to-r from-transparent via-[#C6A972] to-transparent pointer-events-none"
          />

          {/* 3D Orbiting Ring + Official Emblem */}
          <motion.div
            animate={{ opacity: phase === 'exit' ? 0 : 1, scale: phase === 'exit' ? 1.18 : 1 }}
            transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
            className="relative flex items-center justify-center z-10"
            style={{ perspective: 1100 }}
          >
            {/* Outer Champagne Precision Ring */}
            <motion.div
              initial={{ rotateX: 72, rotateZ: -90, scale: 0.65, opacity: 0 }}
              animate={{
                rotateX: 18,
                rotateZ: 140,
                scale: 1,
                opacity: 0.85,
              }}
              transition={{ duration: 2.2, ease: [0.16, 1, 0.3, 1] }}
              className="absolute w-60 h-60 sm:w-76 sm:h-76 rounded-full border border-dashed border-[#C6A972]/65"
            />

            {/* Inner Turquoise Luminous Arc */}
            <motion.div
              initial={{ rotateY: -65, rotateZ: 45, scale: 0.7, opacity: 0 }}
              animate={{
                rotateY: 20,
                rotateZ: -175,
                scale: 1,
                opacity: 0.92,
              }}
              transition={{ duration: 2.0, ease: [0.16, 1, 0.3, 1] }}
              className="absolute w-46 h-46 sm:w-58 sm:h-58 rounded-full border-t-2 border-b-2 border-[#00D2E0]"
            />

            {/* Official Logo 3D Entrance with Auto Sheen */}
            <motion.div
              initial={{ rotateY: -45, rotateX: 18, scale: 0.55, opacity: 0, filter: 'blur(8px)' }}
              animate={{
                rotateY: 0,
                rotateX: 0,
                scale: 1,
                opacity: 1,
                filter: 'blur(0px)',
              }}
              transition={{ duration: 1.0, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 rounded-full overflow-hidden velvet-auto-sheen shadow-[0_0_90px_-8px_rgba(0,168,181,0.8)] ring-2 ring-[#C6A972]/60"
            >
              <VelvetLogo
                size="xl"
                interactive={false}
                className="!w-32 !h-32 sm:!w-40 sm:!h-40"
              />
            </motion.div>
          </motion.div>

          {/* Cinematic Brand Typography */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{
              opacity: phase === 'title' ? 1 : 0,
              y: phase === 'title' ? 0 : -12,
            }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 mt-10 text-center px-6"
          >
            <h1 className="font-display text-3xl sm:text-5xl font-semibold tracking-[0.06em] velvet-gradient-text">
              VELVET DENTAL CLINIC
            </h1>
            <p className="mt-2 text-xs sm:text-sm tracking-[0.26em] uppercase text-[#C6A972]">
              Dr. Kacem Boubakeur · Tiaret
            </p>
          </motion.div>

          {/* Subtle progress bar */}
          <motion.div
            animate={{ opacity: phase === 'exit' ? 0 : 1 }}
            className="absolute z-10 bottom-12 w-44 h-[2px] bg-white/15 overflow-hidden rounded-full"
          >
            <motion.div
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 2.35, ease: 'easeInOut' }}
              className="h-full w-full origin-left bg-gradient-to-r from-[#00A8B5] via-[#C6A972] to-[#00D2E0]"
            />
          </motion.div>

          {/* Skip Button */}
          <motion.button
            type="button"
            onClick={onComplete}
            animate={{ opacity: phase === 'exit' ? 0 : 1 }}
            className="absolute z-10 bottom-6 end-6 text-xs font-medium tracking-wider text-white/70 hover:text-white transition-colors px-3 py-1.5"
          >
            {lang === 'ar' ? 'تخطي المقدمة' : lang === 'en' ? 'Skip intro' : 'Passer l’intro'}
          </motion.button>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
