# PC Sistema — Configurador y Cotizador Local de PCs

Sistema web **local-first**, interactivo y reactivo para planificar, cotizar, rastrear piezas faltantes y exportar cotizaciones profesionales en **PDF** de computadoras armadas (**Gama Baja**, **Gama Media** y **Gama Alta**), ya sea **Solo Torre (PC de escritorio)** o **Setup Completo con Periféricos**.

---

## Propósito del Sistema

Cuando armas una PC buscando piezas por tu cuenta en distintas tiendas físicas o en línea, es fácil perder el control de:
- Qué componentes ya cotizaste y cuáles **te faltan todavía** para completar la PC.
- **Cuánto cuesta** cada parte y el total acumulado en tiempo real.
- **En dónde comprar** cada componente (tienda, enlace, dirección/sucursal, notas de envío o garantía).
- **Cómo se ve cada pieza** (imágenes reales guardadas localmente).
- Cómo presentar todo en un **PDF limpio, visual y profesional** para mostrar o entregar la cotización.

---

## Índice de Documentación

1. [**01 — Arquitectura y Stack Tecnológico**](docs/01-arquitectura-y-stack.md)  
   Comparativa real entre MUI, Tailwind, Shadcn/ui, DaisyUI y UnoCSS; arquitectura recomendada, base de datos local, identificadores y motor PDF.
2. [**02 — Requisitos Funcionales y Flujos de Uso**](docs/02-requisitos-y-flujos.md)  
   Modos de armado (Solo PC vs. PC + Periféricos), niveles de gama, checklists dinámicos de piezas faltantes y flujo de cotización.
3. [**03 — Modelo de Datos e Identificadores**](docs/03-modelo-de-datos.md)  
   Esquema relacional en SQLite, formato de IDs (`UUIDv7` / códigos legibles), catálogo base de slots y almacenamiento local de imágenes.
4. [**04 — Sistema de Diseño UI/UX (Sin Estética Genérica de IA)**](docs/04-sistema-de-diseno-ui.md)  
   Lineamientos visuales tipo *Hardware Workbench*, principios de Google Web (rendimiento, accesibilidad, Core Web Vitals), tokens de color y componentes interactivos.
5. [**05 — Especificación del Motor de Exportación PDF**](docs/05-motor-pdf-cotizacion.md)  
   Diseño exacto del documento PDF de cotización: portada/encabezado, tarjetas/tabla con fotos, tienda de compra, subtotales y resumen.
6. [**06 — Estructura del Proyecto y Roadmap de Implementación**](docs/06-roadmap-y-estructura.md)  
   Árbol de carpetas propuesto y plan por fases para empezar a programar de inmediato.
