import React from "react";
import { RecapDeckPayload } from "./types";
import { RecapSlideCanvas } from "./RecapSlideCanvas";
import { PixelCyclistEmblem } from "../ui/PixelArtIcons";

interface RecapPosterSheetProps {
  deck: RecapDeckPayload;
}

/**
 * Full 6-card poster collage layout rendered on demand for 1-click PNG download
 * (ideal for sharing the complete Season or Race Recap in WhatsApp).
 */
export const RecapPosterSheet = React.forwardRef<HTMLDivElement, RecapPosterSheetProps>(
  function RecapPosterSheet({ deck }, ref) {
    return (
      <div
        ref={ref}
        className="w-[1280px] bg-[#0d1016] text-slate-100 p-8 font-sans space-y-6 select-none"
      >
        <div className="cycling-jersey-stripe h-1.5 rounded-full w-full" />

        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <div className="flex items-center gap-3">
            <PixelCyclistEmblem className="w-8 h-8" title="" />
            <div>
              <div className="text-xs font-bold text-amber-300">
                Fantasy Ciclismo HLG · Póster Oficial
              </div>
              <h1 className="text-2xl font-black text-white tracking-tight">
                {deck.title}
              </h1>
            </div>
          </div>
          <div className="text-right text-xs text-slate-400 font-mono tabular-nums">
            <div>{deck.contextLabel}</div>
            <div>
              {new Date().toLocaleDateString("es-ES", {
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-6">
          {deck.slides.map((slide, idx) => (
            <RecapSlideCanvas
              key={slide.id}
              slide={slide}
              slideIndex={idx}
              totalSlides={deck.slides.length}
              format="landscape"
              staticExport
              className="min-h-[430px] shadow-none"
            />
          ))}
        </div>

        <div className="flex items-center justify-between border-t border-white/10 pt-3 text-xs text-slate-400">
          <span>Fantasy Ciclismo HLG · Resumen Visual Completo</span>
          <span className="font-mono">{deck.fileSlug}</span>
        </div>
      </div>
    );
  }
);
