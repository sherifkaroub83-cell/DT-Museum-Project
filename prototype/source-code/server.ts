import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { getArtistById } from './shared/artists.ts';
import { getArtworkById, getGalleryById } from './shared/catalog.ts';
import { getEventById } from './shared/eventsAndGroups.ts';
import { getShopItemById } from './shared/shopCatalog.ts';
import { ArtistPhotoService } from './server/artistPhotos.ts';
import { createApiRouter } from './server/createApp.ts';
import { openDataStore } from './server/dataStore.ts';
import { verifyFirebaseIdToken } from './server/firebaseAdmin.ts';
import { isPrivateProjectPath } from './server/privatePaths.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function safeDecode(segment: string): string | null {
  try {
    return decodeURIComponent(segment);
  } catch {
    return null;
  }
}

function isUnknownCatalogPage(pathname: string): boolean {
  const normalized = pathname.replace(/\/+$/, '') || '/';
  if (normalized.startsWith('/gallery/')) {
    const id = safeDecode(normalized.slice('/gallery/'.length));
    return !id || !getGalleryById(id);
  }
  if (normalized.startsWith('/art/')) {
    const id = safeDecode(normalized.slice('/art/'.length));
    return !id || !getArtworkById(id);
  }
  if (normalized.startsWith('/artists/')) {
    const id = safeDecode(normalized.slice('/artists/'.length));
    return !id || !getArtistById(id);
  }
  if (normalized.startsWith('/events/')) {
    const id = safeDecode(normalized.slice('/events/'.length));
    return !id || !getEventById(id);
  }
  if (normalized.startsWith('/shop/')) {
    const id = safeDecode(normalized.slice('/shop/'.length));
    return !id || !getShopItemById(id);
  }
  return false;
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.disable('x-powered-by');
  app.set('trust proxy', 1); // AI Studio and Cloud Run put one proxy in front of the server
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    next();
  });

  const { store, service } = await openDataStore();

  app.use(
    '/api',
    createApiRouter({
      photos: new ArtistPhotoService(store),
      service,
      verifyToken: verifyFirebaseIdToken,
      limitRequests: true,
    }),
  );

  app.use((req, res, next) => {
    if (isPrivateProjectPath(req.originalUrl)) {
      res.status(404).type('text/plain').send('Not found');
      return;
    }
    next();
  });

  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });

    // Return HTTP 404 for unknown gallery/artwork/event/shop item page URLs while still rendering the SPA UI
    app.get(['/gallery/:id', '/art/:id', '/events/:id', '/shop/:id'], async (req, res, next) => {
      if (!isUnknownCatalogPage(req.path)) {
        next();
        return;
      }
      try {
        const rawHtml = fs.readFileSync(path.resolve(__dirname, 'index.html'), 'utf-8');
        const html = await vite.transformIndexHtml(req.originalUrl, rawHtml);
        res.status(404).set({ 'Content-Type': 'text/html; charset=utf-8' }).end(html);
      } catch (err) {
        next(err);
      }
    });

    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (req, res) => {
      const status = isUnknownCatalogPage(req.path) ? 404 : 200;
      res.status(status).sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Museum e-ticket demo server listening on port ${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err instanceof Error ? err.message : err);
  process.exit(1);
});
