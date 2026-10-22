# Plan de Optimización de Rendimiento - Ciclistas y Draft

## Diagnóstico del Problema
Al cambiar a las pestañas de Ciclistas o Draft por primera vez, `useComputedStore` / `useAppComputations` ejecuta cálculos pesados sincrónicos sobre todo el conjunto de datos (resultados, carreras, elecciones, puntos y metadatos de ciclistas) bloqueando el hilo principal de renderizado. Además, faltaban transiciones y esqueletos de carga no bloqueantes.

## Estrategia de Solución ("Ambas soluciones combinadas")
1. **Optimización y Cache de Cálculos Pesados:**
   - Optimizar el almacenamiento en caché (`localStorage` o memoria) de los resultados computados en `useAppComputations` para evitar recalcular datos ya procesados si los archivos CSV no han cambiado.
   - Dividir los cálculos pesados usando `setTimeout` / `requestAnimationFrame` o procesamiento diferido no bloqueante (microtasks) cuando sea necesario.

2. **Mejora de la Experiencia de Carga (Skeletons y Suspense):**
   - Envolver `CyclistsView` y `DraftView` (y sus subcomponentes pesados) en `React.lazy` y límites de suspensión (`Suspense`) con `TableSkeleton` optimizados.
   - Asegurar transiciones fluidas con `framer-motion` o estados de carga inmediatos para que la UI responda instantáneamente al hacer clic en las pestañas.

## Pasos de Implementación
1. Revisar y optimizar `src/lib/hooks/useAppComputations.ts` para cachear resultados pesados de forma persistente y eficiente.
2. Implementar carga diferida (`React.lazy`) y componentes `Suspense` con esqueletos detallados en `CyclistsView` y `DraftView`.
3. Validar el rendimiento de cambio de pestañas y compilar/probar la aplicación.
