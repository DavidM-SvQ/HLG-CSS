import React, { useState } from "react";
import { Bell, BellRing, CalendarClock, Lock, ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import {
  BrowserNotificationPermissionState,
  RecapAvailability,
  getBrowserNotificationPermission,
  requestBrowserNotificationPermission,
} from "../../lib/config/recapConfig";
import { PixelClapperboard } from "../ui/PixelArtIcons";

interface RecapLockedCardProps {
  season: string;
  availability: RecapAvailability;
  enableBrowserNotification: boolean;
  onBack: () => void;
  backLabel?: string;
}

export const RecapLockedCard: React.FC<RecapLockedCardProps> = ({
  season,
  availability,
  enableBrowserNotification,
  onBack,
  backLabel = "Volver a Clasificación",
}) => {
  const [notifPerm, setNotifPerm] = useState<BrowserNotificationPermissionState>(
    () => getBrowserNotificationPermission()
  );

  const handleEnableBrowserAlerts = async () => {
    const result = await requestBrowserNotificationPermission();
    setNotifPerm(result);
    if (result === "granted") {
      toast.success(
        "¡Aviso activado! Te notificaremos en cuanto el Recap esté disponible."
      );
    } else if (result === "denied") {
      toast.error(
        "El navegador tiene las notificaciones bloqueadas para esta web."
      );
    }
  };

  return (
    <div className="bg-white dark:bg-[#1a1d24] border border-slate-200 dark:border-[#2f3644] rounded-2xl p-8 sm:p-10 text-center max-w-2xl mx-auto shadow-xs space-y-5">
      <div className="w-14 h-14 rounded-2xl bg-amber-50 dark:bg-amber-400/15 border border-amber-200/80 dark:border-amber-400/30 flex items-center justify-center mx-auto relative">
        <PixelClapperboard className="w-8 h-8 opacity-85" />
        <span className="absolute -bottom-1.5 -right-1.5 w-6 h-6 rounded-lg bg-slate-900 dark:bg-amber-400 text-white dark:text-slate-950 flex items-center justify-center shadow-xs">
          <Lock className="w-3.5 h-3.5" />
        </span>
      </div>

      <div className="space-y-2">
        <h3 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white tracking-tight">
          El Recap Visual {season} está reservado para final de temporada
        </h3>
        <p className="text-sm text-slate-600 dark:text-slate-300 max-w-md mx-auto leading-relaxed">
          {availability.nextUnlockDateLabel ? (
            <>
              Se desbloqueará automáticamente el{" "}
              <strong className="text-slate-900 dark:text-amber-300">
                {availability.nextUnlockDateLabel}
              </strong>
              {availability.daysUntilUnlock !== null &&
              availability.daysUntilUnlock > 0
                ? ` (faltan ${availability.daysUntilUnlock} ${
                    availability.daysUntilUnlock === 1 ? "día" : "días"
                  }).`
                : "."}
            </>
          ) : (
            "El administrador ha ocultado temporalmente el Recap Visual. Aparecerá un aviso en la portada en cuanto vuelva a estar disponible."
          )}
        </p>
      </div>

      {availability.nextUnlockDateLabel && (
        <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#242934] border border-slate-200 dark:border-[#343b4a] text-xs font-semibold text-slate-700 dark:text-slate-300">
          <CalendarClock className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
          <span>Ventana activa: {availability.windowSummary}</span>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 dark:bg-amber-400 text-white dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-amber-300 text-xs font-extrabold transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          {backLabel}
        </button>

        {enableBrowserNotification && notifPerm === "default" && (
          <button
            type="button"
            onClick={handleEnableBrowserAlerts}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white dark:bg-[#242934] border border-slate-300 dark:border-[#3c4557] text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-[#2c3240] text-xs font-bold transition-colors cursor-pointer"
          >
            <Bell className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
            Avisarme en el navegador al abrirse
          </button>
        )}

        {enableBrowserNotification && notifPerm === "granted" && (
          <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 text-emerald-800 dark:text-emerald-200 text-xs font-bold">
            <BellRing className="w-3.5 h-3.5" />
            Avisos del navegador activados
          </span>
        )}
      </div>
    </div>
  );
};
