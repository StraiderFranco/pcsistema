import fs from 'node:fs';
import path from 'node:path';
import { Hono } from 'hono';
import { z } from 'zod';
import { UPLOADS_DIR } from '../db/client.ts';

export const uploadsRoutes = new Hono();

const ALLOWED_EXT: Record<string, string> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/webp': 'webp',
};

const MAX_BYTES = 10 * 1024 * 1024; // 10MB

function safeSegment(value: string): string {
  return value.replace(/[^a-zA-Z0-9_-]/g, '');
}

uploadsRoutes.post('/', async (c) => {
  const contentType = c.req.header('content-type') || '';

  if (contentType.includes('multipart/form-data')) {
    const formData = await c.req.formData();
    const file = formData.get('file');
    const buildId = safeSegment(String(formData.get('buildId') || 'general'));
    const itemId = safeSegment(String(formData.get('itemId') || 'item'));

    if (!(file instanceof File)) {
      return c.json({ error: 'Archivo de imagen requerido' }, 400);
    }

    const ext = ALLOWED_EXT[file.type];
    if (!ext) {
      return c.json(
        { error: 'Formato no soportado. Usa PNG, JPG o WEBP.' },
        400
      );
    }

    if (file.size > MAX_BYTES) {
      return c.json({ error: 'La imagen supera el límite de 10 MB' }, 400);
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const targetDir = path.join(UPLOADS_DIR, buildId);
    fs.mkdirSync(targetDir, { recursive: true });

    const filename = `${itemId}-${Date.now()}.${ext}`;
    const fullPath = path.join(targetDir, filename);
    fs.writeFileSync(fullPath, buffer);

    const imagePath = `/uploads/${buildId}/${filename}`;
    return c.json({ imagePath }, 201);
  }

  // JSON mode: download image from external URL into local disk
  const body = await c.req.json();
  const schema = z.object({
    imageUrl: z.string().url('URL de imagen inválida'),
    buildId: z.string().min(1),
    itemId: z.string().min(1),
  });
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return c.json({ error: 'URL inválida' }, 400);
  }

  const buildId = safeSegment(parsed.data.buildId);
  const itemId = safeSegment(parsed.data.itemId);

  try {
    const response = await fetch(parsed.data.imageUrl, {
      signal: AbortSignal.timeout(10000),
      headers: {
        'User-Agent': 'PCSistema/1.0 LocalQuoteBuilder',
      },
    });
    if (!response.ok) {
      return c.json(
        { error: `No se pudo descargar la imagen (HTTP ${response.status})` },
        400
      );
    }

    const respType = (response.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
    const ext = ALLOWED_EXT[respType] || 'jpg';
    const arrayBuffer = await response.arrayBuffer();
    if (arrayBuffer.byteLength > MAX_BYTES) {
      return c.json({ error: 'La imagen remota supera 10 MB' }, 400);
    }

    const targetDir = path.join(UPLOADS_DIR, buildId);
    fs.mkdirSync(targetDir, { recursive: true });

    const filename = `${itemId}-${Date.now()}.${ext}`;
    fs.writeFileSync(path.join(targetDir, filename), Buffer.from(arrayBuffer));

    return c.json({ imagePath: `/uploads/${buildId}/${filename}` }, 201);
  } catch (err) {
    return c.json(
      {
        error:
          err instanceof Error
            ? `Error al descargar imagen: ${err.message}`
            : 'Error al descargar imagen',
      },
      400
    );
  }
});
