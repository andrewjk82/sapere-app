import { build } from 'vite';
import fs from 'node:fs';
const result = await build({
  configFile: false,
  build: {
    write: false,
    lib: { entry: 'design/hero3d/wardrobe.js', formats: ['iife'], name: 'Wardrobe' },
  },
});
const code = [result].flat()[0].output[0].code;
const license = fs.readFileSync('node_modules/three/LICENSE', 'utf8');
const html = `<!doctype html><html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Secret Study · Wardrobe</title>
<style>*{box-sizing:border-box}body{font:15px system-ui;background:#f6f5fc;color:#271c43}main{max-width:970px;margin:4vh auto;padding:18px}nav,footer{display:flex;gap:8px;flex-wrap:wrap}button,select{font:inherit;border:none;padding:12px;border-radius:14px;color:inherit;background:#f2effc;cursor:pointer}button{font-weight:700;background:white}button[aria-pressed=true],#cheer{background:#6741cc;color:white}article{display:grid;grid-template-columns:1.1fr 1fr;align-items:start;background:white;border-radius:24px;margin-top:18px}aside{background:radial-gradient(#fff7ed,#dbd1ff);text-align:center;border-radius:24px;position:sticky;top:0;padding:10px}canvas{width:100%;max-height:65vh;object-fit:contain;touch-action:pan-y;cursor:grab}footer{justify-content:center;align-items:center}section{display:grid;grid-template-columns:1fr 1fr;gap:12px;padding:20px}label{display:grid;gap:4px;font-size:14px;font-weight:650;min-width:0}select{width:100%}small{color:#6446a7;letter-spacing:2px}h1{margin:8px 0 16px}label:has(#guard){display:flex}label:has(#guard[hidden]){display:none}@media(max-width:700px){main{margin:0;padding:5px}article{display:block}canvas{max-height:35vh}button{padding:10px}section{padding:12px}aside{z-index:1}}</style>
<main><small>SECRET STUDY / 3D PREVIEW</small><h1>My Hero</h1><nav><button>Kai</button><button>Aria</button><button>Flame Buddy</button></nav>
<article><aside><canvas tabindex=0 width=600 height=600 aria-label="Drag to rotate"></canvas><p id=notice>Drag to rotate · Double-click to reset</p><footer><button id=next>Next look</button><button id=turn>Front view</button><label><input id=guard type=checkbox>Guard</label><button id=cheer>Celebrate</button><button id=reset>Reset</button></footer></aside><section id=controls></section></article><p>Preview only. No coins spent or changes saved.</p></main>
<script>/*${license}*/\n${code.replaceAll('</script', '<\\/script')}</script></html>`;
new Function(html.split('<script>')[1].split('</script>')[0]);
fs.writeFileSync('design/HeroWardrobe.html', html);
