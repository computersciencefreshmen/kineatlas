import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin, type ResolvedConfig } from 'vite';
import react from '@vitejs/plugin-react';

function collectFilesRecursively(dir: string): string[] {
  if (!existsSync(dir)) return [];
  const entries = readdirSync(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectFilesRecursively(fullPath));
    } else if (entry.isFile()) {
      files.push(fullPath);
    }
  }
  return files;
}

function shouldPrecacheAsset(relPosixPath: string): boolean {
  const lower = relPosixPath.toLowerCase();
  if (lower.endsWith('.js') || lower.endsWith('.css')) return true;
  if (lower.endsWith('.woff2') && lower.includes('-latin-')) return true;
  return false;
}

function pwaServiceWorkerPrecachePlugin(): Plugin {
  let resolvedConfig: ResolvedConfig | null = null;

  return {
    name: 'anatoflow-pwa-sw-precache',
    apply: 'build',
    configResolved(config) {
      resolvedConfig = config;
    },
    closeBundle() {
      const rootDir = resolvedConfig?.root ?? process.cwd();
      const outDir = path.resolve(rootDir, resolvedConfig?.build.outDir ?? 'dist');
      const swPath = path.join(outDir, 'sw.js');
      if (!existsSync(swPath)) return;

      const assetsDir = path.join(outDir, 'assets');
      const assetFiles = collectFilesRecursively(assetsDir)
        .map((absPath) => ({
          absPath,
          urlPath: '/' + path.relative(outDir, absPath).split(path.sep).join('/'),
        }))
        .filter(({ urlPath }) => shouldPrecacheAsset(urlPath))
        .sort((a, b) => a.urlPath.localeCompare(b.urlPath));

      const hash = createHash('sha256');
      const shellFiles = [
        'index.html',
        'manifest.webmanifest',
        'icon.svg',
        'apple-touch-icon.png',
        'icons/icon-192.png',
        'icons/icon-512.png',
        'icons/icon-maskable-512.png',
      ];
      for (const rel of shellFiles) {
        const abs = path.join(outDir, rel);
        if (existsSync(abs)) {
          hash.update(rel);
          hash.update(readFileSync(abs));
        }
      }
      for (const item of assetFiles) {
        hash.update(item.urlPath);
        hash.update(readFileSync(item.absPath));
      }
      const buildHash = hash.digest('hex').slice(0, 12);

      const formattedAssets = assetFiles
        .map(({ urlPath }) => `  ${JSON.stringify(urlPath)},`)
        .join('\n');

      const rawSw = readFileSync(swPath, 'utf8');
      const injectedSw = rawSw
        .replace(/__BUILD_HASH__/g, buildHash)
        .replace('/* __PRECACHE_ASSETS__ */', formattedAssets);

      writeFileSync(swPath, injectedSw, 'utf8');
    },
  };
}

function prerenderPreviewRewritePlugin(): Plugin {
  let resolvedConfig: ResolvedConfig | null = null;

  return {
    name: 'anatoflow-preview-prerender-rewrite',
    configResolved(config) {
      resolvedConfig = config;
    },
    configurePreviewServer(server) {
      const rootDir = resolvedConfig?.root ?? process.cwd();
      const outDir = path.resolve(rootDir, resolvedConfig?.build.outDir ?? 'dist');

      server.middlewares.use((req, _res, next) => {
        if (!req.url || (req.method !== 'GET' && req.method !== 'HEAD')) {
          next();
          return;
        }

        const qIndex = req.url.indexOf('?');
        const rawPathname = qIndex >= 0 ? req.url.slice(0, qIndex) : req.url;
        const rawSearch = qIndex >= 0 ? req.url.slice(qIndex) : '';
        const cleanPath = rawPathname.replace(/\/+$/, '') || '/';

        let candidateRel: string | null = null;
        if (cleanPath === '/zh') {
          candidateRel = 'zh/index.html';
        } else {
          const enMatch = cleanPath.match(/^\/anatomy\/([^/]+)$/);
          const zhMatch = cleanPath.match(/^\/zh\/anatomy\/([^/]+)$/);
          if (enMatch && !enMatch[1].includes('.')) {
            candidateRel = path.join('anatomy', enMatch[1], 'index.html');
          } else if (zhMatch && !zhMatch[1].includes('.')) {
            candidateRel = path.join('zh', 'anatomy', zhMatch[1], 'index.html');
          }
        }

        if (candidateRel) {
          const candidateAbs = path.join(outDir, candidateRel);
          if (existsSync(candidateAbs)) {
            const rewrittenPath = '/' + candidateRel.split(path.sep).join('/');
            req.url = `${rewrittenPath}${rawSearch}`;
          }
        }

        next();
      });
    },
  };
}

const UPPER_RIG_FILES = [
  'BicepsAnimation',
  'CoreSpineAnimation',
  'DeltoidShoulderAnimation',
  'ForearmPronationAnimation',
  'PectoralisAnimation',
  'RotatorCuffAnimation',
  'ScapulothoracicAnimation',
  'DiaphragmAnimation',
];

export default defineConfig({
  plugins: [react(), pwaServiceWorkerPrecachePlugin(), prerenderPreviewRewritePlugin()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          const normalized = id.replace(/\\/g, '/');
          if (
            normalized.includes('/node_modules/react/') ||
            normalized.includes('/node_modules/react-dom/') ||
            normalized.includes('/node_modules/scheduler/')
          ) {
            return 'react-vendor';
          }
          if (normalized.includes('/node_modules/lucide-react/')) {
            return 'lucide-icons';
          }
          if (normalized.includes('/node_modules/qrcode/')) {
            return 'qrcode-vendor';
          }
          if (
            normalized.includes('/src/components/animations/') &&
            !normalized.includes('/TissueStageRenderer')
          ) {
            return UPPER_RIG_FILES.some((name) => normalized.includes(`/${name}`))
              ? 'rigs-upper'
              : 'rigs-lower';
          }
          return undefined;
        },
      },
    },
  },
});
