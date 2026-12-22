import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, Info, AlertTriangle, X } from 'lucide-react';
import { useClinic } from '../store/ClinicContext';

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useClinic();

  return (
    <div
      aria-live="polite"
      className="fixed bottom-5 end-5 z-[90] flex flex-col gap-2 max-w-sm w-full pointer-events-none no-print"
    >
      <AnimatePresence>
        {toasts.map((toast) => {
          const icon =
            toast.tone === 'warning' ? (
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            ) : toast.tone === 'info' ? (
              <Info className="w-4 h-4 text-[#0891A5] shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            );
          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 14, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.96 }}
              transition={{ duration: 0.18 }}
              className="pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-lg bg-white border border-[#0A3D49]/15 shadow-[0_12px_32px_-8px_rgba(7,30,38,0.18)] text-sm text-[#071E26]"
            >
              {icon}
              <span className="flex-1 leading-snug">{toast.message}</span>
              <button
                onClick={() => dismissToast(toast.id)}
                className="text-[#526C76] hover:text-[#071E26] transition-colors shrink-0"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
};
