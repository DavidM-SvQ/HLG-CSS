import { ErrorBoundary } from "./components/ErrorBoundary";
import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';
import { AuthProvider } from './lib/auth/AuthContext';
import { TooltipProvider } from './components/ui/tooltip';
import { ThemeProvider } from './lib/theme/ThemeContext';

// Register PWA Service Worker in production; unregister any stale dev SW in development
if (typeof window !== "undefined" && "serviceWorker" in navigator) {
  if (import.meta.env.DEV) {
    navigator.serviceWorker
      .getRegistrations()
      .then((registrations) => {
        registrations.forEach((reg) => {
          reg.unregister().catch(() => {});
        });
      })
      .catch(() => {});
  } else {
    try {
      const hadController = Boolean(navigator.serviceWorker.controller);
      let reloadingFromSwUpdate = false;
      navigator.serviceWorker.addEventListener("controllerchange", () => {
        if (!hadController || reloadingFromSwUpdate) return;
        const rootEl = document.getElementById("root");
        if (rootEl && rootEl.childElementCount === 0) {
          reloadingFromSwUpdate = true;
          window.location.reload();
        }
      });

      registerSW({
        immediate: true,
        onRegisteredSW(_swUrl, registration) {
          if (!registration) return;
          // Check for SW updates every 60 minutes while app stays open
          window.setInterval(() => {
            registration.update().catch(() => {});
          }, 60 * 60 * 1000);
        },
        onRegisterError(err) {
          console.warn("[PWA] Service worker registration skipped:", err);
        },
      });
    } catch {
      // Ignore in restricted iframe/sandbox contexts
    }
  }
}

if (typeof window.ResizeObserver !== "undefined") {
  const _ResizeObserver = window.ResizeObserver;
  window.ResizeObserver = class ResizeObserver extends _ResizeObserver {
    constructor(callback: ResizeObserverCallback) {
      super((entries, observer) => {
        window.requestAnimationFrame(() => {
          try {
            callback(entries, observer);
          } catch (e) {
            // ignore
          }
        });
      });
    }
  };
}

const originalError = console.error;
console.error = (...args) => {
  if (
    typeof args[0] === "string" &&
    args[0].includes("ResizeObserver loop")
  ) {
    return;
  }
  originalError(...args);
};

window.onerror = function (message, source, lineno, colno, error) {
  const msgStr = typeof message === "string" ? message : "";
  if (
    msgStr.includes("ResizeObserver") ||
    msgStr.includes("WebSocket") ||
    msgStr.includes("vite")
  ) {
    return true; 
  }
  console.error("Global Error:", message, error);
  return false;
};

window.addEventListener("unhandledrejection", (e) => {
  const reason = e.reason?.message || String(e.reason || "");
  if (
    reason.includes("WebSocket") ||
    reason.includes("vite") ||
    reason.includes("ResizeObserver") ||
    reason.includes("aborted") ||
    reason.includes("canceled")
  ) {
    e.preventDefault();
    return;
  }
  console.warn("Unhandled promise rejection:", e.reason);
});

document.title = "Fantasy Ciclismo HLG";

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <TooltipProvider>
            <ErrorBoundary><App /></ErrorBoundary>
          </TooltipProvider>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  </StrictMode>,
);
