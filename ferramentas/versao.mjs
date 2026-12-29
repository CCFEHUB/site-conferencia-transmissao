// Carimba uma versão nova nos arquivos, para ninguém ver cópia antiga guardada no navegador.
// Rodar antes de publicar: node ferramentas/versao.mjs
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
const raiz = new URL('../', import.meta.url), arq = new URL('index.html', raiz), v = Date.now().toString(36);
let h = readFileSync(arq, 'utf8');
const mapa = JSON.parse(h.match(/<script type="importmap">(.*?)<\/script>/s)[1]);
for (const k of Object.keys(mapa.imports)) if (k.startsWith('./')) delete mapa.imports[k];
for (const f of readdirSync(raiz)) if (f.endsWith('.js') && f !== 'site.js') mapa.imports['./' + f] = `./${f}?v=${v}`;
h = h.replace(/<script type="importmap">.*?<\/script>/s, () => `<script type="importmap">${JSON.stringify(mapa)}</script>`)
  .replace(/href="style\.css[^"]*"/, `href="style.css?v=${v}"`).replace(/src="site\.js[^"]*"/, `src="site.js?v=${v}"`)
  .replace(/<html([^>]*?)( data-v="[^"]*")?>/, `<html$1 data-v="${v}">`);
writeFileSync(arq, h); console.log('versão', v);
