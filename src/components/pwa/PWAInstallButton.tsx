import React, { useState } from "react";
import { Download, Share, PlusSquare, Smartphone } from "lucide-react";
import { toast } from "sonner";
import { usePWAInstall } from "../../lib/pwa/usePWAInstall";
import { Tooltip, TooltipContent, TooltipTrigger } from "../ui/tooltip";
import { Dialog, DialogContent, DialogTitle } from "../ui/dialog";
import { PixelCyclistEmblem } from "../ui/PixelArtIcons";
import { cn } from "../../lib/utils";

interface IOSInstallGuideDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const IOSInstallGuideDialog: React.FC<IOSInstallGuideDialogProps> = ({
  open,
  onOpenChange,
}) => {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md border border-slate-200 dark:border-[#2f3644] bg-white dark:bg-[#1a1d24] shadow-xl rounded-2xl p-6">
        <DialogTitle className="sr-only">
          Instalar Fantasy Ciclismo HLG en iPhone o iPad
        </DialogTitle>
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-[#171a21] border border-amber-400/40 flex items-center justify-center shrink-0">
              <PixelCyclistEmblem className="w-7 h-7" title="" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                Instalar en iPhone / iPad
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Acceso directo a pantalla completa y modo sin conexión
              </p>
            </div>
          </div>

          <ol className="space-y-2.5 text-sm text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-[#21252f] border border-slate-200/80 dark:border-[#2f3644] rounded-xl p-4">
            <li className="flex items-start gap-2.5">
              <span className="w-5 h-5 rounded-md bg-amber-100 dark:bg-amber-400/20 text-amber-800 dark:text-amber-300 font-mono font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                1
              </span>
              <span className="leading-snug">
                Pulsa el botón{" "}
                <strong className="inline-flex items-center gap-1 text-slate-900 dark:text-white">
                  Compartir <Share className="w-3.5 h-3.5 inline text-sky-600 dark:text-sky-400" />
                </strong>{" "}
                en la barra inferior de Safari.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="w-5 h-5 rounded-md bg-amber-100 dark:bg-amber-400/20 text-amber-800 dark:text-amber-300 font-mono font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                2
              </span>
              <span className="leading-snug">
                Desliza hacia abajo y selecciona{" "}
                <strong className="inline-flex items-center gap-1 text-slate-900 dark:text-white">
                  Añadir a pantalla de inicio{" "}
                  <PlusSquare className="w-3.5 h-3.5 inline text-slate-600 dark:text-slate-300" />
                </strong>
                .
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="w-5 h-5 rounded-md bg-amber-100 dark:bg-amber-400/20 text-amber-800 dark:text-amber-300 font-mono font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                3
              </span>
              <span className="leading-snug">
                Pulsa <strong className="text-slate-900 dark:text-white">Añadir</strong> arriba a la derecha. ¡Listo!
              </span>
            </li>
          </ol>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-amber-400 text-white dark:text-slate-950 font-bold text-xs hover:bg-slate-800 dark:hover:bg-amber-300 transition-colors cursor-pointer"
            >
              Entendido
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

interface PWAInstallButtonProps {
  className?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  className,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  // Suppress automatically when running as an installed standalone PWA
  if (isInstalled) {
    return null;
  }

  const handleInstallClick = async () => {
    const accepted = await install();
    if (accepted) {
      toast.success("Fantasy Ciclismo HLG instalada en tu dispositivo");
    }
  };

  // Chromium / Android / Desktop native install prompt
  if (isInstallable) {
    return (
      <Tooltip>
        <TooltipTrigger
          type="button"
          onClick={handleInstallClick}
          aria-label="Instalar aplicación (PWA)"
          className={cn(
            "inline-flex items-center justify-center gap-1.5 h-8 md:h-9 px-2.5 rounded-lg border border-amber-300/90 dark:border-amber-400/40 bg-amber-50 dark:bg-amber-400/15 text-amber-900 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-400/25 text-xs font-bold transition-colors cursor-pointer shrink-0",
            className
          )}
        >
          <Download className="w-3.5 h-3.5 shrink-0" />
          <span className="hidden lg:inline">Instalar app</span>
        </TooltipTrigger>
        <TooltipContent side="bottom">
          <span>Instalar Fantasy HLG en tu dispositivo</span>
        </TooltipContent>
      </Tooltip>
    );
  }

  // iOS Safari guided install flow
  if (isIOS) {
    return (
      <>
        <Tooltip>
          <TooltipTrigger
            type="button"
            onClick={() => setShowIOSGuide(true)}
            aria-label="Instalar app en iPhone o iPad"
            className={cn(
              "inline-flex items-center justify-center gap-1.5 h-8 md:h-9 px-2.5 rounded-lg border border-amber-300/90 dark:border-amber-400/40 bg-amber-50 dark:bg-amber-400/15 text-amber-900 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-400/25 text-xs font-bold transition-colors cursor-pointer shrink-0",
              className
            )}
          >
            <Smartphone className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">Instalar</span>
          </TooltipTrigger>
          <TooltipContent side="bottom">
            <span>Cómo instalar en iPhone / iPad</span>
          </TooltipContent>
        </Tooltip>

        <IOSInstallGuideDialog
          open={showIOSGuide}
          onOpenChange={setShowIOSGuide}
        />
      </>
    );
  }

  return null;
};
