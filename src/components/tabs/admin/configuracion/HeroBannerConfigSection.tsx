import React, { useRef } from "react";
import { Image as ImageIcon, Eye, Upload, Check, Trash2 } from "lucide-react";
import { Button } from "../../../ui/button";

interface HeroBannerConfigSectionProps {
  heroBannerEnabled: boolean;
  setHeroBannerEnabled: (val: boolean) => void;
  heroBannerMode: "static" | "random";
  setHeroBannerMode: (val: "static" | "random") => void;
  heroBannerImages: string[];
  activeHeroBanner: string;
  setActiveHeroBanner: (val: string) => void;
  onFileUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onRemoveImage: (url: string) => void;
}

export const HeroBannerConfigSection = React.memo(function HeroBannerConfigSection({
  heroBannerEnabled,
  setHeroBannerEnabled,
  heroBannerMode,
  setHeroBannerMode,
  heroBannerImages,
  activeHeroBanner,
  setActiveHeroBanner,
  onFileUpload,
  onRemoveImage,
}: HeroBannerConfigSectionProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="p-4 bg-neutral-50 rounded-xl border border-neutral-200 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex gap-4">
          <div className="p-2 bg-slate-100 text-slate-600 rounded-lg h-fit">
            <ImageIcon className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-semibold text-neutral-900">Fotografía de cabecera (Hero Banner)</h3>
            <p className="text-sm text-neutral-500 mt-1 max-w-xl">
              Muestra un banner inmersivo en la parte superior de la página principal.
            </p>
          </div>
        </div>
        <label className="relative inline-flex items-center cursor-pointer ml-4 shrink-0">
          <input
            type="checkbox"
            className="sr-only peer"
            checked={heroBannerEnabled}
            onChange={(e) => setHeroBannerEnabled(e.target.checked)}
          />
          <div className="w-11 h-6 bg-neutral-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-neutral-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
        </label>
      </div>

      {heroBannerEnabled && (
        <div className="pt-4 border-t border-neutral-200">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
            <h4 className="text-sm font-semibold text-neutral-700">Comportamiento de la cabecera</h4>
            <div className="flex bg-neutral-100 rounded-lg p-1 w-full md:w-auto">
              <button
                className={`flex-1 md:flex-none px-4 py-1.5 text-sm font-medium rounded-md transition-colors ${heroBannerMode === "static" ? "bg-white text-neutral-900 shadow-sm" : "text-neutral-500 hover:text-neutral-700"}`}
                onClick={() => setHeroBannerMode("static")}
              >
                Estática
              </button>
              <button
                className={`flex-1 md:flex-none px-4 py-1.5 text-sm font-medium rounded-md transition-colors ${heroBannerMode === "random" ? "bg-white text-neutral-900 shadow-sm" : "text-neutral-500 hover:text-neutral-700"}`}
                onClick={() => setHeroBannerMode("random")}
              >
                Aleatoria
              </button>
            </div>
          </div>

          <div className="mb-6 relative w-full h-[140px] md:h-[180px] rounded-xl md:rounded-2xl overflow-hidden shadow-xs bg-white dark:bg-[#1a1d24] border border-slate-200 dark:border-[#2f3644]">
            <div className="cycling-jersey-stripe absolute top-0 left-0 right-0 h-[3px] z-20" />
            <div
              className="absolute inset-0 bg-cover bg-center grayscale opacity-25 dark:opacity-45 transition-all duration-1000"
              style={{ backgroundImage: `url('${activeHeroBanner}')` }}
            />
            <div className="absolute inset-0 bg-gradient-to-r from-white/95 via-white/80 to-slate-50/55 dark:from-[#121418]/92 dark:via-[#121418]/74 dark:to-[#1a1d24]/45" />
            <div className="absolute inset-0 flex flex-col justify-end p-6 md:p-8 z-10 pointer-events-none">
              <div>
                <h2 className="text-xl md:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
                  Fantasy <span className="text-amber-600 dark:text-amber-400">Ciclismo</span> HLG
                </h2>
                <p className="text-slate-600 dark:text-slate-300 mt-1 text-xs md:text-sm font-medium max-w-xl line-clamp-1">
                  La temporada en juego. Sigue la evolución de los equipos y clasificaciones.
                </p>
              </div>
            </div>

            <div className="absolute top-4 right-4 bg-white/90 dark:bg-[#121418]/75 backdrop-blur text-slate-700 dark:text-slate-200 text-[10px] uppercase tracking-widest font-bold px-3 py-1.5 rounded-full border border-slate-200/90 dark:border-white/15 flex items-center gap-1.5 pointer-events-none">
              <Eye className="w-3 h-3" /> Previsualización
            </div>
          </div>

          <div className="flex justify-between items-center mb-3">
            <h4 className="text-sm font-semibold text-neutral-700">
              Imágenes disponibles {heroBannerMode === "random" ? "(Haz click para previsualizar)" : "(Elige una para mostrar)"}
            </h4>
            <div className="flex gap-2">
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                ref={fileInputRef}
                onChange={onFileUpload}
              />
              <Button variant="outline" size="sm" onClick={() => fileInputRef.current?.click()}>
                <Upload className="w-4 h-4 mr-2" />
                Subir foto
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {heroBannerImages.map((imgUrl, i) => (
              <div
                key={i}
                className={`relative aspect-video rounded-lg overflow-hidden border-2 cursor-pointer group ${activeHeroBanner === imgUrl ? "border-blue-500 ring-2 ring-blue-500/20" : "border-neutral-200 hover:border-blue-300"}`}
                onClick={() => setActiveHeroBanner(imgUrl)}
              >
                <img src={imgUrl} alt={`Banner ${i}`} loading="lazy" className="w-full h-full object-cover" />

                <div className={`absolute inset-0 flex items-center justify-center transition-colors ${activeHeroBanner === imgUrl ? "bg-blue-500/20" : "bg-black/0 group-hover:bg-black/10"}`}>
                  {activeHeroBanner === imgUrl && <Check className="w-8 h-8 text-white drop-shadow-md" />}
                </div>

                {heroBannerImages.length > 1 && (
                  <button
                    className="absolute top-1 right-1 p-1.5 bg-red-500 text-white rounded-md opacity-0 group-hover:opacity-100 transition-opacity"
                    onClick={(e) => {
                      e.stopPropagation();
                      onRemoveImage(imgUrl);
                    }}
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
});
