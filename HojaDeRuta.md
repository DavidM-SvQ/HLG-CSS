# Hoja de Ruta — Fantasy Ciclismo HLG

Documento maestro de mejoras técnicas, de seguridad, rendimiento, diseño, analítica y nuevas funcionalidades.  
Iremos completando cada bloque de forma incremental, marcando `[x]` cada tarea verificada.

---

## Cómo proceder

Trabajaremos **fase por fase** y en **lotes pequeños** (1 a 3 tareas relacionadas por paso) para poder probar y validar sin romper nada:
1. Empezamos siempre por lo más crítico (**Fase 1: Seguridad y Bugs**).
2. Antes de pasar a la siguiente fase, verificamos compilación, lint y comportamiento real en la app.
3. Las tareas marcadas con `[Supabase SQL]` requieren ejecutar un script SQL en tu panel de Supabase además del cambio en código.

---

## Fase 1 — Seguridad y Bugs Críticos

### 1.1 Seguridad del Backend y APIs
- [x] **Mitigar SSRF en `/api/proxy-sheet` y `/api/fetch-first-cycling`** (`server.ts`, `server/security.ts` y `api/proxy-sheet.ts`):
  - Validar protocolo `https:` y lista blanca estricta de dominios (`docs.google.com`, `sheets.googleapis.com` para el proxy; `firstcycling.com` para el scraper).
  - Bloquear IPs privadas/locales, añadir `AbortController` con timeout (p. ej. 15s) y límite máximo de tamaño de respuesta.
  - Restringir `Access-Control-Allow-Origin` en lugar de `*`.
- [x] **Eliminar exposición de `GEMINI_API_KEY` en el cliente** (`vite.config.ts`):
  - Quitar `'process.env.GEMINI_API_KEY'` de `define` para no inyectar la clave en el bundle del navegador.
- [x] **Asegurar y corregir `/api/generate-narrative`** (`server.ts`):
  - Actualizar el modelo a `gemini-4-hydrogen` y actualizar `@google/genai` a la última versión.
  - Instanciar el cliente de forma compartida, validar tamaño del payload y añadir rate limiting + verificación de sesión admin.

### 1.2 Seguridad de Base de Datos (Supabase)
- [x] **[Supabase SQL] Endurecer políticas RLS** (`supabase-schema.sql` y SQL de ayuda en `AdminAnalyticsView.tsx`):
  - Creada tabla `public.admins` + función `public.is_admin()` y políticas idempotentes: lectura pública solo para datos deportivos (protegiendo `google_sheets_urls`, `ideas_tracker_rich` y `published_races`), escritura restringida a admin y `analytics_events` con inserción validada y lectura solo admin. *(Nota: pendiente de ejecutar `supabase-schema.sql` en el SQL Editor de tu proyecto Supabase).*
- [x] **Revisar bloqueo de auth en cliente** (`src/supabase.ts`):
  - Sustituido el bypass sin bloqueo por un mutex asíncrono en memoria por clave que serializa refrescos de token de forma segura sin provocar timeouts en iframes.

### 1.3 Bugs Funcionales Detectados
- [x] **Corregir cambio de temporada en `AppHeader.tsx`**:
  - Pasar `isSupabaseConfigured` a `setSelectedSeason(e.target.value, isSupabaseConfigured)` para que al cambiar de temporada descargue de Supabase si no existe caché local.
- [x] **Corregir firma de caché en `useAppComputations.ts`**:
  - Incluir `selectedSeason` y `updatedAt` de todos los archivos esenciales (`carreras`, `ciclistas`, `elecciones`, `equipos`, `puntos`, `resultados`) en `currentSig` para evitar servir cálculos obsoletos tras editar un baremo o carrera sin variar el número de filas.
- [x] **Unificar cálculo de puntos en `CyclistDetailView.tsx`**:
  - Eliminado el `pointsLookup` local sin alias; ahora consume directamente los detalles oficiales calculados en `useComputedStore` y el mapa `raceCategoryByName`.
- [x] **Corregir título hardcodeado en `DraftView.tsx`**:
  - Sustituido `"Draft 2026"` por `Draft ${selectedSeason}` usando `useDataStore`.
- [x] **Reemplazar `alert()` nativos por notificaciones `sonner`**:
  - Sustituidos los `alert(...)` en `src/lib/auth/AuthContext.tsx` y `src/lib/hooks/useGestionStartlists.ts` por `toast.success` / `toast.error`.
- [x] **Estabilizar `useUrlState.ts`**:
  - Refactorizado con cola de microtask por ruta (`pathname`) y reseteo garantizado de `skipSyncRef` para evitar condiciones de carrera entre múltiples filtros y la navegación Atrás/Adelante.

---

## Fase 2 — Limpieza del Repositorio, Dependencias y Tipado

- [x] **Limpiar la raíz del proyecto (~73 archivos residuales)**:
  - Eliminados los scripts temporales de parches, pruebas, volcados `.txt`, directorios `app/` y `scripts/`, `review.md` y archivos huérfanos de Firebase (`firebase-blueprint.json`, `firestore.rules`).
- [x] **Unificar configuración de proyecto**:
  - Conservado únicamente `package-lock.json` y la configuración flat de ESLint (`eslint.config.js`), eliminando `bun.lock` y `.eslintrc.json`.
- [x] **Depurar `package.json`**:
  - Eliminados 10 paquetes sin usar o incompatibles con React 19: `react-quill`, `idb-keyval`, `@tanstack/react-query`, `@tanstack/react-query-devtools`, `node-fetch`, `@types/node-fetch`, `playwright`, `@playwright/test`, `puppeteer` y `ts-morph`.
- [x] **Unificar utilidades de dominio duplicadas**:
  - Creado `src/lib/cyclingDomain.ts` con la detección canónica de Grandes Vueltas, Monumentos, abandonos y normalización de carreras, consumido desde `data-processing.ts`, `useAppComputations.ts` y `useSeasonMilestonesLogic.tsx`.
- [x] **Endurecer tipado TypeScript (base estructural)**:
  - Definidas interfaces estrictas por tabla (`CarreraRow`, `CiclistaRow`, `EleccionRow`, `EquipoRow`, `PuntoRow`, `ResultadoRow`, `StartlistEntry`, `ConfigItemRow`, logs tipados) en `src/lib/types.ts` y tipados `useComputedStore.ts`, `supabaseStorage.ts` y `useAppComputations.ts`. *(La sustitución progresiva de `any` en componentes antiguos continuará junto al refactor de Fase 3).*

---

## Fase 3 — Rendimiento y Escalabilidad

- [x] **Optimizar las suscripciones a Zustand sin selector**:
  - Sustituidos todos los `useDataStore()` y `useComputedStore()` completos por selectores atómicos y `useShallow` en todo `src/` para eliminar re-renders en cascada.
- [x] **Eliminar el doble cálculo de hitos (`useSeasonMilestonesLogic.tsx`)**:
  - Añadida caché compartida por referencia entre `MilestoneNotifier` y `SeasonMilestones` (incluyendo `files.configuracion`) y memoizado `SeasonMilestones` con `React.memo`.
- [x] **Mover el motor de cálculo (`useAppComputations.ts`) a un Web Worker**:
  - Extraído el motor puro a `src/lib/computations/computeSeasonData.ts` y ejecutado fuera del hilo principal con `src/lib/workers/appComputations.worker.ts` (con cancelación de peticiones obsoletas y fallback seguro).
  - Sustituida la caché en `sessionStorage` (límite ~5 MB) por persistencia en IndexedDB (`localforage`) con purga automática.
- [x] **Aligerar transiciones entre pestañas** (`PublicLayout.tsx`, `SeasonView.tsx`, `SeasonCyclistsTab.tsx`, `DraftView.tsx`, `DraftFantasmaView.tsx`):
  - Eliminado `filter: blur(4px)` y `AnimatePresence mode="wait"` sobre vistas pesadas, sustituyéndolos por transiciones ligeras de opacidad/desplazamiento (`0.16s`).
- [x] **Eliminar carga redundante de fuentes** (`src/index.css`):
  - Eliminado el `@import` de Google Fonts para `Inter` (que se sobrescribía con `Geist Variable`) dejando solo `JetBrains Mono` junto a `@fontsource-variable/geist`.
- [x] **Refactorizar componentes monolíticos (>600 líneas)**:
  - Divididos en subcomponentes memoizados (`React.memo`) y módulos/helpers dedicados: `ConfiguracionView.tsx`, `DailyPointsComparisonTable.tsx`, `EvolutionDateFilter.tsx`, `CyclistDetailView.tsx`, `RaceInfographicView.tsx` y `useSeasonReportData.ts`.
- [x] **[Supabase SQL] Agregación en servidor para `AdminAnalyticsView`**:
  - Añadida función RPC `public.get_analytics_summary` en `supabase-schema.sql` (con verificación `is_admin()`) y conectada en `useAdminAnalytics.ts` con fallback automático en cliente si aún no se ha ejecutado el SQL en Supabase.
- [ ] *(Medio/Largo plazo)* **Migración incremental de `global_files` (JSONB chunked) a tablas relacionales**:
  - Evaluar mover `resultados` a tabla Postgres indexada por temporada/carrera para no descargar megabytes completos en cada actualización de etapa.

---

## Fase 4 — Diseño Visual, Identidad y UX

- [x] **Identidad visual propia de ciclismo (Telemetría / Cuaderno de Ruta)**:
  - Evolucionada la interfaz hacia una paleta de carretera y maillots oficiales (asfalto/pizarra, amarillo líder, franja de Grandes Vueltas 4 colores y lectura tabular en `src/index.css`, `AppHeader`, `PublicLayout`, `ReportCard` y `MetricKpiCard`).
- [x] **Rediseñar el Hero Banner (`PublicLayout.tsx` + `HeroContextBanner.tsx`)**:
  - Portada completa con telemetría de temporada y fallback local SVG de perfil montañoso solo en `/season`, sustituida por una barra contextual compacta con última meta y próxima carrera en el resto de pestañas.
- [x] **Corregir controles segmentados y botones de pestañas**:
  - Eliminados los bordes dobles de `Button variant="outline"` dentro de pistas segmentadas en `AppHeader`, `AdminNav`, `SeasonView` (retirando además `sm:scale-105`), `DraftView` y `CyclistDetailFilters`.
- [x] **Modo Oscuro real con interruptor (`ThemeContext.tsx`)**:
  - Implementado interruptor Claro/Oscuro persistente en cabecera (móvil y escritorio) con script anti-parpadeo en `index.html`, `@custom-variant dark` en Tailwind v4 y clases `dark:*` nativas sin hacks de inversión.
- [x] **Reducir densidad visual en móvil (`ExportToolbar`, `CyclistDetailFilters`, `StartlistFilters`)**:
  - Filtros colapsables en móvil con contador de filtros activos y botón rápido de limpieza; menú desplegable único **"Exportar"** en móvil para copiar imagen/texto, descargar PNG y exportar por partes.
- [x] **Indicador de sincronización en segundo plano (`useDataStore.ts` + `AppHeader.tsx`)**:
  - Estado real de sincronización (`checking` / `syncing` / `synced` / `offline`) mostrado de forma discreta en la cabecera cuando se refrescan datos en segundo plano desde Supabase o se opera con caché local.
- [x] **Selector Lista / Tarjetas en móvil y contraste Claro/Oscuro pulido**:
  - Modo claro por defecto, contraste corregido en tarjetas/gráficas de ambos temas y selector global `Lista` (por defecto) / `Tarjetas` para tablas en móvil.
- [x] **Iconografía Pixel Art ciclista y Salón de la Fama (`PixelArtIcons.tsx`, `HallOfFameView.tsx`, `AdminHallOfFameView.tsx`)**:
  - Emblemas, trofeos, medallas y maillots en pixel art integrados en cabecera, portadas, clasificaciones y Salón de la Fama.
  - Histórico completo por temporadas con aislamiento de datos para futuras temporadas (2027+), captura de podio y premios en un clic (excluyendo `No draft`), sugerencias automáticas desde el Excel, tooltips explicativos y botones de compartir (texto/PNG).

---

## Fase 5 — Nuevas Métricas y Analítica Avanzada (Con los datos actuales)

### 5.1 Estrategia de Mánagers y Draft (`Draft → Estrategia`)
- [x] **VOR / Eficiencia de Draft por Ronda (`Puntos − Mediana de su Ronda`)**:
  - Ranking objetivo de *Robos del Draft* y *Bluffs del Draft* con filtros por ronda y equipo, más clasificación de VOR acumulado por mánager (`StrategyVorSection.tsx`).
- [x] **Índice de Dependencia / Concentración**:
  - `% de puntos del Top-1 y Top-3`, índice Herfindahl (`HHI`), número efectivo de líderes y perfil (`Bloque Sólido` / `Equilibrado` / `Dependiente de Líder`).
- [x] **ADN del Equipo (Radar Chart por especialidad)**:
  - Radar interactivo comparando cualquier equipo contra la **Media de la Liga** u otro rival por tipo de carrera (**Grandes Vueltas, Monumentos, Clásicas 1.x, Vueltas 1 Sem.**) y por tipo de puntuación (**Etapas, Generales CG, Clásicas 1 Día, Maillots**).
- [x] **Regularidad vs. Explosividad**:
  - Desviación estándar, coeficiente de variación (`CV %`), carreras puntuando y peso de la mejor carrera para clasificar equipos `Diésel` vs. `Francotirador`.
- [x] **Tasa de Conversión de Startlist**:
  - Cruce entre `startlist` y carreras con resultados reales: `% de corredores alineados que puntúan` y `puntos medios por corredor convocado`.
- [x] **Índice de Mala Suerte (Impacto de Abandonos)**:
  - Conteo deduplicado de `DNF/DNS/OTL/DSQ/OOT` por equipo, bajas tempranas, estimación de días de competición perdidos y desglose desplegable por ciclista/carrera.
- [x] **Clasificación Generacional ("Maillot Blanco de Mánagers")**:
  - Gráfica apilada (`%` o `pts`) y ranking por tramos de edad (`Sub-25`, `26–29`, `30+`), edad media ponderada y mejor corredor Sub-25 por equipo (alineado con el criterio oficial del Salón de la Fama).

### 5.2 Rendimiento de Ciclistas y Carreras
- [ ] **Factor "Clutch" en Grandes Vueltas**:
  - Comparativa de puntos en Semana 1 (Et. 1–7) vs. Semana 2 (Et. 8–14) vs. Semana 3 (Et. 15–21 + CG).
- [ ] **Tasa de Puntuación por Día (`días puntuando / días competidos`)**:
  - Métrica complementaria al PPD bruto para detectar regularidad real frente a picos de una sola CG.
- [ ] **Índice "Poulidor" (Casi-éxitos)**:
  - Ranking de ciclistas y mánagers con más podios/Top-5 sin victoria de etapa o carrera.
- [ ] **Ritmo Proyectado y Paridad de la Liga**:
  - Proyección de puntos a final de temporada, jornadas vestido de líder por mánager y margen medio de victoria por categoría.

### 5.3 Analítica de Producto (`AdminAnalyticsView`)
- [ ] **Eventos de interés real de la liga**:
  - Registrar equipos, ciclistas y carreras más consultados y qué tablas/infografías se exportan o comparten más.
- [ ] **Panel de Salud de Datos**:
  - Métrica visible en Admin de `% de filas sin asignar`, carreras en `startlist` sin clasificación final y avisos de nombres no normalizados.

---

## Fase 6 — Nuevas Funcionalidades de Alto Impacto

- [ ] **Activar Cronista IA + Caché en Supabase**:
  - Conectar el endpoint `/api/generate-narrative` a `RaceAnalysis` con botón para el admin, guardando la crónica generada en Supabase para lectura instantánea de todos los mánagers sin gastar cuota repetida.
  - Añadir generador de **Previas de Carrera IA** basado en `startlist` + historial de los corredores convocados.
- [ ] **Buscador Global Instantáneo (`Cmd+K` / `Ctrl+K`)**:
  - Aprovechar `cmdk` (ya instalado) para saltar en milisegundos a cualquier ciclista, equipo, carrera o startlist desde cualquier pantalla.
- [ ] **Predictor de Carrera (xPts antes de la salida)**:
  - Calcular puntos esperados por equipo a partir de la `startlist`, el histórico de rendimiento de cada corredor en esa categoría y el baremo de puntos.
- [ ] **Liga Cara a Cara (H2H) y Matriz de Rivalidades**:
  - Matriz `N × N` entre mánagers (duelos ganados/perdidos por carrera o etapa) + tabla de clasificación virtual H2H.
- [ ] **Modo "Mi Equipo" (Seguimiento Personalizado)**:
  - Permitir marcar equipo favorito (persistido en `localStorage` o perfil) para resaltarlo en todas las vistas y mostrar un resumen rápido de sus próximos corredores convocados y puntos recientes.
- [ ] **Radar de Agentes Libres + Simulador "¿Y si...?"**:
  - Panel de mejores corredores `No draft` por mes, Sub-23 y categoría + simulador de impacto en tabla si un mánager hubiese fichado a X en una ronda concreta.
- [ ] **Comparador Multi-Temporada**:
  - Comparar la curva acumulada de un mánager o ciclista entre temporadas (p. ej. 2026 vs. 2027) a la misma fecha del calendario.
