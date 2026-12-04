# 02 — Requisitos Funcionales y Flujos de Uso

Este documento detalla qué hace exactamente el sistema, cómo se clasifican las gamas y los modos de armado, y cómo el usuario rastrea qué le falta antes de exportar su cotización en PDF.

---

## 1. Conceptos Clave del Dominio

### A. Niveles / Gamas de Armado (`tier`)
Cada armado pertenece a una gama para facilitar la organización, plantillas iniciales y presentación en la cotización:

| Gama | Código | Uso típico / Enfoque | Particularidades deChecklist |
| :--- | :--- | :--- | :--- |
| **Gama Baja** | `low` | Oficina, estudio, navegación, multimedia básico, eSports ligeros. | GPU dedicada es **opcional** (puede usar gráficos integrados / APU). Refrigeración stock suele ser suficiente. |
| **Gama Media** | `mid` | Gaming 1080p/1440p fluido, edición ligera, programación, multitarea. | GPU dedicada **recomendada/requerida**. Fuente certificada (80+ Bronze/Gold). Buen flujo de aire. |
| **Gama Alta** | `high` | Gaming 1440p/4K ultra, render 3D, IA local, streaming profesional, workstation. | GPU dedicada **obligatoria**. Refrigeración líquida o torre dual **requerida**. Fuente de alto wattaje (Gold/Platinum). |

> El usuario también puede definir un presupuesto objetivo opcional por armado (ej. `$850 USD` o moneda local configurable) para ver en vivo si está dentro o por encima del presupuesto.

### B. Modos de Alcance (`scope`)
Al crear o editar un armado, el usuario elige **qué necesita cotizar**:

1. **Solo PC de Escritorio (`tower_only`)**
   - Incluye únicamente las piezas internas + gabinete de la computadora.
   - Ideal cuando el cliente/usuario ya tiene monitor, teclado y mouse.
2. **Setup Completo — PC + Periféricos (`full_setup`)**
   - Incluye todas las piezas de la Torre **más** la sección completa de Periféricos y Accesorios (Monitor, Teclado, Mouse, Audio, Regulador/UPS, etc.).
   - El usuario puede cambiar entre `tower_only` y `full_setup` en cualquier momento sin perder los datos ya cargados.

---

## 2. Catálogo Completo de Partes Útiles (Checklist Inteligente)

Para responder siempre a *"¿qué me faltaría de la computadora?"*, cada armado genera automáticamente una lista de **Slots (espacios funcionales)** según el `scope` y la `tier`.

### Sección 1: PC de Escritorio (Torre)

| Orden | Slot (`slot_key`) | Nombre visible | Obligatoriedad por Gama (`low` / `mid` / `high`) | Notas de uso |
| :---: | :--- | :--- | :--- | :--- |
| 1 | `cpu` | Procesador (CPU) | **Requerido** en todas | Incluye socket y si trae disipador stock. |
| 2 | `motherboard` | Placa Madre (Motherboard) | **Requerido** en todas | Formato (ATX, mATX, ITX) y tipo RAM. |
| 3 | `ram` | Memoria RAM | **Requerido** en todas | Permite indicar cantidad de módulos (ej. 2x16GB). |
| 4 | `storage_primary` | Almacenamiento Principal (SSD / NVMe) | **Requerido** en todas | Sistema operativo y programas. |
| 5 | `gpu` | Tarjeta Gráfica (GPU) | Opcional en `low` / **Requerido** en `mid` y `high` | Si en `low` usa iGPU, se puede marcar "No aplica / Integrados". |
| 6 | `psu` | Fuente de Poder (PSU) | **Requerido** en todas | Wattaje y certificación. |
| 7 | `case` | Gabinete (Case) | **Requerido** en todas | Compatibilidad con placa y largo de GPU. |
| 8 | `cooler` | Refrigeración CPU (Cooler / AIO) | Opcional en `low` / Recomendado `mid` / **Requerido** `high` | Disipador aire o líquida. |
| 9 | `storage_secondary` | Almacenamiento Extra (HDD / SSD) | Opcional en todas | Para archivos pesados o juegos extra. |
| 10 | `case_fans` | Ventiladores Adicionales | Opcional en todas | Kits de fans para flujo de aire. |
| 11 | `thermal_paste` | Pasta Térmica / Accesorios internos | Opcional en todas | Si no viene preaplicada o se busca mejor compuesto. |

### Sección 2: Periféricos y Complementos (solo activo en `full_setup`)

| Orden | Slot (`slot_key`) | Nombre visible | Obligatoriedad por defecto | Notas de uso |
| :---: | :--- | :--- | :--- | :--- |
| 12 | `monitor` | Monitor | **Requerido** en `full_setup` | Resolución, Hz, panel. |
| 13 | `keyboard` | Teclado | **Requerido** en `full_setup` | Mecánico / membrana / layout. |
| 14 | `mouse` | Mouse | **Requerido** en `full_setup` | DPI / inalámbrico / cableado. |
| 15 | `audio` | Audífonos / Headset | Recomendado | Con o sin micrófono. |
| 16 | `mousepad` | Mousepad | Opcional | Tamaño (XL / estándar). |
| 17 | `speakers` | Parlantes / Bocinas | Opcional | 2.0 / 2.1. |
| 18 | `webcam` | Cámara Web / Micrófono dedicado | Opcional | Para videollamadas o streaming. |
| 19 | `ups` | Regulador / No-Break (UPS) | Recomendado | Protección eléctrica (VA/W). |
| 20 | `extra_peripheral` | Otros / Cables / Adaptadores / Wi-Fi | Opcional | Adaptador Wi-Fi PCIe/USB, pasta, adaptadores HDMI/DP. |

> **Flexibilidad:** El usuario también puede **agregar slots personalizados** (ej. "Segundo Monitor", "Capturadora de Video", "Silla Ergonómica") o marcar un slot opcional/condicional como **"Omitido / No necesario"** para que no cuente como pendiente.

---

## 3. Ciclo de Vida de Cada Pieza

Cada slot dentro de un armado tiene un estado claro:

1. **`missing` (Faltante):** Aún no se busca ni se asigna componente. Se resalta visualmente en la pestaña **"¿Qué me falta?"**.
2. **`quoted` (Cotizado):** Ya tiene nombre/modelo, precio, tienda de compra y (opcionalmente) imagen. Suma al total de la cotización.
3. **`purchased` (Comprado):** Ya se adquirió (útil para seguimiento personal del armado real). Suma al total y marca avance de compra.
4. **`skipped` (No aplica / Ya lo tengo):** No se comprará ni se incluirá en el total del PDF (ej. GPU integrada o periférico que ya posee el usuario).

---

## 4. Flujos Principales del Usuario

### Flujo 1: Crear un Nuevo Armado
1. Clic en **"Nuevo Armado"**.
2. Ingresa nombre del armado (ej. *"PC Edición Diseño - Cliente Carlos"* o *"Mi PC Gama Media 2026"*).
3. Elige **Gama** (`Baja`, `Media`, `Alta`), **Alcance** (`Solo PC` o `PC + Periféricos`), **Moneda** (ej. `USD`, `MXN`, `COP`, `PEN`, `EUR`, etc.) y opcionalmente un **Presupuesto Máximo**.
4. El sistema crea el armado con su código (`COT-2026-0001`) y genera los slots correspondientes.

### Flujo 2: Ver qué falta y agregar un componente encontrado
1. En la vista del armado, el usuario ve arriba una barra de progreso clara:
   - **Progreso de piezas requeridas:** `5 / 7 listos (Faltan 2: Fuente de Poder, Gabinete)`.
   - **Total actual:** `$940.00` (y comparación contra presupuesto si existe).
2. Filtra por **"Solo faltantes"** o hace clic directo en el slot vacío (ej. `Tarjeta Gráfica (GPU)`).
3. Se abre un panel lateral (*Drawer* / *Sheet* de Shadcn) para llenar manualmente lo que investigó:
   - **Nombre / Modelo:** ej. `RTX 4060 8GB ASUS Dual OC`
   - **Especificaciones cortas:** ej. `8GB GDDR6, PCIe 4.0, 115W`
   - **Precio unitario y Cantidad** (por defecto `1`, útil para 2x RAM o 3x ventiladores)
   - **Tienda / Dónde comprar:** Seleccionar de tiendas guardadas (ej. *Amazon*, *DDTech*, *Cyberpuerta*, *Tienda Local Centro*) o escribir una nueva al vuelo + **URL del producto** + **Notas de compra** (ej. *"Envío gratis, sucursal norte"*).
   - **Imagen del componente:**
     - Arrastrar y soltar archivo (PNG/JPG/WEBP),
     - Pegar captura directa con `Ctrl+V`,
     - O pegar URL de imagen (el backend la descarga y guarda localmente para que nunca caduque).
   - **Estado:** `Cotizado` o `Comprado`.
4. Al guardar, la interfaz se actualiza en milisegundos (total, barra de faltantes, desglose por tienda).

### Flujo 3: Comparar o Reutilizar Piezas (Catálogo Personal)
- Opcionalmente, cada componente guardado puede quedar en una **"Biblioteca de Piezas Guardadas"** local para reutilizarlo en futuras cotizaciones (ej. si siempre recomiendas el mismo SSD o fuente de poder para Gama Media, lo importas en 1 clic a un nuevo armado y ajustas el precio si cambió).

### Flujo 4: Exportar Cotización Bonita a PDF
1. El usuario presiona **"Vista Previa y PDF"**.
2. Puede elegir opciones rápidas antes de exportar:
   - Incluir o no enlaces completos de compra / notas internas.
   - Mostrar o no piezas marcadas como *"Ya lo tengo / Omitido"*.
   - Título del cliente / vigencia de la cotización (ej. *"Válida por 7 días"*).
   - Tema del PDF: **Claro Ejecutivo (recomendado para imprimir/enviar)** o **Oscuro Técnico**.
3. Ve el documento renderizado en vivo y hace clic en **"Descargar PDF"**.
