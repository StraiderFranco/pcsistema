import { Document, Image, Link, Page, StyleSheet, Text, View } from '@react-pdf/renderer';
import { CATALOG_SLOTS, SCOPE_META, TIER_META } from '@shared/catalog';
import type { BuildDTO, BuildItemDTO } from '@shared/schemas';
import { formatDateShort, formatMoney } from '@/lib/format';

export interface PdfExportOptions {
  includeStoreSummary: boolean;
  includeLinks: boolean;
  includeMissingList: boolean;
  includeItemNotes: boolean;
  validityText: string;
}

interface QuotePdfDocumentProps {
  build: BuildDTO;
  options: PdfExportOptions;
  resolvedImages: Record<string, string>;
}

const styles = StyleSheet.create({
  page: {
    paddingTop: 28,
    paddingBottom: 42,
    paddingHorizontal: 28,
    fontFamily: 'Helvetica',
    fontSize: 9,
    color: '#121614',
    backgroundColor: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    borderBottomWidth: 2,
    borderBottomColor: '#0F766E',
    paddingBottom: 12,
    marginBottom: 12,
  },
  brandTitle: {
    fontSize: 15,
    fontFamily: 'Helvetica-Bold',
    color: '#0F766E',
    letterSpacing: 0.5,
  },
  brandSub: {
    fontSize: 8,
    color: '#5B645F',
    marginTop: 2,
  },
  quoteMetaRight: {
    alignItems: 'flex-end',
  },
  quoteCode: {
    fontFamily: 'Courier-Bold',
    fontSize: 11,
    color: '#121614',
    backgroundColor: '#EEF1ED',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 4,
  },
  dateText: {
    fontSize: 8,
    color: '#5B645F',
    marginTop: 4,
  },
  titleBlock: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#F6F7F5',
    borderWidth: 1,
    borderColor: '#E1E5DF',
    borderRadius: 6,
    padding: 10,
    marginBottom: 12,
  },
  buildTitle: {
    fontSize: 13,
    fontFamily: 'Helvetica-Bold',
    color: '#121614',
  },
  buildSub: {
    fontSize: 8.5,
    color: '#5B645F',
    marginTop: 3,
  },
  tierPill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    fontSize: 8.5,
    fontFamily: 'Helvetica-Bold',
    color: '#FFFFFF',
  },
  kpiRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  kpiBox: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#E1E5DF',
    borderRadius: 5,
    padding: 8,
    backgroundColor: '#FFFFFF',
  },
  kpiLabel: {
    fontSize: 7.5,
    color: '#5B645F',
    textTransform: 'uppercase',
  },
  kpiValue: {
    fontSize: 12,
    fontFamily: 'Courier-Bold',
    color: '#121614',
    marginTop: 3,
  },
  sectionHeading: {
    fontSize: 9.5,
    fontFamily: 'Helvetica-Bold',
    color: '#0F766E',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    borderBottomWidth: 1,
    borderBottomColor: '#E1E5DF',
    paddingBottom: 4,
    marginTop: 6,
    marginBottom: 8,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E1E5DF',
    borderRadius: 6,
    padding: 7,
    marginBottom: 6,
    backgroundColor: '#FFFFFF',
  },
  thumbBox: {
    width: 46,
    height: 46,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#E1E5DF',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 9,
    padding: 2,
  },
  thumbImg: {
    width: 40,
    height: 40,
    objectFit: 'contain',
  },
  thumbTag: {
    fontSize: 7.5,
    fontFamily: 'Courier-Bold',
    color: '#5B645F',
  },
  itemInfo: {
    flex: 1,
    paddingRight: 8,
  },
  slotLabel: {
    fontSize: 7.5,
    fontFamily: 'Helvetica-Bold',
    color: '#5B645F',
    textTransform: 'uppercase',
  },
  productName: {
    fontSize: 9.5,
    fontFamily: 'Helvetica-Bold',
    color: '#121614',
    marginTop: 1.5,
  },
  specsText: {
    fontSize: 8,
    color: '#5B645F',
    marginTop: 1.5,
  },
  itemNoteText: {
    fontSize: 7.5,
    color: '#374151',
    backgroundColor: '#F6F7F5',
    borderLeftWidth: 2,
    borderLeftColor: '#0F766E',
    paddingHorizontal: 5,
    paddingVertical: 2,
    marginTop: 3.5,
  },
  storeLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 3,
  },
  storeBadge: {
    fontSize: 7.5,
    fontFamily: 'Helvetica-Bold',
    color: '#0F766E',
    backgroundColor: '#E6F4F1',
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    borderRadius: 3,
  },
  linkText: {
    fontSize: 7.5,
    color: '#2563EB',
    textDecoration: 'underline',
  },
  priceCol: {
    width: 96,
    alignItems: 'flex-end',
  },
  subtotalText: {
    fontSize: 10.5,
    fontFamily: 'Courier-Bold',
    color: '#121614',
  },
  unitDetailText: {
    fontSize: 7.5,
    fontFamily: 'Courier',
    color: '#5B645F',
    marginTop: 2,
  },
  summaryBox: {
    marginTop: 10,
    borderWidth: 1,
    borderColor: '#C8CFC6',
    borderRadius: 6,
    padding: 10,
    backgroundColor: '#F6F7F5',
  },
  summaryTitle: {
    fontSize: 9,
    fontFamily: 'Helvetica-Bold',
    color: '#121614',
    marginBottom: 6,
    textTransform: 'uppercase',
  },
  storeSummaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 3,
    borderBottomWidth: 0.5,
    borderBottomColor: '#E1E5DF',
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
    paddingTop: 6,
    borderTopWidth: 1.5,
    borderTopColor: '#0F766E',
  },
  totalLabel: {
    fontSize: 11,
    fontFamily: 'Helvetica-Bold',
    color: '#121614',
  },
  totalAmount: {
    fontSize: 14,
    fontFamily: 'Courier-Bold',
    color: '#0F766E',
  },
  missingBox: {
    marginTop: 10,
    borderWidth: 1,
    borderColor: '#F59E0B',
    borderRadius: 6,
    padding: 8,
    backgroundColor: '#FEF3C7',
  },
  notesBox: {
    marginTop: 10,
    borderWidth: 1,
    borderColor: '#E1E5DF',
    borderRadius: 6,
    padding: 8,
    backgroundColor: '#F6F7F5',
    fontSize: 8,
    color: '#374151',
    lineHeight: 1.45,
  },
  notesTitle: {
    fontSize: 8,
    fontFamily: 'Helvetica-Bold',
    color: '#121614',
    textTransform: 'uppercase',
    marginBottom: 3,
  },
  footer: {
    position: 'absolute',
    bottom: 16,
    left: 28,
    right: 28,
    flexDirection: 'row',
    justifyContent: 'space-between',
    fontSize: 7.5,
    color: '#5B645F',
    borderTopWidth: 0.5,
    borderTopColor: '#E1E5DF',
    paddingTop: 6,
  },
});

function ItemPdfCard({
  item,
  currency,
  includeLinks,
  includeItemNotes,
  imageDataUrl,
}: {
  item: BuildItemDTO;
  currency: string;
  includeLinks: boolean;
  includeItemNotes: boolean;
  imageDataUrl?: string;
}) {
  const catalogMeta = CATALOG_SLOTS.find((s) => s.slotKey === item.slotKey);
  const shortTag = catalogMeta?.shortTag ?? 'EXTRA';
  const storeName = item.store?.name || item.storeCustomName || 'Tienda por definir';
  const lineTotal = item.unitPriceCents * item.quantity + item.shippingCents;

  return (
    <View style={styles.itemRow} wrap={false}>
      <View style={styles.thumbBox}>
        {imageDataUrl ? (
          <Image src={imageDataUrl} style={styles.thumbImg} />
        ) : (
          <Text style={styles.thumbTag}>{shortTag}</Text>
        )}
      </View>

      <View style={styles.itemInfo}>
        <Text style={styles.slotLabel}>{item.label}</Text>
        <Text style={styles.productName}>
          {item.brand ? `${item.brand} — ` : ''}
          {item.productName || 'Componente sin nombre'}
        </Text>
        {item.specsSummary ? (
          <Text style={styles.specsText}>{item.specsSummary}</Text>
        ) : null}

        <View style={styles.storeLine}>
          <Text style={styles.storeBadge}>Comprar en: {storeName}</Text>
          {includeLinks && item.productUrl ? (
            <Link src={item.productUrl} style={styles.linkText}>
              Abrir enlace de producto
            </Link>
          ) : null}
        </View>

        {includeItemNotes && item.notes && item.notes.trim().length > 0 ? (
          <Text style={styles.itemNoteText}>Nota: {item.notes.trim()}</Text>
        ) : null}
      </View>

      <View style={styles.priceCol}>
        <Text style={styles.subtotalText}>{formatMoney(lineTotal, currency)}</Text>
        {item.quantity > 1 ? (
          <Text style={styles.unitDetailText}>
            {item.quantity} × {formatMoney(item.unitPriceCents, currency)}
          </Text>
        ) : null}
        {item.shippingCents > 0 ? (
          <Text style={styles.unitDetailText}>
            + {formatMoney(item.shippingCents, currency)} envío
          </Text>
        ) : null}
      </View>
    </View>
  );
}

export function QuotePdfDocument({
  build,
  options,
  resolvedImages,
}: QuotePdfDocumentProps) {
  const activeItems = (build.items ?? []).filter(
    (i) => build.scope === 'full_setup' || i.section === 'tower'
  );
  const quotedItems = activeItems.filter(
    (i) => i.status === 'quoted' || i.status === 'purchased'
  );
  const towerItems = quotedItems.filter((i) => i.section === 'tower');
  const peripheralItems = quotedItems.filter((i) => i.section === 'peripheral');
  const missingItems = activeItems.filter((i) => i.status === 'missing' && i.isRequired);

  const tierMeta = TIER_META[build.tier];

  return (
    <Document
      title={`Cotizacion ${build.quoteCode} - ${build.name}`}
      author="PC Sistema"
    >
      <Page size="A4" style={styles.page}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.brandTitle}>PC SISTEMA</Text>
            <Text style={styles.brandSub}>
              Cotización detallada de armado y componentes
            </Text>
          </View>
          <View style={styles.quoteMetaRight}>
            <Text style={styles.quoteCode}>{build.quoteCode}</Text>
            <Text style={styles.dateText}>
              Fecha: {formatDateShort(build.updatedAt)}
            </Text>
          </View>
        </View>

        {/* Title & Tier */}
        <View style={styles.titleBlock}>
          <View>
            <Text style={styles.buildTitle}>{build.name}</Text>
            <Text style={styles.buildSub}>
              Alcance: {SCOPE_META[build.scope].label}
              {build.clientName ? `   |   Para: ${build.clientName}` : ''}
              {`   |   Moneda: ${build.currency}`}
            </Text>
          </View>
          <Text style={[styles.tierPill, { backgroundColor: tierMeta.pdfAccent }]}>
            {tierMeta.label.toUpperCase()}
          </Text>
        </View>

        {/* KPIs */}
        <View style={styles.kpiRow}>
          <View style={styles.kpiBox}>
            <Text style={styles.kpiLabel}>Total Cotizado</Text>
            <Text style={styles.kpiValue}>
              {formatMoney(build.summary.totalCents, build.currency)}
            </Text>
          </View>
          <View style={styles.kpiBox}>
            <Text style={styles.kpiLabel}>Componentes Incluidos</Text>
            <Text style={styles.kpiValue}>{quotedItems.length}</Text>
          </View>
          <View style={styles.kpiBox}>
            <Text style={styles.kpiLabel}>Tiendas de Compra</Text>
            <Text style={styles.kpiValue}>{build.summary.byStore.length}</Text>
          </View>
        </View>

        {/* Tower Components */}
        {towerItems.length > 0 && (
          <View>
            <Text style={styles.sectionHeading}>Componentes de la PC (Torre)</Text>
            {towerItems.map((item) => (
              <ItemPdfCard
                key={item.id}
                item={item}
                currency={build.currency}
                includeLinks={options.includeLinks}
                includeItemNotes={options.includeItemNotes}
                imageDataUrl={item.imagePath ? resolvedImages[item.imagePath] : undefined}
              />
            ))}
          </View>
        )}

        {/* Peripherals */}
        {build.scope === 'full_setup' && peripheralItems.length > 0 && (
          <View>
            <Text style={styles.sectionHeading}>Periféricos y Complementos</Text>
            {peripheralItems.map((item) => (
              <ItemPdfCard
                key={item.id}
                item={item}
                currency={build.currency}
                includeLinks={options.includeLinks}
                includeItemNotes={options.includeItemNotes}
                imageDataUrl={item.imagePath ? resolvedImages[item.imagePath] : undefined}
              />
            ))}
          </View>
        )}

        {/* Missing Items Warning */}
        {options.includeMissingList && missingItems.length > 0 && (
          <View style={styles.missingBox} wrap={false}>
            <Text style={{ fontSize: 8.5, fontFamily: 'Helvetica-Bold', color: '#92400E' }}>
              Piezas esenciales aún pendientes por cotizar ({missingItems.length}):
            </Text>
            <Text style={{ fontSize: 8, color: '#92400E', marginTop: 3 }}>
              {missingItems.map((m) => m.label).join('  •  ')}
            </Text>
          </View>
        )}

        {/* Summary by Store & Grand Total */}
        <View style={styles.summaryBox} wrap={false}>
          {options.includeStoreSummary && build.summary.byStore.length > 0 && (
            <View>
              <Text style={styles.summaryTitle}>Desglose de Compra por Tienda</Text>
              {build.summary.byStore.map((st) => (
                <View key={st.storeKey} style={styles.storeSummaryRow}>
                  <Text style={{ fontSize: 8.5 }}>
                    {st.storeName} ({st.itemsCount}{' '}
                    {st.itemsCount === 1 ? 'pieza' : 'piezas'})
                  </Text>
                  <Text style={{ fontSize: 8.5, fontFamily: 'Courier-Bold' }}>
                    {formatMoney(st.totalCents, build.currency)}
                  </Text>
                </View>
              ))}
            </View>
          )}

          {build.summary.shippingTotalCents > 0 && (
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                marginTop: 6,
              }}
            >
              <Text style={{ fontSize: 8, color: '#5B645F' }}>
                Incluye envíos estimados:
              </Text>
              <Text style={{ fontSize: 8, fontFamily: 'Courier' }}>
                {formatMoney(build.summary.shippingTotalCents, build.currency)}
              </Text>
            </View>
          )}

          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>TOTAL GENERAL COTIZADO</Text>
            <Text style={styles.totalAmount}>
              {formatMoney(build.summary.totalCents, build.currency)}
            </Text>
          </View>
        </View>

        {/* Notes */}
        {((options.includeItemNotes && build.notes) || options.validityText) && (
          <View style={styles.notesBox} wrap={false}>
            <Text style={styles.notesTitle}>Notas y Observaciones</Text>
            {options.includeItemNotes && build.notes ? (
              <Text style={{ marginBottom: options.validityText ? 3 : 0 }}>
                {build.notes}
              </Text>
            ) : null}
            {options.validityText ? (
              <Text style={{ color: '#5B645F' }}>{options.validityText}</Text>
            ) : null}
          </View>
        )}

        {/* Footer */}
        <View style={styles.footer} fixed>
          <Text>Generado con PC Sistema · {build.quoteCode}</Text>
          <Text
            render={({ pageNumber, totalPages }) =>
              `Página ${pageNumber} de ${totalPages}`
            }
          />
        </View>
      </Page>
    </Document>
  );
}
