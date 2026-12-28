// Interface: barras, objetivos, marcadores no mundo, avisos e ajuda por modo.
'use strict';
J.iniciaHud = function () {
  const $ = i => document.getElementById(i), H = J.hud = {}, V = _v(), marc = $('marcas'), pool = []; let tF = 0, fila = [], tA = 0, alvoA = null, txA = '', tHud = 0;
  H.fala = (t, dur = 3.6) => { if (fila[fila.length - 1] !== t && fila.length < 3) fila.push(t); H.dur = dur; };
  H.semAlerta = () => { tA = 0; }; H.alerta = (p, t = 'Balista!') => { alvoA = p.clone(); txA = t; tA = 1.6; };
  const AJUDA = {
    voo: [['Mouse', 'mirar e guiar'], ['W / S', 'bater asas / frear e pairar'], ['A / D', 'virar'], ['Espaço / Shift', 'subir / mergulhar'], ['Clique', 'cuspir fogo'], ['Botão direito', 'rajada de asas'], ['F', 'pousar'], ['T', 'travar alvo'], ['C', 'trocar câmera']],
    solo: [['W A S D', 'andar'], ['Shift', 'investida contra muros'], ['Clique', 'mordida'], ['Botão direito', 'cauda'], ['Q', 'garras no chão'], ['E', 'cuspir fogo'], ['T', 'travar alvo'], ['Espaço', 'decolar'], ['F', 'desmontar']],
    pe: [['W A S D', 'andar'], ['Clique', 'espada'], ['Botão direito', 'bloquear'], ['Espaço', 'rolar'], ['Q', 'dragão: morder'], ['E', 'dragão: cauda'], ['R', 'dragão: fogo'], ['T', 'travar alvo'], ['F', 'montar ou chamar']],
  }, BOT = {
    voo: [['Fogo', 'M0', 'g'], ['Rajada', 'M2'], ['Subir', 'Space'], ['Mergulho', 'ShiftLeft'], ['Pousar', 'KeyF'], ['Alvo', 'KeyT'], ['Câmera', 'KeyC']], solo: [['Morder', 'M0', 'g'], ['Cauda', 'M2'], ['Fogo', 'KeyE'], ['Garras', 'KeyQ'], ['Investida', 'ShiftLeft'], ['Decolar', 'Space'], ['Descer', 'KeyF'], ['Alvo', 'KeyT']], pe: [['Espada', 'M0', 'g'], ['Bloquear', 'M2'], ['Rolar', 'Space'], ['Morder', 'KeyQ'], ['Cauda', 'KeyE'], ['Fogo', 'KeyR'], ['Montar', 'KeyF'], ['Alvo', 'KeyT']],
  };
  H.modo = m => { document.body.dataset.modo = m; const a = $('ajuda'); a.innerHTML = AJUDA[m].map(([k, t]) => `<div><kbd>${k}</kbd><span>${t}</span></div>`).join(''); a.classList.remove('some'); H.tAj = 16; J.ent.botoes(BOT[m]); };
  H.ajuda = () => { const a = $('ajuda'), s = a.classList.toggle('some'); H.tAj = s ? 0 : 999; };
  const barra = (id, v) => { const e = $(id); e.style.transform = `scaleX(${prende(v).toFixed(3)})`; e.parentElement.classList.toggle('baixo', v < .28); };
  const marca = (i, x, y, z, txt, cls) => { let e = pool[i]; if (!e) { e = document.createElement('div'); e.className = 'marca'; e.innerHTML = '<i></i><b></b>'; marc.append(e); pool.push(e); } V.set(x, y, z).project(J.cam); const atras = V.z > 1; let sx = V.x, sy = V.y; if (atras) { sx = -sx * 3; sy = -1; } const b = Math.max(Math.abs(sx) / .92, Math.abs(sy) / .80); const fora = b > 1; if (fora) { sx /= b; sy /= b; } e.className = 'marca ' + cls + (fora ? ' fora' : '') + (sx > .75 ? ' dir' : ''); e.style.transform = `translate(${((sx * .5 + .5) * innerWidth).toFixed(1)}px,${((.5 - sy * .5) * innerHeight).toFixed(1)}px)`; e.lastChild.textContent = txt; e.style.display = ''; };
  H.passo = dt => {
    const D = J.dragao, K = J.cav, G = J.jogo; tF -= dt; if (tF < 0) { const f = $('fala'); if (fila.length) { f.textContent = fila.shift(); f.classList.add('on'); tF = H.dur; } else f.classList.remove('on'); }
    if (H.tAj > 0 && (H.tAj -= dt) <= 0) $('ajuda').classList.add('some'); if ((tHud -= dt) < 0) { tHud = .1; barra('bVida', D.vida / 100); barra('bAsas', D.asas / 100); barra('bFogo', D.calor / 100); barra('bFol', D.folego / 100); barra('bCav', K.vida / 100); $('vel').textContent = Math.round(D.v.length() * 3.6); $('alt').textContent = Math.max(0, Math.round(D.p.y - T.alt(D.p.x, D.p.z)));
      G.obj.forEach((o, i) => { const e = $('o' + i); e.lastElementChild.textContent = o.txt(); e.classList.toggle('feito', !!o.feito); }); $('abates').textContent = J.exercito.mortos; barra('bMoral', (J.exercito.vivos[0] + J.exercito.reserva) / Math.max(1, J.exercito.totalI)); const S = J.senhor, r = J.rival, ar = r.vivo(), pe = ar || S.est === 'luta'; $('chefe').classList.toggle('on', pe); if (pe) { $('chefeN').textContent = ar ? 'Dragão vermelho' : 'Senhor do castelo'; barra('bChefe', ar ? r.hp / r.max : S.hp / S.max); } }
    $('mira').classList.toggle('bate', (G.tAc = (G.tAc || 0) - dt) > 0); $('mira').classList.toggle('fixo', !!G.fixo);
    let n = 0; const p = J.cam.position, me = (x, y, z, t, c) => marca(n++, x, y, z, t || Math.round(Math.hypot(x - p.x, z - p.z)) + ' m', c); if (G.ativo) { if (!G.obj[0].feito) { const l = J.madeiras.o.filter(o => o.on && o.tipo === 'catapulta').sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z)).slice(0, 2); for (const o of l) me(o.x, o.y + 6.5, o.z, '', 'alvo'); } else if (!G.obj[2].feito) me(CASTELO.x, CASTELO.h + 14, CASTELO.z + CASTELO.b - 6, '', 'alvo'); else if (J.senhor.est !== 'morto') me(J.senhor.p.x, J.senhor.p.y + 3, J.senhor.p.z, '', 'alvo'); if (J.rival.vivo()) me(J.rival.esf[0].p.x, J.rival.esf[0].p.y + 4, J.rival.esf[0].p.z, '', 'rival'); if (!K.montado) { const d = D.p.distanceTo(K.g.position); if (d > 9) me(D.p.x, D.p.y + 8, D.p.z, 'Dragão', 'meu'); } if (tA > 0) { tA -= dt; me(alvoA.x, alvoA.y, alvoA.z, txA, 'perigo'); } }
    for (let i = n; i < pool.length; i++) pool[i].style.display = 'none';
  };
};
