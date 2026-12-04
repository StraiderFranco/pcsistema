# 06 — Estructura del Proyecto y Roadmap de Implementación

Guía paso a paso para arrancar el código del proyecto en `d:\apigit\pcsistema` una vez aprobada esta documentación.

---

## 1. Estructura de Carpetas Propuesta

```text
pcsistema/
├── docs/                           # Documentación arquitectónica y funcional
│   ├── 01-arquitectura-y-stack.md
│   ├── 02-requisitos-y-flujos.md
│   ├── 03-modelo-de-datos.md
│   ├── 04-sistema-de-diseno-ui.md
│   ├── 05-motor-pdf-cotizacion.md
│   └── 06-roadmap-y-estructura.md
├── data/                           # Datos locales persistentes (ignorado en git)
│   ├── pcsistema.db                # Base de datos SQLite
│   └── uploads/                    # Imágenes locales de componentes por armado
├── shared/                         # Tipos y catálogos compartidos Front/Back
│   ├── catalog.ts                  # Definición de slots (torre y periféricos) por gama
│   └── schemas.ts                  # Validaciones Zod + tipos TypeScript
├── server/                         # Micro-backend local (Hono + Node + SQLite)
│   ├── index.ts                    # Servidor HTTP local + estáticos /uploads
│   ├── db/
│   │   ├── client.ts               # Conexión better-sqlite3 + Drizzle
│   │   ├── schema.ts               # Tablas builds, build_items, stores, library
│   │   └── seed.ts                 # Tiendas de ejemplo iniciales (opcional)
│   ├── routes/
│   │   ├── builds.ts               # CRUD de armados y cálculo de totales
│   │   ├── items.ts                # Actualizar slots, estados y piezas faltantes
│   │   ├── stores.ts               # CRUD de tiendas / lugares de compra
│   │   └── uploads.ts              # Subida local (archivo, Ctrl+V o descarga desde URL)
│   └── utils/
│       └── ids.ts                  # Generador UUIDv7 y quote_code (COT-YYYY-NNNN)
├── src/                            # Frontend React 19 + Vite + UnoCSS + Shadcn
│   ├── main.tsx
│   ├── App.tsx
│   ├── components/
│   │   ├── ui/                     # Primitivos Shadcn/Radix adaptados a UnoCSS
│   │   ├── layout/                 # Topbar, navegación, selector de tema
│   │   ├── builds/                 # Lista de armados, modal crear armado
│   │   ├── workbench/              # Checklist de slots, tarjetas con foto, filtros
│   │   ├── editor/                 # Drawer lateral para editar pieza + Dropzone/Ctrl+V
│   │   ├── summary/                # Panel derecho en vivo (totales, faltantes, por tienda)
│   │   └── pdf/                    # Documento @react-pdf/renderer + Modal Vista Previa
│   ├── hooks/                      # Hooks TanStack Query (useBuilds, useItems, useStores)
│   └── lib/                        # Formateo de moneda, utilidades de diseño
├── uno.config.ts                   # Tokens, shortcuts estilo DaisyUI y presetWind3/Icons
├── drizzle.config.ts               # Configuración de migraciones SQLite
├── vite.config.ts                  # Proxy /api y /uploads hacia localhost:3001
└── package.json
```

---

## 2. Stack de Paquetes a Instalar (Cuando Empecemos el Código)

- **Core Frontend:** `react`, `react-dom`, `typescript`, `vite`, `@tanstack/react-query`, `react-hook-form`, `zod`
- **Estilos e Iconos:** `unocss`, `@unocss/preset-wind3`, `@unocss/preset-icons`, `@iconify-json/lucide`, `clsx`, `class-variance-authority`
- **Primitivos Accesibles (Shadcn/ui base):** `@radix-ui/react-dialog`, `@radix-ui/react-select`, `@radix-ui/react-tabs`, `@radix-ui/react-switch`, `@radix-ui/react-tooltip`, `cmdk`
- **PDF:** `@react-pdf/renderer`
- **Backend Local & DB:** `hono`, `@hono/node-server`, `better-sqlite3`, `drizzle-orm`, `drizzle-kit`, `uuidv7` (o `uuid`), `sharp` (optimización de imágenes a JPG/PNG nítidos)

---

## 3. Roadmap por Fases

### Fase 1 — Cimientos, Base de Datos y API Local
- Inicializar `package.json`, TypeScript, Vite y Hono.
- Configurar SQLite + Drizzle ORM y crear tablas (`builds`, `build_items`, `stores`, `component_library`).
- Implementar generador de `UUIDv7` y `COT-YYYY-NNNN`.
- Implementar catálogo de slots (`tower_only` vs `full_setup` y reglas por gama `low` / `mid` / `high`).

### Fase 2 — Diseño UI (*Workbench*) y Gestión de Armados
- Configurar `uno.config.ts` con tokens *Precision Hardware Workbench*, tema claro/oscuro y shortcuts.
- Crear vista principal de Armados (tarjetas resumen por gama, búsqueda rápida, duplicar armado).
- Crear el *Workbench* de armado con filtros (`Todos`, `Faltantes`, `Cotizados`, `Comprados`) y switch en vivo `Solo PC` ↔ `PC + Periféricos`.

### Fase 3 — Editor de Componentes, Tiendas e Imágenes
- Implementar el Drawer lateral para editar cada slot: modelo, specs, precio, cantidad, envío, tienda y URL.
- Implementar gestión rápida de tiendas (online / física / ubicación).
- Implementar carga de imágenes por Drag & Drop, selector de archivos, **pegado directo con `Ctrl+V`** y descarga desde URL a `data/uploads/`.

### Fase 4 — Vista Previa y Exportación PDF
- Maquetar la plantilla de cotización en `@react-pdf/renderer` (con fotos, precios, tiendas, desglose por tienda y total).
- Construir el Modal de Vista Previa interactivo con opciones de exportación.
- Probar exportación con armados de Gama Baja, Media y Alta (de 5 a 20+ piezas, verificando saltos de página).

### Fase 5 — Pulido, Biblioteca Reutilizable y Respaldo
- Biblioteca de piezas reutilizables para no volver a escribir componentes frecuentes.
- Exportación/Importación de respaldo completo (`.json` o copia de carpeta `data/`).
- Auditoría de accesibilidad por teclado, contraste y rendimiento.
