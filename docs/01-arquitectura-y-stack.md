# 01 — Arquitectura y Stack Tecnológico

Este documento define las decisiones técnicas para construir un sistema **100% local**, **altamente reactivo**, **visualmente distintivo** (lejos de las plantillas genéricas típicas generadas por IA) y fácil de mantener para un usuario.

---

## 1. Análisis de Librerías UI y CSS solicitadas

El usuario planteó evaluar **Material UI (MUI)**, **Tailwind CSS**, **Shadcn/ui**, **DaisyUI** y **UnoCSS**. A continuación se explica cómo funciona cada una y cómo combinarlas sin generar conflictos ni código pesado:

| Tecnología | Qué es realmente | Ventajas para este proyecto | Desventajas / Riesgo |
| :--- | :--- | :--- | :--- |
| **MUI (Material UI)** | Suite completa de componentes con Material Design + CSS-in-JS (Emotion). | Componentes listos y accesibles desde el día 1. | Estética muy corporativa/"Google Forms"; difícil de personalizar hacia un estilo *PC Hardware* único; mayor peso en runtime. |
| **Tailwind CSS** | Framework utility-first basado en clases atómicas. | Control total del diseño, excelente ecosistema. | Requiere construir o traer componentes accesibles aparte. |
| **UnoCSS** | Motor CSS atómico instantáneo (compatible con sintaxis Tailwind, `attributify`, iconos en CSS y presets). | **Más rápido que Tailwind**, ligero, soporta `presetWind3` (clases Tailwind), `presetIcons` (iconos SVG puros sin JS extra) y presets comunitarios de DaisyUI. | No trae lógica JS de modales/selects por sí solo. |
| **Shadcn/ui** | Colección de componentes accesibles (basados en **Radix UI** o Base UI) cuyo código vive en tu proyecto. | Control total del código, accesibilidad WAI-ARIA real (teclado, foco, screen readers), cero *lock-in*. | Por defecto usa Tailwind; requiere adaptar clases mínimas si se usa UnoCSS (100% compatible con `presetWind3`). |
| **DaisyUI** | Plugin de componentes semánticos (`btn`, `card`, `badge`, `drawer`, `steps`) + sistema de temas. | Acelera tarjetas, badges de estado, tablas y temas claro/oscuro sin escribir cientos de clases. | Si se usa sin personalizar tokens, puede verse genérico; mezclar clases de DaisyUI + Shadcn en el mismo elemento ensucia el HTML. |

### Decisión Recomendada (Lo mejor de ambos mundos, sin conflictos)

En lugar de instalar MUI + Tailwind + DaisyUI + Shadcn todos compitiendo entre sí (lo que rompe estilos y duplica CSS), usaremos una arquitectura **limpia y compatible**:

1. **Motor CSS: `UnoCSS`** con:
   - `@unocss/preset-wind3` (sintaxis compatible con Tailwind / Shadcn).
   - `@unocss/preset-icons` (iconos Lucide/Tabler compilados como CSS puro).
   - `unocss-preset-daisy` *(opcional y acotado)* **o** tokens semánticos propios inspirados en DaisyUI para temas y estados (`badge`, `steps`, `stats`) sin colisionar con los primitivos interactivos.
2. **Componentes Interactivos: `Shadcn/ui` (Radix Primitives + Lucide Icons)**
   - Usaremos **Shadcn/ui** para todo lo que requiere interactividad compleja y accesibilidad impecable: `Dialog`, `Sheet/Drawer`, `Select`, `Command` (buscador rápido `Ctrl+K`), `Tabs`, `Tooltip`, `Popover`, `Switch`.
   - Personalizaremos sus variantes (`cva`) con nuestra estética propia (*Precision Hardware Workbench*) para que **no parezca una plantilla estándar de IA**.
3. **Por qué descartamos MUI como base principal:**
   - MUI inyecta estilos en runtime y fuerza la estética Material estándar. Para un cotizador visual de hardware con tarjetas de piezas, fotos, barras de progreso y vista previa de PDF, **UnoCSS + Shadcn/ui (Radix)** da mucha mayor libertad estética, mejor rendimiento (Core Web Vitals) y menor tamaño de bundle.

---

## 2. Arquitectura General (Local-First)

Dado que el sistema correrá **en local para una persona** (con posibilidad de crecer a multiusuario o escritorio en el futuro), existen dos opciones viables. Se elige la **Opción A** como arquitectura principal por seguridad de imágenes y PDF.

### Opción A (Recomendada): App Web Local + Micro-Backend Node + SQLite en Disco

```text
┌─────────────────────────────────────────────────────────────┐
│  Frontend React 19 + TypeScript + Vite + UnoCSS + Shadcn    │
│  (TanStack Query / Zustand para reactividad instantánea)    │
└───────────────────────────┬─────────────────────────────────┘
                            │ HTTP Local (localhost:3001)
┌───────────────────────────▼─────────────────────────────────┐
│  Backend Local ligero (Hono + Node.js)                      │
│  ├─ API REST tipada (CRUD Armados, Piezas, Tiendas, Slots)  │
│  ├─ Almacenamiento de imágenes reales en ./data/uploads/    │
│  └─ SQLite embebido (better-sqlite3 + Drizzle ORM)          │
└─────────────────────────────────────────────────────────────┘
```

**¿Por qué esta arquitectura es ideal para tu caso?**
- **Cero pérdida de datos:** Todo vive en una carpeta `data/` (`pcsistema.db` + `uploads/`). Si limpias el caché del navegador, tus cotizaciones e imágenes **no se borran**.
- **Imágenes reales y rápidas:** Subes o pegas una foto (Ctrl+V), se optimiza/guarda en disco (`data/uploads/<id>.webp` o `.png`/`.jpg`) y el PDF siempre la encuentra sin errores CORS de enlaces externos caídos.
- **Respaldo trivial:** Copias la carpeta `data/` a un USB o nube y tienes todo respaldado.
- **Un solo comando para arrancar:** `pnpm dev` levanta frontend y backend local juntos.

> **Nota sobre Opción B (100% Navegador sin servidor):** Si en algún momento se quisiera cero Node en ejecución, puede adaptarse a **IndexedDB (`Dexie.js`)** guardando imágenes como `Blob` en el navegador. Sin embargo, para manejar decenas de imágenes de componentes y generar PDFs estables, **SQLite + archivos en disco** es muy superior.

---

## 3. Base de Datos e Identificadores

### Base de Datos: **SQLite + Drizzle ORM**
- **SQLite (`better-sqlite3`)**: Síncrono, ultrarrápido en local, sin instalar servidores externos (no requiere Postgres ni MySQL corriendo), soporta transacciones ACID, llaves foráneas y búsqueda de texto.
- **Drizzle ORM**: Tipado estricto de TypeScript de punta a punta, migraciones SQL limpias y cero magia oculta.

### Sistema de Identificadores (IDs)
Usaremos **dos niveles de identificación** para combinar integridad técnica con legibilidad humana:

1. **ID Técnico Interno (`UUIDv7`):**
   - Ejemplo: `0193a8f2-4c1b-7d2a-9e01-8f3c21a0b412`
   - Ordenable cronológicamente (mejor rendimiento de índices en SQLite que UUIDv4 aleatorio) y único globalmente si en el futuro sincronizas dos PCs.
2. **Código Legible de Cotización (`quote_code`):**
   - Ejemplo: `COT-2026-0001`, `COT-2026-0002`
   - Visible en la UI y en el encabezado del PDF exportado para identificar rápido cada presupuesto.

---

## 4. Reactividad y Gestión de Estado

Para que la interfaz se sienta **inmediata y fluida** (sin recargas ni esperas):
- **React 19 + TypeScript**
- **TanStack Query (React Query):** Caché inteligente, *optimistic updates* (al cambiar un precio o marcar una pieza como "Comprada", el total general y el porcentaje de completado se actualizan al instante en pantalla).
- **React Hook Form + Zod:** Validación limpia de precios, cantidades, URLs de tiendas y archivos de imagen.
- **Recharts o barras SVG propias ligeras:** Para mostrar el desglose visual del presupuesto (ej. cuánto % del presupuesto se va en GPU vs CPU vs Periféricos).

---

## 5. Generación de PDF

### Tecnología elegida: **`@react-pdf/renderer`** (con vista previa interactiva en UI)

**Por qué `@react-pdf/renderer` y no solo `window.print()`:**
- `window.print()` depende del navegador del usuario, puede cortar tarjetas a la mitad entre páginas, ocultar fondos de color o variar márgenes entre Chrome/Edge/Firefox.
- **`@react-pdf/renderer`** permite diseñar el PDF con componentes declarativos (`<Document>`, `<Page>`, `<View>`, `<Text>`, `<Image>`), garantizando:
  - Saltos de página controlados (`wrap={false}` en cada tarjeta/fila de componente).
  - Imágenes incrustadas con alta nitidez desde disco local.
  - Numeración automática (`Página 1 de 2`), encabezados y pie de página fijos.
  - Descarga directa con nombre estructurado: `Cotizacion-COT-2026-0001-Gama-Media.pdf`.
- Como complemento, la UI tendrá un **Panel de Vista Previa PDF en vivo** antes de descargar.

---

## 6. Alineación con Buenas Prácticas Google Web

Siguiendo los estándares modernos de **Google Web / web.dev**:
- **Rendimiento (Core Web Vitals):** Imágenes comprimidas/redimensionadas al subir, carga diferida (*lazy loading*) en galería de armados, CSS atómico estático con UnoCSS (LCP < 1s en local).
- **Accesibilidad (a11y):** Navegación completa por teclado, foco visible, contraste mínimo WCAG AA (4.5:1), etiquetas `aria-*` provistas por Radix/Shadcn.
- **Progressive Enhancement / Resiliencia:** Autoguardado local, validación clara de formularios, confirmación antes de borrar, soporte de pegado de imágenes desde portapapeles (`Ctrl+V`).
