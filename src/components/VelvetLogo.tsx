import React, { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

interface VelvetLogoProps {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  interactive?: boolean;
  showShadow?: boolean;
  className?: string;
}

const SIZE_MAP = {
  xs: 'w-9 h-9',
  sm: 'w-11 h-11',
  md: 'w-14 h-14',
  lg: 'w-20 h-20',
  xl: 'w-28 h-28',
};

export const OFFICIAL_LOGO_PATH = '/assets/aistudio/1797948200225_53e6e0ee.jpg';

export const VelvetLogo: React.FC<VelvetLogoProps> = ({
  size = 'md',
  interactive = true,
  showShadow = true,
  className = '',
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [tilt, setTilt] = useState({ rotateX: 0, rotateY: 0 });
  const [imgFailed, setImgFailed] = useState(false);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!interactive || prefersReducedMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rotateX: -y * 14,
      rotateY: x * 14,
    });
  };

  const handleMouseLeave = () => {
    setTilt({ rotateX: 0, rotateY: 0 });
  };

  return (
    <motion.div
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      animate={
        prefersReducedMotion
          ? undefined
          : {
              rotateX: tilt.rotateX,
              rotateY: tilt.rotateY,
            }
      }
      transition={{ type: 'spring', stiffness: 260, damping: 20 }}
      style={{ perspective: 700, transformStyle: 'preserve-3d' }}
      className={`relative rounded-full overflow-hidden shrink-0 select-none ${
        SIZE_MAP[size]
      } ${
        showShadow
          ? 'shadow-[0_10px_30px_-10px_rgba(0,168,181,0.38)] ring-1 ring-[#00A8B5]/35'
          : 'ring-1 ring-[#00A8B5]/25'
      } ${interactive ? 'velvet-logo-sheen cursor-pointer' : ''} bg-white ${className}`}
    >
      {!imgFailed ? (
        <img
          src={OFFICIAL_LOGO_PATH}
          alt="Velvet Dental Clinic — Dr. Kacem Boubakeur"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover scale-[1.03]"
          draggable={false}
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#0A3D49] to-[#00A8B5] text-white font-display font-bold text-lg">
          V
        </div>
      )}
    </motion.div>
  );
};
