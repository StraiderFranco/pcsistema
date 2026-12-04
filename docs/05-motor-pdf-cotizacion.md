# 05 — Especificación del Motor de Exportación PDF

El objetivo final de cada cotización es generar un **PDF atractivo, claro y profesional** donde cualquier persona (el cliente o tú mismo) pueda ver al instante:
1. Qué gama es la PC y qué incluye (Solo PC o Setup Completo).
2. **Foto de cada componente**, su nombre/modelo y especificaciones clave.
3. **Cuánto cuesta cada parte** (precio unitario, cantidad, envío si aplica y subtotal).
4. **En dónde se comprará cada parte** (tienda y referencia/enlace).
5. **Cuánto cuesta en total** y un resumen agrupado por tienda.

---

## 1. Estructura Visual del PDF (`A4` o `Letter`, configurable)

### Página 1+: Encabezado + Resumen + Lista Visual de Componentes

```text
┌─────────────────────────────────────────────────────────────┐
│ PC SISTEMA  |  COTIZACIÓN DE ARMADO DE PC                   │
│ Código: COT-2026-0001          Fecha: 04 Dic 2026           │
│ Proyecto: PC Gamer 1080p       Gama: [GAMA MEDIA]           │
│ Alcance: PC + Periféricos      Moneda: USD                  │
├─────────────────────────────────────────────────────────────┤
│ RESUMEN EJECUTIVO                                           │
│ Total Cotizado: $1,245.00   |  Piezas: 10/11  |  Tiendas: 3 │
│ (Aviso opcional si faltan piezas requeridas por cotizar)    │
├─────────────────────────────────────────────────────────────┤
│ SECCIÓN 1: COMPONENTES DE LA PC (TORRE)                     │
│ ┌──────┐                                                    │
│ │ IMG  │ Procesador (CPU)                  Subtotal: $199.00│
│ │ 56x  │ AMD Ryzen 5 7600 6-Core AM5                        │
│ │ 56px │ Tienda: Amazon MX  |  Cant: 1 × $199.00            │
│ └──────┘                                                    │
│ ┌──────┐                                                    │
│ │ IMG  │ Tarjeta Gráfica (GPU)             Subtotal: $310.00│
│ │ 56x  │ ASUS Dual RTX 4060 8GB OC                          │
│ │ 56px │ Tienda: DDTech     |  Cant: 1 × $310.00            │
│ └──────┘                                                    │
├─────────────────────────────────────────────────────────────┤
│ SECCIÓN 2: PERIFÉRICOS (solo si scope = full_setup)         │
│ ...                                                         │
├─────────────────────────────────────────────────────────────┤
│ RESUMEN DE COMPRA POR TIENDA                                │
│ • Amazon MX (4 piezas) ........................... $520.00  │
│ • DDTech (3 piezas) .............................. $565.00  │
│ • Cyberpuerta (2 piezas) ......................... $160.00  │
│                                                             │
│ TOTAL GENERAL COTIZADO:                         $1,245.00   │
├─────────────────────────────────────────────────────────────┤
│ Notas: Precios sujetos a disponibilidad. Vigencia 7 días.   │
│ Página 1 de 2                                               │
└─────────────────────────────────────────────────────────────┘
```

---

## 2. Reglas Técnicas del Generador (`@react-pdf/renderer`)

1. **Bloques indivisibles (`wrap={false}`):**
   Cada fila/tarjeta de componente lleva `wrap={false}` para que nunca quede la foto en una página y el precio en la siguiente.
2. **Placeholder elegante si falta imagen:**
   Si una pieza cotizada aún no tiene imagen cargada, se renderiza un recuadro técnico limpio con el nombre del slot (`CPU`, `RAM`, `PSU`) para mantener alineada la columna visual.
3. **Imágenes embebidas desde backend local:**
   Al generar el PDF, se usan las URLs locales (`/uploads/...`) o Buffers PNG/JPG validados, garantizando que todas las fotos carguen en < 200ms sin depender de internet en el momento de exportar.
4. **Opciones configurables desde el Modal de Vista Previa:**
   - `[x]` Incluir resumen agrupado por tienda (ideal para planear compras).
   - `[x]` Mostrar enlaces web debajo del nombre de la tienda (acortados o clicables en el PDF con `<Link>`).
   - `[ ]` Mostrar piezas marcadas como *"Faltantes"* al final como lista pendiente.
   - `[x]` Mostrar notas generales y validez de la cotización.
5. **Enlaces clicables dentro del PDF:**
   `@react-pdf/renderer` soporta `<Link src={productUrl}>Ver producto</Link>`, así que si abres el PDF en computadora o celular puedes hacer clic en la tienda y abrir el producto directamente.
