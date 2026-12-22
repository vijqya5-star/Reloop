import 'dotenv/config';
import express from 'express';
import helmet from 'helmet';
import fs from 'node:fs';
import path from 'node:path';
import apiRouter from './server/routes/api.ts';
import { getMaxUploadMb } from './server/middleware/upload.ts';

async function startServer() {
  const app = express();
  const isProd = process.env.NODE_ENV === 'production';
  const port = Number(process.env.PORT || 3000);

  app.set('trust proxy', 1);

  // Configure Helmet cleanly for iframe preview + OpenStreetMap + Google Fonts
  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
      frameguard: false,
    })
  );

  const maxMb = getMaxUploadMb();
  app.use(express.json({ limit: `${maxMb}mb` }));
  app.use(express.urlencoded({ extended: true, limit: `${maxMb}mb` }));

  app.use('/api', apiRouter);

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      plugins: [
        {
          name: 'disable-vite-client-ws',
          apply: 'serve',
          enforce: 'post',
          transform(code, id) {
            if (id.includes('/vite/dist/client/client.mjs')) {
              return code
                .replace(
                  'await wsTransport.connect(handlers);',
                  'return; /* HMR WebSocket disabled in this environment */'
                )
                .replace(
                  'await wsTransport.disconnect();',
                  'return; /* HMR WebSocket disabled */'
                )
                .replace(
                  'wsTransport.send(data);',
                  'return Promise.resolve(); /* HMR WebSocket disabled */'
                )
                .replace(
                  'else throw new SendBeforeConnectError("send was called before connect");',
                  'else return; /* HMR WebSocket disabled */'
                );
            }
            return null;
          },
        },
      ],
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
