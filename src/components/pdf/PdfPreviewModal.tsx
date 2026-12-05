import { useEffect, useState } from 'react';
import { pdf } from '@react-pdf/renderer';
import type { BuildDTO } from '@shared/schemas';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/Dialog';
import {
  QuotePdfDocument,
  type PdfExportOptions,
} from '@/components/pdf/QuotePdfDocument';
import { Download, FileText, Loader2 } from 'lucide-react';

interface PdfPreviewModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  build: BuildDTO;
}

/** Converts any local image URL (PNG/JPG/WEBP) into a PNG/JPG data URL safe for @react-pdf/renderer. */
async function imageUrlToPdfSafeDataUrl(url: string): Promise<string | null> {
  try {
    if (url.startsWith('data:image/png') || url.startsWith('data:image/jpeg')) {
      return url;
    }
    const res = await fetch(url);
    if (!res.ok) return null;
    const blob = await res.blob();
    if (blob.type === 'image/png' || blob.type === 'image/jpeg') {
      return await new Promise((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : null);
        reader.readAsDataURL(blob);
      });
    }
    // Convert WebP or other formats via Canvas
    const objUrl = URL.createObjectURL(blob);
    return await new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(objUrl);
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0);
        URL.revokeObjectURL(objUrl);
        resolve(canvas.toDataURL('image/png'));
      };
      img.onerror = () => {
        URL.revokeObjectURL(objUrl);
        resolve(null);
      };
      img.src = objUrl;
    });
  } catch {
    return null;
  }
}

export function PdfPreviewModal({
  open,
  onOpenChange,
  build,
}: PdfPreviewModalProps) {
  const [options, setOptions] = useState<PdfExportOptions>({
    includeStoreSummary: true,
    includeLinks: true,
    includeMissingList: true,
    includeItemNotes: true,
    validityText: 'Precios y disponibilidad sujetos a cambio según tienda.',
  });
  const [resolvedImages, setResolvedImages] = useState<Record<string, string>>({});
  const [pdfBlobUrl, setPdfBlobUrl] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);

  // Preload & normalize images whenever modal opens
  useEffect(() => {
    if (!open) return;
    let cancelled = false;

    async function buildPdfPreview() {
      setGenerating(true);
      const paths = Array.from(
        new Set(
          (build.items ?? [])
            .map((i) => i.imagePath)
            .filter((p): p is string => Boolean(p))
        )
      );

      const imageMap: Record<string, string> = {};
      await Promise.all(
        paths.map(async (p) => {
          const dataUrl = await imageUrlToPdfSafeDataUrl(p);
          if (dataUrl) imageMap[p] = dataUrl;
        })
      );

      if (cancelled) return;
      setResolvedImages(imageMap);

      const doc = (
        <QuotePdfDocument
          build={build}
          options={options}
          resolvedImages={imageMap}
        />
      );
      const blob = await pdf(doc).toBlob();
      if (cancelled) return;
      const nextUrl = URL.createObjectURL(blob);
      setPdfBlobUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return nextUrl;
      });
      setGenerating(false);
    }

    buildPdfPreview();
    return () => {
      cancelled = true;
    };
  }, [open, build, options]);

  const handleDownload = async () => {
    const doc = (
      <QuotePdfDocument
        build={build}
        options={options}
        resolvedImages={resolvedImages}
      />
    );
    const blob = await pdf(doc).toBlob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const safeName = build.name.replace(/[^a-zA-Z0-9_-]+/g, '-');
    a.href = url;
    a.download = `${build.quoteCode}-${safeName}.pdf`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent maxWidth="max-w-5xl" className="h-[90vh] flex flex-col p-5">
        <DialogHeader className="mb-3">
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-accent" />
            Vista Previa de Cotización PDF — {build.quoteCode}
          </DialogTitle>
          <DialogDescription>
            Ajusta qué detalles mostrar y descarga el PDF listo para compartir o imprimir.
          </DialogDescription>
        </DialogHeader>

        {/* Options bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface-alt/50 p-3 mb-3">
          <div className="flex flex-wrap items-center gap-4 text-xs font-600 text-ink">
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={options.includeStoreSummary}
                onChange={(e) =>
                  setOptions((o) => ({ ...o, includeStoreSummary: e.target.checked }))
                }
                className="accent-[var(--accent-primary)]"
              />
              Resumen por tienda
            </label>

            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={options.includeLinks}
                onChange={(e) =>
                  setOptions((o) => ({ ...o, includeLinks: e.target.checked }))
                }
                className="accent-[var(--accent-primary)]"
              />
              Enlaces clicables
            </label>

            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={options.includeMissingList}
                onChange={(e) =>
                  setOptions((o) => ({ ...o, includeMissingList: e.target.checked }))
                }
                className="accent-[var(--accent-primary)]"
              />
              Avisar piezas faltantes
            </label>

            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={options.includeItemNotes}
                onChange={(e) =>
                  setOptions((o) => ({ ...o, includeItemNotes: e.target.checked }))
                }
                className="accent-[var(--accent-primary)]"
              />
              Mostrar notas
            </label>
          </div>

          <button
            type="button"
            onClick={handleDownload}
            disabled={generating}
            className="btn-primary text-xs"
          >
            <Download className="h-4 w-4" />
            Descargar PDF
          </button>
        </div>

        {/* Preview iframe */}
        <div className="relative flex-1 overflow-hidden rounded-xl border border-border bg-surface-alt">
          {generating ? (
            <div className="flex h-full items-center justify-center gap-2 text-sm font-600 text-muted">
              <Loader2 className="h-5 w-5 animate-spin text-accent" />
              Generando vista previa del PDF...
            </div>
          ) : pdfBlobUrl ? (
            <iframe
              src={pdfBlobUrl}
              title="Vista previa PDF"
              className="h-full w-full border-0"
            />
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}
