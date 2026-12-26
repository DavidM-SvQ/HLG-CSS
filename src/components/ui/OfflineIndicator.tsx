import React from "react";
import { motion, AnimatePresence } from "motion/react";
import { WifiOff } from "lucide-react";
import { useNetworkState } from "../../lib/hooks/useNetworkState";

export function OfflineIndicator() {
  const isOnline = useNetworkState();

  return (
    <AnimatePresence>
      {!isOnline && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          role="status"
          aria-live="polite"
          className="fixed top-4 left-1/2 -translate-x-1/2 z-[100] px-4 py-3 bg-amber-600/95 backdrop-blur-sm text-white rounded-xl shadow-lg border border-amber-400/50 flex items-center gap-3 w-fit max-w-[90vw]"
        >
          <WifiOff className="w-5 h-5 shrink-0" />
          <div className="flex flex-col">
            <span className="font-bold text-sm tracking-wide">Modo sin conexión</span>
            <span className="text-xs text-amber-100">
              Mostrando datos guardados en caché local. Se sincronizarán al recuperar la red.
            </span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

