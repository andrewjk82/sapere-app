// Builds the offline page into ONE file, dist/offline.html: script, styles and maths fonts are all inside it, so a
// device keeps a single file that can never be half-updated. Runs after `vite build` (npm run build).
import path from 'node:path';
import fs from 'node:fs';
import { build } from 'vite';
import react from '@vitejs/plugin-react';
import { OFFLINE_PAGE_MARK } from '../../src/utils/offlineAccess.js';

const root = path.resolve(import.meta.dirname, '../..');
const stub = (name) => path.join(root, 'offline/stubs', name);

const result = await build({
  root, configFile: false, publicDir: false, logLevel: 'warn',
  define: { 'process.env.NODE_ENV': '"production"' },
  plugins: [
    {
      name: 'offline-page', enforce: 'pre',
      resolveId(id) {
        if (/context\/ProfileContext(\.jsx)?$/.test(id)) return stub('ProfileContext.js');
        if (/utils\/conceptSearch(\.js)?$/.test(id)) return stub('conceptSearch.js');
        return null;
      },
      // Every browser the app supports reads woff2; the older copies would triple the size.
      transform(code, id) {
        return /katex.*\.css/.test(id) ? { code: code.replace(/,\s*url\([^)]*\.(?:woff|ttf)\)\s*format\(["'](?:woff|truetype)["']\)/g, ''), map: null } : null;
      },
    },
    react(),
  ],
  build: {
    write: false, cssCodeSplit: false, assetsInlineLimit: Number.MAX_SAFE_INTEGER,
    target: ['chrome80', 'edge88', 'firefox78', 'safari14'],
    lib: { entry: path.join(root, 'offline/main.jsx'), formats: ['iife'], name: 'SapereOffline', fileName: 'offline' },
  },
});
const output = [result].flat().flatMap((r) => r.output);
const js = output.filter((f) => f.type === 'chunk').map((f) => f.code).join('\n');
const css = output.filter((f) => f.fileName.endsWith('.css')).map((f) => f.source).join('\n');

const banned = ['firestore.googleapis.com', 'firebaseapp.com', 'identitytoolkit'].filter((s) => js.includes(s));
if (banned.length) throw new Error(`offline page must not contain Firebase (${banned.join(', ')}): check offline/stubs`);
const left = css.match(/url\((?!["']?data:)[^)]+\)/);
if (!css || left) throw new Error(`offline page styles still load a file: ${left?.[0] || 'no CSS'}`);

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="${OFFLINE_PAGE_MARK}" content="1">
<meta name="robots" content="noindex">
<meta name="theme-color" content="#f6ead8">
<title>Secret Study (offline)</title>
<style>${css.replace(/<\/style/gi, '<\\/style')}</style>
</head>
<body>
<div id="root"></div>
<script>${js.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--')}</script>
</body>
</html>
`;
fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
fs.writeFileSync(path.join(root, 'dist/offline.html'), html);
console.log(`offline page: ${Math.round(html.length / 1024)} KB`);
