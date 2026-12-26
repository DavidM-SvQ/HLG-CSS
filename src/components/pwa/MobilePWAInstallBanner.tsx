import React, { useState } from "react";
import { Download, Smartphone, X } from "lucide-react";
import { toast } from "sonner";
import { usePWAInstall } from "../../lib/pwa/usePWAInstall";
import { PixelCyclistEmblem } from "../ui/PixelArtIcons";
import { IOSInstallGuideDialog } from "./PWAInstallButton";

/**
 * Non-intrusive mobile-only bottom install prompt banner.
 * Automatically hidden when running in standalone PWA mode or after dismissal (14-day cooldown).
 */
export const MobilePWAInstallBanner: React.FC = () => {
  const {
    isInstallable,
    isInstalled,
    isIOS,
    isBannerDismissed,
    install,
    dismissBanner,
  } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled || isBannerDismissed || (!isInstallable && !isIOS)) {
    return null;
  }

  const handleAction = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted) {
        toast.success("Fantasy Ciclismo HLG instalada en tu móvil");
      }
    } else if (isIOS) {
      setShowIOSGuide(true);
    }
  };

  return (
    <>
      <div
        role="region"
        aria-label="Instalar aplicación en móvil"
        className="md:hidden fixed bottom-3 left-3 right-3 z-40"
      >
        <div className="bg-[#171a21]/95 backdrop-blur-md text-white border border-amber-400/35 rounded-2xl shadow-xl overflow-hidden">
          <div className="cycling-jersey-stripe h-[3px] w-full" aria-hidden="true" />
          <div className="p-3 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-400/15 border border-amber-400/35 flex items-center justify-center shrink-0">
              <PixelCyclistEmblem className="w-6 h-6" title="" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-extrabold text-white truncate">
                Instala Fantasy HLG
              </p>
              <p className="text-[11px] text-slate-300 leading-tight mt-0.5">
                Acceso directo en pantalla y consulta offline
              </p>
            </div>
            <button
              type="button"
              onClick={handleAction}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs transition-colors shrink-0 cursor-pointer"
            >
              {isInstallable ? (
                <>
                  <Download className="w-3.5 h-3.5" />
                  <span>Instalar</span>
                </>
              ) : (
                <>
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>Cómo</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={dismissBanner}
              aria-label="Cerrar aviso de instalación"
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {isIOS && (
        <IOSInstallGuideDialog
          open={showIOSGuide}
          onOpenChange={setShowIOSGuide}
        />
      )}
    </>
  );
};
