import React, { useState, useEffect, Suspense } from "react";
import { Toaster } from "sonner";
import { useDataStore } from "./lib/stores/useDataStore";
import { useShallow } from "zustand/react/shallow";
import { useAppComputations } from "./lib/hooks/useAppComputations";
import { AlertCircle } from "lucide-react";
import { AppHeader } from "./components/AppHeader";
import { OfflineIndicator } from "./components/ui/OfflineIndicator";
import { useLocation } from "react-router-dom";
import { TableSkeleton } from "./components/ui/Skeleton";

import { supabase } from "./supabase";
import { useAuth } from "./lib/auth/AuthContext";

import { AppState, FileState } from "./lib/types";

import { usePageView } from "./lib/analytics/usePageView";
import { Button } from "./components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "./components/ui/dialog";

import { ErrorBoundary } from "./components/ErrorBoundary";
import { useTheme } from "./lib/theme/ThemeContext";
import { lazyWithRetry } from "./lib/utils/lazyWithRetry";

const PublicLayout = lazyWithRetry(() => import("./components/layouts/PublicLayout").then(m => ({ default: m.PublicLayout })));
const AdminLayout = lazyWithRetry(() => import("./components/layouts/AdminLayout").then(m => ({ default: m.AdminLayout })));
const MilestoneNotifier = lazyWithRetry(() => import("./components/MilestoneNotifier").then(m => ({ default: m.MilestoneNotifier })));
const RecapNotifier = lazyWithRetry(() => import("./components/recap/RecapNotifier").then(m => ({ default: m.RecapNotifier })));
const GlobalCommandPalette = lazyWithRetry(() => import("./components/search/GlobalCommandPalette").then(m => ({ default: m.GlobalCommandPalette })));

export default function App() {
  const location = useLocation();
  
  
  
  

  const {
    user,
    isAuthReady,
    isLoggingIn,
    showFrameWarning,
    setShowFrameWarning,
    isAdmin,
    isSupabaseConfigured,
    handleLogin,
    handleLogout
  } = useAuth();
  
  const [view, setView] = useState<"public" | "admin">("public");
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [mountNotifier, setMountNotifier] = useState(false);

  // Defer secondary MilestoneNotifier chunk slightly to smooth initial dev request burst
  useEffect(() => {
    const timer = window.setTimeout(() => setMountNotifier(true), 1500);
    return () => window.clearTimeout(timer);
  }, []);

  // Global keyboard shortcut to open lazy Command Palette (Cmd+K / Ctrl+K / "/")
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandPaletteOpen((prev) => !prev);
        return;
      }
      if (e.key === "/" && !e.metaKey && !e.ctrlKey && !e.altKey) {
        const target = e.target as HTMLElement | null;
        const tag = target?.tagName?.toLowerCase();
        const isEditable =
          tag === "input" ||
          tag === "textarea" ||
          tag === "select" ||
          target?.isContentEditable;
        if (!isEditable) {
          e.preventDefault();
          setCommandPaletteOpen(true);
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);
  
  
  
  
  

  
  
  
  

  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  
  


  
  


  // Info tab states
  
  const { files, fetchGlobalFile, initializeGlobalFiles } = useDataStore(useShallow((s) => ({
    files: s.files,
    fetchGlobalFile: s.fetchGlobalFile,
    initializeGlobalFiles: s.initializeGlobalFiles,
  })));

  useAppComputations();
  const currentTabName = location.pathname.split("/")[1] || "season";
  
  useEffect(() => {
    document.title = "Fantasy Ciclismo HLG";
  }, []);

  // Extract URL parameters for analytics
  const searchParams = new window.URLSearchParams(location.search);
  const selectedTeam = searchParams.get("selected_team");
  const selectedRace = searchParams.get("race") || searchParams.get("selected_race");
  const selectedCyclist = searchParams.get("selected_cyclist");
  const activeSubTab =
    searchParams.get("seasonSubTab") ||
    searchParams.get("draftSubTab") ||
    searchParams.get("cyclistsSubTab");

  usePageView("app_navigation", {
    publicTab: activeSubTab ? `${currentTabName}-${activeSubTab}` : currentTabName,
    baseTab: currentTabName,
    view,
    ...(selectedTeam && { selectedTeam }),
    ...(selectedRace && { selectedRace }),
    ...(selectedCyclist && { selectedCyclist }),
  });

  // Removed isAdmin and isSupabaseConfigured (handled by AuthProvider)

  // Auth listener removed (handled by AuthProvider)




  // Automatically switch view mode based on admin status and current route
  useEffect(() => {
    if (!isAdmin) {
      setView("public");
    } else {
      const publicPaths = ["/season", "/race", "/startlist", "/team", "/cyclists", "/ciclistas", "/draft", "/hall-of-fame", "/info"];
      const isPublicPath = publicPaths.some(path => location.pathname.startsWith(path));
      if (isPublicPath) {
        setView("public");
      } else if (location.pathname.startsWith("/admin") || location.pathname === "/") {
        setView("admin");
      }
    }
  }, [isAdmin, location.pathname]);

  const essentialFiles = ["carreras", "ciclistas", "elecciones", "equipos", "puntos", "resultados"];
  const allFilesUploaded = essentialFiles.every(
    (key) => files[key as keyof AppState].data !== null,
  );

  // Removed the useEffect for calculatePoints as it is now handled by useAppComputations

  // Supabase sync for global files
  useEffect(() => {
    // Always initialize to load any cached localforage data
    initializeGlobalFiles(isSupabaseConfigured);

    if (!isAuthReady || !isSupabaseConfigured) {
      return;
    }

    // Real-time subscription
    const channel = supabase
      .channel("global_files_changes")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "global_files",
        },
        (payload) => {
          const id = (payload.new as any)?.id || (payload.old as any)?.id;
          if (id && typeof id === "string" && !id.includes("__chunk_")) {
            fetchGlobalFile(id as keyof AppState, false, isSupabaseConfigured);
          }
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [isAuthReady, isSupabaseConfigured, initializeGlobalFiles, fetchGlobalFile]);

  // Login handler removed (handled by AuthProvider)

  // Logout handler removed (handled by AuthProvider)

  





























{/* Removed dead routines */}


  

  const lastUpdatedDates = (Object.values(files) as FileState[])
    .map((f) => (f.updatedAt ? new Date(f.updatedAt).getTime() : 0))
    .filter((t) => t > 0);
  const lastUpdated =
    lastUpdatedDates.length > 0
      ? new Date(Math.max(...lastUpdatedDates))
      : null;

  


  const { theme } = useTheme();

  return (
    <ErrorBoundary>
    <div className="min-h-screen bg-[#f5f6f8] dark:bg-[#121418] text-slate-900 dark:text-slate-100 font-sans selection:bg-amber-200 dark:selection:bg-amber-500/30 relative flex flex-col transition-colors duration-200">
      <div className="fixed inset-0 z-0 pointer-events-none opacity-[0.28] dark:opacity-[0.08]" style={{ backgroundImage: "radial-gradient(#94a3b8 1px, transparent 1px)", backgroundSize: "24px 24px" }} />
      
      <div className="relative z-10 flex-1 flex flex-col">
        <Toaster position="top-center" richColors theme={theme} />
        {mountNotifier && (
          <Suspense fallback={null}>
            <MilestoneNotifier />
            <RecapNotifier />
          </Suspense>
        )}
        <OfflineIndicator />
          
          <Dialog open={showFrameWarning} onOpenChange={setShowFrameWarning}>
          <DialogContent className="sm:max-w-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl rounded-2xl">
            <DialogTitle className="sr-only">Autenticación pausada</DialogTitle>
            <div className="flex flex-col">
              <div className="flex items-start justify-between mb-4">
                <div className="bg-amber-100 dark:bg-amber-500/15 p-2.5 rounded-full">
                  <AlertCircle className="w-6 h-6 text-amber-600 dark:text-amber-400" />
                </div>
              </div>
              
              <h3 className="text-xl font-semibold text-slate-900 dark:text-slate-100 mb-2">
                Autenticación pausada
              </h3>
              <p className="text-slate-600 dark:text-slate-300 text-sm mb-6 leading-relaxed">
                El navegador está bloqueando la ventana emergente (pop-up) de inicio de sesión de Google.
              </p>
              
              <div className="bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-xl p-4 mb-6">
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100 mb-2">Pasos para iniciar sesión:</p>
                <ol className="text-sm text-slate-700 dark:text-slate-300 list-decimal pl-4 space-y-1">
                  <li>Permite las ventanas emergentes para este sitio en la configuración de la barra de direcciones de tu navegador (arriba a la derecha).</li>
                  <li>Vuelve a hacer click en "Iniciar sesión".</li>
                </ol>
              </div>
              
              <div className="flex justify-end">
                <Button variant="default" 
                  onClick={() => setShowFrameWarning(false)}
                  className="px-4 py-2 bg-slate-900 dark:bg-amber-400 text-white dark:text-slate-950 font-medium rounded-xl hover:bg-slate-800 dark:hover:bg-amber-300 transition-colors"
                >
                  Entendido
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        <AppHeader 
          view={view}
          setView={setView}
          lastUpdated={lastUpdated}
          onOpenSearch={() => setCommandPaletteOpen(true)}
        />

        {commandPaletteOpen && (
          <Suspense fallback={null}>
            <GlobalCommandPalette
              open={commandPaletteOpen}
              onOpenChange={setCommandPaletteOpen}
              setView={setView}
            />
          </Suspense>
        )}

        <main className="max-w-7xl mx-auto w-full px-4 md:px-6 py-4 md:py-7 flex-1">
          {!isSupabaseConfigured && (
            <div className="mb-8 bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 rounded-2xl p-6 flex items-start gap-4 shadow-sm">
              <AlertCircle className="w-6 h-6 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <div>
                <h3 className="text-amber-900 dark:text-amber-200 font-bold">
                  Configuración de Supabase pendiente
                </h3>
                <p className="text-amber-700 dark:text-amber-300/90 text-sm mt-1">
                  Para que la sincronización de datos funcione, debes configurar
                  las variables de entorno
                </p>
              </div>
            </div>
          )}

          <Suspense fallback={<div className="p-8 bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800"><TableSkeleton rows={8} /></div>}>
            {view === "admin" ? (
              <AdminLayout />
            ) : (
              <PublicLayout />
            )}
          </Suspense>
        </main>
      </div>
    </div>
    </ErrorBoundary>
  );
}
