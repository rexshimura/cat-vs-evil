import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

function localGameDataDbPlugin(): Plugin {
  const dataFile = path.resolve(__dirname, 'public', 'data', 'game-data.json');

  return {
    name: 'local-game-data-db',
    configureServer(server) {
      server.middlewares.use('/api/game-data', (req, res, next) => {
        if (req.method === 'GET') {
          if (!fs.existsSync(dataFile)) {
            res.statusCode = 404;
            res.end(JSON.stringify({ ok: false, reason: 'not_found' }));
            return;
          }
          res.setHeader('Content-Type', 'application/json');
          res.end(fs.readFileSync(dataFile, 'utf-8'));
          return;
        }

        if (req.method === 'POST') {
          let body = '';
          req.on('data', (chunk) => {
            body += chunk;
          });
          req.on('end', () => {
            try {
              const parsed = JSON.parse(body);
              fs.mkdirSync(path.dirname(dataFile), { recursive: true });
              fs.writeFileSync(dataFile, JSON.stringify(parsed, null, 2), 'utf-8');
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ ok: true }));
            } catch (err) {
              res.statusCode = 400;
              res.end(
                JSON.stringify({
                  ok: false,
                  error: err instanceof Error ? err.message : 'Invalid JSON',
                })
              );
            }
          });
          return;
        }

        if (req.method === 'DELETE') {
          if (fs.existsSync(dataFile)) {
            fs.unlinkSync(dataFile);
          }
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ ok: true }));
          return;
        }

        next();
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), localGameDataDbPlugin()],
});
