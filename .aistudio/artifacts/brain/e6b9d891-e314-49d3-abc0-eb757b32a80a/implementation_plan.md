# Plan de Implementación: Ranking General en Detalle de Ciclista

Incorporar el nuevo indicador **"Ranking General"** en la ficha resumen del componente `CyclistDetailView` justo después de **"Ranking Ronda"**, reflejando la posición del ciclista seleccionado en la clasificación global por puntos totales entre todos los ciclistas elegidos en el draft, con visualización de puesto y percentil (ej. `#4 (Top 5%)`).

---

## 1. Contexto y Requerimientos

- **Ubicación**: En `src/components/modals/CyclistDetailView.tsx`, dentro del bloque de métricas de la cabecera (junto a *Victorias*, *Carreras*, *Días Comp.* y justo tras *Ranking Ronda*).
- **Universo de cálculo**: Ciclistas seleccionados en el draft (`cyclistRoundMap` con ronda válida o asignados en `playerByCyclist`), ordenados descendentemente por sus `puntosTotales` acumulados en la temporada.
- **Formato solicitado**: Puesto con percentil, por ejemplo: `#4 (Top 2%)` o `#1 (Top 1%)`. Si el ciclista no pertenece al draft, se muestra `-` de manera análoga al ranking de ronda.
- **Jerarquía visual e iconos**:
  - Puesto 1 (`Top 1`): Trofeo dorado (`Trophy`) con texto `text-yellow-500`.
  - Puestos altos (`Top 10%` o top 5): `ChevronsUp` con texto `text-emerald-500`.
  - Puestos medios: `Minus` con texto `text-neutral-500`.
  - Puestos bajos: `ChevronsDown` con texto `text-orange-500` / `AlertTriangle` con texto `text-red-500`.
- **Integridad de diseño**: Mantener homogeneidad visual estricta con el resto de la cabecera del ciclista, respetando tipografías, etiquetas en mayúsculas (`text-[10px] text-neutral-500 uppercase font-bold tracking-wider text-nowrap`) y adaptación responsive.

---

## 2. Cambios Técnicos Propuestos

### Archivo: `src/components/modals/CyclistDetailView.tsx`

1. **Cálculo memoizado del ranking global de ciclistas del draft**:
   - Crear una lista memoizada con `useMemo` que ordene a todos los ciclistas del draft (`Object.keys(cyclistRoundMap).filter(c => cyclistRoundMap[c] && cyclistRoundMap[c] !== "-")`) de mayor a menor según `cyclistMetadata[c]?.puntosTotales || 0`.
   - Calcular la posición (`rank = idx + 1`) del ciclista seleccionado y el percentil:
     $$\text{percentil} = \max\left(1, \left\lceil \frac{\text{rank}}{\text{total}} \times 100 \right\rceil\right)$$
   - Formatear la cadena de texto: `#${rank} (Top ${percentil}%)`.

2. **Renderizado del indicador visual**:
   - Añadir el bloque contenedor justo después de `Ranking Ronda`:
     ```tsx
     <div className="flex flex-col gap-1">
       <span className="text-[10px] text-neutral-500 uppercase font-bold tracking-wider text-nowrap">
         Ranking General
       </span>
       <div className="flex items-center gap-1">
         {globalRankIcon}
         <span className={cn("text-lg font-bold leading-none", globalRankColor)}>
           {globalRankText}
         </span>
       </div>
     </div>
     ```

---

## 3. Verificación y Validación

1. **Pruebas de compilación y tipado**:
   - Ejecutar `lint_applet` (`tsc --noEmit`) para garantizar cero errores de TypeScript.
   - Ejecutar `compile_applet` para confirmar el build exitoso de Vite.
2. **Validación funcional y visual**:
   - Comprobar ciclistas de la ronda 1 y líderes generales (ej. Pogacar, Vingegaard) para verificar que reflejan `#1 (Top 1%)` con trofeo dorado.
   - Comprobar ciclistas de rondas intermedias y bajas para validar el cálculo del puesto y percentil.
   - Comprobar ciclistas "No draft" para confirmar que muestran `-` sin romper el diseño ni provocar errores de renderizado.
