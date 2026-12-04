import type { BuildScope } from './catalog.ts';
import type { BuildItemDTO, BuildSummaryDTO } from './schemas.ts';

export function computeBuildSummary(
  items: BuildItemDTO[],
  scope: BuildScope
): BuildSummaryDTO {
  const activeItems = items.filter(
    (item) => scope === 'full_setup' || item.section === 'tower'
  );

  let subtotalCents = 0;
  let shippingTotalCents = 0;
  let purchasedCents = 0;
  let quotedCount = 0;
  let purchasedCount = 0;
  let missingRequiredCount = 0;
  let missingOptionalCount = 0;

  const storeMap = new Map<
    string,
    {
      storeKey: string;
      storeName: string;
      storeColor: string;
      storeType: string | null;
      locationNotes: string | null;
      itemsCount: number;
      totalCents: number;
    }
  >();

  for (const item of activeItems) {
    if (item.status === 'skipped') {
      continue;
    }

    if (item.status === 'missing') {
      if (item.isRequired) missingRequiredCount += 1;
      else missingOptionalCount += 1;
      continue;
    }

    const lineSubtotal = item.unitPriceCents * item.quantity;
    const lineShipping = item.shippingCents;
    const lineTotal = lineSubtotal + lineShipping;

    subtotalCents += lineSubtotal;
    shippingTotalCents += lineShipping;

    if (item.status === 'quoted') quotedCount += 1;
    if (item.status === 'purchased') {
      purchasedCount += 1;
      purchasedCents += lineTotal;
    }

    const resolvedName =
      item.store?.name || item.storeCustomName?.trim() || 'Tienda sin especificar';
    const storeKey = item.store?.id || `custom:${resolvedName.toLowerCase()}`;
    const existing = storeMap.get(storeKey);

    if (existing) {
      existing.itemsCount += 1;
      existing.totalCents += lineTotal;
    } else {
      storeMap.set(storeKey, {
        storeKey,
        storeName: resolvedName,
        storeColor: item.store?.colorHex || '#64748B',
        storeType: item.store?.type || null,
        locationNotes: item.store?.locationNotes || null,
        itemsCount: 1,
        totalCents: lineTotal,
      });
    }
  }

  const requiredTotal = activeItems.filter(
    (i) => i.isRequired && i.status !== 'skipped'
  ).length;
  const requiredCompleted = requiredTotal - missingRequiredCount;
  const completionPercent =
    requiredTotal === 0 ? 100 : Math.round((requiredCompleted / requiredTotal) * 100);

  return {
    totalCents: subtotalCents + shippingTotalCents,
    shippingTotalCents,
    subtotalCents,
    purchasedCents,
    quotedCount,
    purchasedCount,
    missingRequiredCount,
    missingOptionalCount,
    totalActiveCount: activeItems.filter((i) => i.status !== 'skipped').length,
    completionPercent,
    byStore: Array.from(storeMap.values()).sort((a, b) => b.totalCents - a.totalCents),
  };
}
