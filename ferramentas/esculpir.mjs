// Uso: cd ferramentas && npm install && node esculpir.mjs dragao && node esculpir.mjs gente
// Grava ../dados/dragao.js e ../dados/gente.js
import { writeFileSync } from 'node:fs';
import { empacotar } from './sdf.mjs';
import * as D from './dragao.mjs';
import * as G from './gente.mjs';
const grava = (arq, M, extra) => {
  const txt = '// Gerado por ferramentas/esculpir.mjs. Não edite à mão.\nwindow.MALHAS=Object.assign(window.MALHAS||{},' + JSON.stringify(M).replace(/\},"/g, '},\n"') + ');\nwindow.OSSOS=Object.assign(window.OSSOS||{},' + JSON.stringify(extra) + ');\n';
  writeFileSync(new URL('../dados/' + arq, import.meta.url), txt); console.log(arq, (txt.length / 1048576).toFixed(2), 'MiB');
};
const so = process.argv[2], M = {};
if (!so || so === 'dragao') {
  const d = await D.gerar(); for (const k of ['corpo', 'corpoLeve', 'duras', 'membranas']) M['dragao_' + k] = empacotar(k === 'duras' || k === 'membranas' ? G.orientar(d[k]) : d[k]);
  grava('dragao.js', M, { dragao: D.ossos, olho: d.olho, focinho: d.focinho });
}
if (!so || so === 'gente') { const g = await G.gerar(), N = {}; for (const k in g) N[k] = empacotar(g[k]); grava('gente.js', N, { humano: G.ossosH }); }
