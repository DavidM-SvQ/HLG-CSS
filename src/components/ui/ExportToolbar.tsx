import React, { useState, useRef, useEffect } from "react";
import { Maximize2, Minimize2, Copy, CheckCircle2, CloudDownload, ClipboardList, Camera, ChevronDown, Share2 } from "lucide-react";
import { cn } from "../../lib/utils";
import { useTableScreenshot } from "../../hooks/useTableScreenshot";
import { Button } from "./button";
import { trackEvent } from "../../lib/analytics/trackEvent";

interface ExportToolbarProps {
  isExpanded?: boolean;
  onExpand?: () => void;
  
  onCopyText?: () => void;
  isTextCopying?: boolean;
  textCopyLabel?: string;
  useClipboardIconForText?: boolean;
  
  onCopyImage?: (range?: string) => void;
  isImageCopying?: boolean | string | null;
  
  onDownloadImage?: (range?: string) => void;

  // Auto-export props
  targetRef?: React.RefObject<HTMLElement>;
  filename?: string;

  // Blocks support
  numBlocks?: number;
  onCopyImageBlock?: (blockId: string) => void;

  // Extra buttons for subsets
  customImageButtons?: React.ReactNode;
}

export const ExportToolbar: React.FC<ExportToolbarProps> = ({
  isExpanded,
  onExpand,
  onCopyText,
  isTextCopying,
  textCopyLabel,
  useClipboardIconForText = false,
  onCopyImage,
  isImageCopying,
  onDownloadImage,
  targetRef,
  filename = "export",
  numBlocks,
  onCopyImageBlock,
  customImageButtons,
}) => {
  const [internalIsCopying, setInternalIsCopying] = useState<boolean | string | null>(false);
  const [isBlocksOpen, setIsBlocksOpen] = useState(false);
  const [isDownloadOpen, setIsDownloadOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const { handleCopyImage: autoCopyImage, handleDownloadImage: autoDownloadImage, isCopying: isHookCopying } = useTableScreenshot(targetRef as React.RefObject<any>);

  const _isImageCopying = isImageCopying !== undefined ? isImageCopying : (internalIsCopying || isHookCopying);

  const handleAutoCopy = async (range?: string) => {
    if (!targetRef?.current || _isImageCopying) return;
    setInternalIsCopying(range || true);
    try {
      await autoCopyImage({
        fileName: `${filename}.png`,
        scale: 3,
        filter: (node: any) => !(node.classList && node.classList.contains("copy-button-ignore")),
        style: { overflow: "visible" }
      });
      trackEvent("export", { type: "image_copy", item: filename });
    } finally {
      setInternalIsCopying(false);
    }
  };

  const handleAutoDownload = async (range?: string) => {
    if (!targetRef?.current) return;
    await autoDownloadImage({
      fileName: `${filename}${range && range !== 'full' ? `-${range}` : ''}.png`,
      scale: 3,
      filter: (node: any) => !(node.classList && node.classList.contains("copy-button-ignore")),
      style: { overflow: "visible" }
    });
    trackEvent("export", { type: "image_download", item: filename });
  };

  const wrappedCopyImage = (range?: string) => {
    trackEvent("export", { type: "image_copy", item: filename });
    if (onCopyImage) onCopyImage(range);
    else if (targetRef) handleAutoCopy(range);
  };
  
  const wrappedDownloadImage = (range?: string) => {
    trackEvent("export", { type: "image_download", item: filename });
    if (onDownloadImage) onDownloadImage(range);
    else if (targetRef) handleAutoDownload(range);
  };
  
  const wrappedCopyText = () => {
    trackEvent("export", { type: "text_copy", item: filename });
    if (onCopyText) onCopyText();
  };

  const _onCopyImage = onCopyImage || targetRef ? wrappedCopyImage : undefined;
  const _onDownloadImage = onDownloadImage || targetRef ? wrappedDownloadImage : undefined;
  const _onCopyText = onCopyText ? wrappedCopyText : undefined;

  const dropdownRef = useRef<HTMLDivElement>(null);
  const downloadRef = useRef<HTMLDivElement>(null);
  const mobileMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (dropdownRef.current && !dropdownRef.current.contains(target)) {
        setIsBlocksOpen(false);
      }
      if (downloadRef.current && !downloadRef.current.contains(target)) {
        setIsDownloadOpen(false);
      }
      if (mobileMenuRef.current && !mobileMenuRef.current.contains(target)) {
        setIsMobileMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleBlockCopy = (blockId: string) => {
    setIsBlocksOpen(false);
    setIsMobileMenuOpen(false);
    if (onCopyImageBlock) {
      onCopyImageBlock(blockId);
    } else {
      _onCopyImage?.(blockId);
    }
  };

  const hasBlocks = Boolean(numBlocks && numBlocks > 1);
  const hasAnyExportAction = Boolean(_onCopyImage || _onCopyText || _onDownloadImage);

  const renderImageButtons = () => {
    return (
      <div className="flex items-center" ref={dropdownRef}>
        <div className={cn("flex items-center", hasBlocks ? "rounded-md border shadow-2xs border-slate-200 dark:border-slate-700" : "")}>
          <Button variant="outline"
            onClick={() => _onCopyImage?.(undefined)}
            disabled={!!_isImageCopying}
            className={cn(
              "transition-colors",
              hasBlocks ? "border-0 shadow-none rounded-r-none border-r border-r-slate-200 dark:border-r-slate-700 px-2 py-1.5 h-auto text-xs" : "p-0 h-8 w-8 rounded-md border shadow-2xs text-sm flex items-center justify-center",
              _isImageCopying === 'full' || _isImageCopying === true 
                ? "bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30"
                : "bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700"
            )}
            title="Copiar imagen"
          >
            {_isImageCopying === 'full' || _isImageCopying === true ? <CheckCircle2 className="w-4 h-4" /> : <Camera className="w-4 h-4" />}
            {hasBlocks && <span className="ml-1 font-medium hidden sm:inline">Tabla</span>}
          </Button>
          
          {hasBlocks && numBlocks && (
            <div className="relative flex">
              <Button
                variant="outline"
                className="rounded-l-none border-0 shadow-none px-1.5 py-1.5 h-auto bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-slate-100"
                onClick={() => setIsBlocksOpen(!isBlocksOpen)}
                disabled={!!_isImageCopying}
                title="Copiar por bloques"
              >
                <ChevronDown className="w-3.5 h-3.5" />
              </Button>
              
              {isBlocksOpen && (
                <div className="absolute top-full right-0 mt-1 w-48 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg shadow-lg z-50 py-1.5 animate-in fade-in slide-in-from-top-2">
                  <div className="px-3 py-1.5 border-b border-slate-100 dark:border-slate-800 mb-1">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Copiar Partes</span>
                  </div>
                  <div className="max-h-60 overflow-y-auto w-full flex flex-col">
                    {Array.from({ length: numBlocks }).map((_, i) => {
                      const s = `p${i + 1}`;
                      const isCopyingThis = _isImageCopying === s;
                      
                      return (
                        <button
                          key={s}
                          type="button"
                          onClick={() => handleBlockCopy(s)}
                          disabled={!!_isImageCopying}
                          className={cn(
                            "w-full text-left px-3 py-2 text-xs transition-colors flex items-center justify-between cursor-pointer",
                            isCopyingThis ? "bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" : "hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200",
                            _isImageCopying && !isCopyingThis && "opacity-50 cursor-not-allowed"
                          )}
                        >
                          <span className="font-medium">Parte {i+1}</span>
                          {isCopyingThis && <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderDownloadButtons = () => {
    return (
      <div className="flex flex-wrap items-center gap-1 border-l border-slate-200 dark:border-slate-700 pl-1.5 ml-1" ref={downloadRef}>
        <div className={cn("flex items-center", hasBlocks ? "rounded-md border shadow-2xs border-slate-200 dark:border-slate-700" : "")}>
          <Button variant="outline"
            onClick={() => _onDownloadImage?.(undefined)}
            className={cn(
              "transition-colors bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300",
              hasBlocks ? "border-0 shadow-none rounded-r-none border-r border-r-slate-200 dark:border-r-slate-700 px-2 py-1.5 h-auto text-xs" : "p-0 h-8 w-8 rounded-md border shadow-2xs text-sm border-slate-200 dark:border-slate-700 flex items-center justify-center"
            )}
            title="Descargar imagen"
          >
            <CloudDownload className="w-4 h-4" />
          </Button>

          {hasBlocks && numBlocks && (
            <div className="relative flex">
              <Button
                variant="outline"
                className="rounded-l-none border-0 shadow-none px-1.5 py-1.5 h-auto bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-slate-100"
                onClick={() => setIsDownloadOpen(!isDownloadOpen)}
                title="Descargar por partes"
              >
                <ChevronDown className="w-3.5 h-3.5" />
              </Button>

              {isDownloadOpen && (
                <div className="absolute top-full right-0 mt-1 w-48 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg shadow-lg z-50 py-1.5 animate-in fade-in slide-in-from-top-2">
                  <div className="px-3 py-1.5 border-b border-slate-100 dark:border-slate-800 mb-1">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Descargar Partes</span>
                  </div>
                  <div className="max-h-60 overflow-y-auto w-full flex flex-col">
                    {Array.from({ length: numBlocks }).map((_, i) => {
                      const s = `p${i + 1}`;

                      return (
                        <button
                          key={s}
                          type="button"
                          onClick={() => {
                            setIsDownloadOpen(false);
                            _onDownloadImage?.(s);
                          }}
                          className="w-full text-left px-3 py-2 text-xs transition-colors hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-between cursor-pointer"
                        >
                          <span className="font-medium">Parte {i+1}</span>
                          <CloudDownload className="w-3 h-3 text-slate-400" />
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="flex items-center gap-1.5 copy-button-ignore">
      {/* Mobile Compact Toolbar: single Exportar dropdown + optional Expand */}
      <div className="flex sm:hidden items-center gap-1.5" ref={mobileMenuRef}>
        {onExpand && (
          <button
            type="button"
            onClick={onExpand}
            className="h-8 w-8 flex items-center justify-center bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-2xs hover:bg-slate-50 dark:hover:bg-slate-700 rounded-md text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
            title={isExpanded ? "Contraer" : "Ampliar"}
          >
            {isExpanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        )}

        {hasAnyExportAction && (
          <div className="relative">
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen((prev) => !prev)}
              className={cn(
                "inline-flex items-center gap-1.5 h-8 px-2.5 rounded-md border text-xs font-semibold shadow-2xs transition-colors cursor-pointer",
                _isImageCopying || isTextCopying
                  ? "bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30"
                  : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700"
              )}
              aria-expanded={isMobileMenuOpen}
            >
              {_isImageCopying || isTextCopying ? (
                <CheckCircle2 className="w-3.5 h-3.5" />
              ) : (
                <Share2 className="w-3.5 h-3.5" />
              )}
              <span>Exportar</span>
              <ChevronDown className={cn("w-3 h-3 transition-transform", isMobileMenuOpen && "rotate-180")} />
            </button>

            {isMobileMenuOpen && (
              <div className="absolute top-full right-0 mt-1.5 w-52 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl z-50 py-1.5">
                {_onCopyImage && (
                  <button
                    type="button"
                    disabled={!!_isImageCopying}
                    onClick={() => {
                      setIsMobileMenuOpen(false);
                      _onCopyImage(undefined);
                    }}
                    className="w-full text-left px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    <Camera className="w-3.5 h-3.5 text-slate-400" />
                    <span>Copiar imagen</span>
                  </button>
                )}

                {_onCopyText && (
                  <button
                    type="button"
                    disabled={isTextCopying}
                    onClick={() => {
                      setIsMobileMenuOpen(false);
                      _onCopyText();
                    }}
                    className="w-full text-left px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {useClipboardIconForText ? (
                      <ClipboardList className="w-3.5 h-3.5 text-slate-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5 text-slate-400" />
                    )}
                    <span>{textCopyLabel ? `Copiar ${textCopyLabel.toLowerCase()}` : "Copiar texto"}</span>
                  </button>
                )}

                {_onDownloadImage && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsMobileMenuOpen(false);
                      _onDownloadImage(undefined);
                    }}
                    className="w-full text-left px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2 cursor-pointer"
                  >
                    <CloudDownload className="w-3.5 h-3.5 text-slate-400" />
                    <span>Descargar PNG</span>
                  </button>
                )}

                {hasBlocks && numBlocks && (
                  <div className="mt-1 pt-1 border-t border-slate-100 dark:border-slate-800 max-h-48 overflow-y-auto">
                    <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Por partes
                    </div>
                    {Array.from({ length: numBlocks }).map((_, i) => {
                      const s = `p${i + 1}`;
                      return (
                        <div key={s} className="flex items-center justify-between px-3 py-1.5 text-xs text-slate-700 dark:text-slate-200">
                          <span className="font-medium">Parte {i + 1}</span>
                          <div className="flex items-center gap-1">
                            {_onCopyImage && (
                              <button
                                type="button"
                                onClick={() => handleBlockCopy(s)}
                                className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-[11px] font-semibold cursor-pointer"
                              >
                                Copiar
                              </button>
                            )}
                            {_onDownloadImage && (
                              <button
                                type="button"
                                onClick={() => {
                                  setIsMobileMenuOpen(false);
                                  _onDownloadImage(s);
                                }}
                                className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-[11px] font-semibold cursor-pointer"
                              >
                                PNG
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Desktop One-Click Toolbar */}
      <div className="hidden sm:flex flex-wrap items-center gap-1.5">
        {onExpand && (
          <Button variant="ghost" size="sm"
            onClick={onExpand}
            className="p-0 h-8 w-8 flex items-center justify-center bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-2xs hover:bg-slate-50 dark:hover:bg-slate-700 rounded-md text-slate-600 dark:text-slate-300 transition-colors"
            title={isExpanded ? "Contraer" : "Ampliar"}
          >
            {isExpanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </Button>
        )}

        {_onCopyImage && renderImageButtons()}
        {customImageButtons}

        {_onCopyText && (
          <Button variant="outline"
            onClick={_onCopyText}
            disabled={isTextCopying}
            className={cn(
              "transition-colors border shadow-2xs rounded-md",
              textCopyLabel ? "flex items-center gap-1.5 px-3 h-8 text-sm font-medium" : "p-0 h-8 w-8 flex items-center justify-center",
              isTextCopying
                ? "bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30"
                : "bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700"
            )}
            title={textCopyLabel || "Copiar texto"}
          >
            {isTextCopying ? (
              <CheckCircle2 className={textCopyLabel ? "w-3.5 h-3.5" : "w-4 h-4"} />
            ) : useClipboardIconForText ? (
              <ClipboardList className={textCopyLabel ? "w-3.5 h-3.5" : "w-4 h-4"} />
            ) : (
              <Copy className={textCopyLabel ? "w-3.5 h-3.5" : "w-4 h-4"} />
            )}
            {textCopyLabel && <span className="hidden sm:inline">{textCopyLabel}</span>}
          </Button>
        )}

        {_onDownloadImage && renderDownloadButtons()}
      </div>
    </div>
  );
};
