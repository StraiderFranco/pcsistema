# 04 — Sistema de Diseño UI/UX (Sin Estética Genérica de IA)

El usuario pidió explícitamente que el sistema se vea **bonito, muy interactivo, con buenas prácticas de Google Web**, usando **UnoCSS + Shadcn/ui (+ tokens tipo DaisyUI)**, pero **sin caer en la estética genérica de las apps actuales generadas por IA**.

---

## 1. Qué Evitaremos (Anti-Patrones "AI Slop")

Para que el proyecto tenga identidad propia de taller/configurador de hardware y no parezca una plantilla genérica:
- ❌ **NO** usar fondos oscuros con degradados morado-índigo/neón genéricos.
- ❌ **NO** llenar toda la pantalla de tarjetas flotantes con sombras difusas idénticas (`shadow-xl` por todos lados) ni textos decorativos vacíos.
- ❌ **NO** usar emojis como iconos principales de interfaz; usaremos iconografía técnica nítida (`Lucide` vía `@unocss/preset-icons`).
- ❌ **NO** usar tablas aburridas sin jerarquía visual cuando el usuario quiere ver **fotos reales de sus componentes**.

---

## 2. Identidad Visual: *"Precision Hardware Workbench"*

Inspirado en fichas técnicas de ingeniería, configuradores industriales limpios y software de taller moderno (líneas precisas, alto contraste, tipografía tabular para precios y códigos):

### Paleta de Colores (Tema Claro por defecto + Tema Oscuro Técnico conmutables)

**Modo Claro (Taller / Cotización Diurna — recomendado por defecto):**
- Fondo principal (`bg-canvas`): `#F6F7F5` (gris papel técnico cálido, cero blanco quemado)
- Superficie tarjetas (`bg-surface`): `#FFFFFF` con borde nítido `1px solid #E2E5E0`
- Texto principal (`text-ink`): `#121614` (carbón profundo)
- Texto secundario (`text-muted`): `#5B645F`
- Acento primario (`accent-primary`): `#0F766E` (*Teal* ingeniería — serio, fresco, distinto al azul/morado típico)
- Acento de acción / resaltado (`accent-amber`): `#D97706` (para alertas de **"Piezas Faltantes"**)
- Estado Comprado / Completo (`accent-ok`): `#15803D`

**Badges por Gama (Claridad inmediata):**
- **Gama Baja:** Verde pizarra / Gris técnico (`#475569` / `#F1F5F9`)
- **Gama Media:** Teal / Cian técnico (`#0F766E` / `#CCFBF1`)
- **Gama Alta:** Ámbar / Grafito dorado (`#B45309` / `#FEF3C7`)

### Tipografía
- **UI y Títulos:** `Plus Jakarta Sans` o `Space Grotesk` (técnica pero muy legible).
- **Precios, Códigos (`COT-2026-0001`), Wattajes y Totales:** `JetBrains Mono` con `tabular-nums` para que todas las columnas de precios queden alineadas verticalmente al centavo.

---

## 3. Cómo Conviven UnoCSS, Shadcn/ui y DaisyUI en el Código

1. **UnoCSS (`uno.config.ts`)** define los *design tokens* anteriores (`canvas`, `surface`, `ink`, `accent`, etc.), reglas atómicas compatibles con Tailwind (`presetWind3`) e iconos SVG en CSS (`presetIcons`).
2. **Shadcn/ui (Radix Primitives)** aporta los componentes interactivos complejos ya accesibles (`Dialog`, `Sheet`, `Select`, `Tabs`, `Command`, `Switch`, `Tooltip`) estilizados con nuestras clases de UnoCSS.
3. **Patrones Semánticos estilo DaisyUI (Shortcuts en UnoCSS):**
   En `uno.config.ts` creamos `shortcuts` limpios inspirados en la ergonomía de DaisyUI (`btn-workbench`, `badge-tier`, `stat-tile`, `slot-card`) para mantener el JSX limpio y consistente, sin cargar CSS global conflictivo.

---

## 4. Layout Interactivo Principal (3 Zonas Claras)

```text
┌──────────────────────────────────────────────────────────────────────┐
│ TOPBAR: Logo | Armado activo [COT-2026-0001] | Gama | Alcance | PDF  │
├──────────────────────────────────────────────┬───────────────────────┤
│ ZONA CENTRAL: Workbench de Componentes       │ PANEL DERECHO FIJO    │
│                                              │ (Resumen en Vivo)     │
│ [Tabs: Todos | Faltantes (2) | Comprados]    │                       │
│ [Switch: Solo PC / PC + Periféricos]         │ • Total: $1,245.00    │
│                                              │ • Faltantes: 2 req.   │
│ ┌─ Sección: Torre / PC ────────────────────┐ │ • Progreso: 78%       │
│ │ [Img] CPU: Ryzen 5 7600   $199  Amazon   │ │                       │
│ │ [Img] GPU: FALTANTE -> [+ Agregar pieza] │ │ Por Tienda:           │
│ │ [Img] RAM: 32GB DDR5      $98   DDTech   │ │  Amazon: $680 (4)     │
│ └──────────────────────────────────────────┘ │  DDTech: $565 (3)     │
│                                              │                       │
│ ┌─ Sección: Periféricos (si full_setup) ───┐ │ [Vista Previa PDF]    │
│ │ [Img] Monitor 24" 165Hz   $160  MercadoL │ │ [Descargar PDF]       │
│ └──────────────────────────────────────────┘ │                       │
└──────────────────────────────────────────────┴───────────────────────┘
```

### Interactividad Clave
- **Edición rápida en Panel Lateral (*Sheet*):** Al hacer clic en cualquier slot (faltante o lleno), se abre a la derecha sin perder el contexto del armado.
- **Pegar Imagen Directa (`Ctrl+V`):** Si estás viendo una foto en tu navegador, le das clic derecho *"Copiar imagen"* y en el formulario de la pieza presionas `Ctrl+V` para adjuntarla al instante.
- **Filtro Instantáneo "¿Qué me falta?":** Un clic filtra únicamente los slots obligatorios y opcionales pendientes.
- **Reordenamiento o Cambio de Modo en Vivo:** Cambiar el switch de *Solo PC* a *PC + Periféricos* recalcula instantáneamente el total y los ítems faltantes sin recargar la página.

---

## 5. Checklist de Calidad Google Web (web.dev)

- **LCP < 1.0s:** Sin dependencias pesadas en tiempo de ejecución; CSS generado estáticamente por UnoCSS.
- **CLS = 0:** Contenedores de imagen con `aspect-square` y tamaño fijo (`64x64px` en lista, `96x96px` en tarjeta) para evitar saltos al cargar.
- **Accesibilidad:** Todo accionable por teclado (`Tab`, `Enter`, `Esc` para cerrar drawer, `Ctrl+K` para buscar pieza o armado).
- **Estados vacíos útiles:** Cuando un slot está vacío, muestra claramente el botón *"Agregar [Nombre del componente]"* en lugar de un espacio roto.
