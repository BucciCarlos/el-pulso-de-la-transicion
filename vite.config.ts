import { defineConfig } from 'vitest/config';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const reviewFiles = new Set(['renovables_provincia_total_anual.csv','renovables_provincia_anual.csv','conciliacion_atlas_nacional.csv','matriz_nacional_anual.csv','capacidad_generacion_tecnologia_anual.csv','parques_eolicos_solares_anual.csv','provincias_web.geojson','provincias_web_insulares_antartida.geojson']);
// Read-only loopback development bridge. Never copied to public/ or dist/.
export default defineConfig(({ mode, command }) => ({
  base: './', server: { host: '127.0.0.1', port: 5173, strictPort: true },
  plugins: command === 'serve' && mode === 'review' ? [{
    name: 'private-review-data', configureServer(server) {
      server.middlewares.use('/__local-review', async (req, res) => {
        const name = (req.url ?? '').replace(/^\//, '').split('?')[0];
        if (!reviewFiles.has(name)) { res.statusCode = 404; res.end(); return; }
        try { const bytes = await readFile(resolve(import.meta.dirname, '../data/processed', name)); res.setHeader('Content-Type', name.endsWith('.geojson')?'application/geo+json':'text/csv; charset=utf-8'); res.setHeader('Cache-Control','no-store'); res.end(bytes); }
        catch { res.statusCode = 503; res.end('Recurso local no disponible'); }
      });
    },
  }] : [],
  test: { environment: 'jsdom', setupFiles: './tests/setup.ts', include: ['tests/**/*.test.{ts,tsx}'], clearMocks: true },
}));
