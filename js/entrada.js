// Teclado, mouse (com captura do ponteiro) e toque. O jogo lê só códigos: teclas, M0 e M2.
'use strict';
J.iniciaEntrada = function (tela) {
  const E = J.ent = { t: new Set(), novo: new Set(), dx: 0, dy: 0, x: 0, y: 0, toque: false, preso: false, sens: 1 };
  E.tem = c => E.t.has(c); E.foi = c => E.novo.has(c); E.fim = () => { E.novo.clear(); E.dx = E.dy = 0; }; E.solta = () => { E.t.clear(); E.x = E.y = 0; };
  const desce = c => { if (!E.t.has(c)) E.novo.add(c); E.t.add(c); }, sobe = c => E.t.delete(c); E.desce = desce; E.sobe = sobe;
  addEventListener('keydown', e => { if (e.repeat && e.code !== 'Tab') { if (J.jogo.ativo) e.preventDefault(); return; } if (J.jogo.ativo && !e.ctrlKey && !e.metaKey && /^(Key|Space|Shift|Arrow|Digit)/.test(e.code)) e.preventDefault(); if (e.code === 'Escape' || e.code === 'KeyP') { J.jogo.pausa(); return; } desce(e.code.replace('ShiftRight', 'ShiftLeft')); });
  addEventListener('keyup', e => sobe(e.code.replace('ShiftRight', 'ShiftLeft'))); addEventListener('blur', () => { E.solta(); if (J.jogo.ativo) J.jogo.pausa(true); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && J.jogo.ativo) J.jogo.pausa(true); });
  tela.addEventListener('contextmenu', e => e.preventDefault());
  tela.addEventListener('mousedown', e => { if (E.toque || !J.jogo.ativo) return; E.captura(); if (E.preso || E.semTrava) desce('M' + e.button); }); addEventListener('mouseup', e => sobe('M' + e.button));
  // sem captura do ponteiro (página embutida), mover o mouse perto da borda também gira
  E.captura = () => { if (E.preso || E.toque) return; try { const p = tela.requestPointerLock(); if (p && p.catch) p.catch(() => { E.semTrava = true; }); } catch { E.semTrava = true; } };
  document.addEventListener('pointerlockchange', () => { const a = E.preso; E.preso = document.pointerLockElement === tela; if (E.preso) E.semTrava = false; if (a && !E.preso && J.jogo.ativo && !E.semTrava) J.jogo.pausa(true); }); document.addEventListener('pointerlockerror', () => { E.semTrava = true; });
  addEventListener('mousemove', e => { if (E.toque || !J.jogo.ativo) return; if (E.preso || E.semTrava) { E.dx += prende(e.movementX, -140, 140); E.dy += prende(e.movementY, -140, 140); } E.mx = e.clientX / innerWidth * 2 - 1; E.my = e.clientY / innerHeight * 2 - 1; });
  E.borda = dt => { if (E.toque || E.preso || !E.semTrava) return; const f = v => Math.sign(v || 0) * suave(.62, 1, Math.abs(v || 0)); E.dx += f(E.mx) * 900 * dt; E.dy += f(E.my) * 420 * dt; };
  // ---------- toque ----------
  const al = document.getElementById('toque'), dir = document.getElementById('direcional'), pino = dir.firstElementChild; let idD = null, idO = null, ox = 0, oy = 0, lx = 0, ly = 0;
  E.usaToque = v => { E.toque = v; document.body.classList.toggle('toque', v); };
  al.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; e.preventDefault(); try { al.setPointerCapture(e.pointerId); } catch { /* sem captura */ } if (e.clientX < innerWidth * .42 && idD === null) { idD = e.pointerId; ox = e.clientX; oy = e.clientY; dir.style.left = ox + 'px'; dir.style.top = oy + 'px'; dir.classList.add('vivo'); } else if (idO === null) { idO = e.pointerId; lx = e.clientX; ly = e.clientY; } });
  al.addEventListener('pointermove', e => { if (e.pointerId === idD) { const dx = e.clientX - ox, dy = e.clientY - oy, d = Math.hypot(dx, dy), k = Math.min(1, 52 / (d || 1)); pino.style.transform = `translate(${dx * k}px,${dy * k}px)`; E.x = prende(dx / 52, -1, 1); E.y = prende(-dy / 52, -1, 1); } else if (e.pointerId === idO) { E.dx += (e.clientX - lx) * 2.6; E.dy += (e.clientY - ly) * 2.6; lx = e.clientX; ly = e.clientY; } });
  const solta = e => { if (e.pointerId === idD) { idD = null; E.x = E.y = 0; pino.style.transform = ''; dir.classList.remove('vivo'); } if (e.pointerId === idO) idO = null; }; al.addEventListener('pointerup', solta); al.addEventListener('pointercancel', solta);
  const botoes = document.getElementById('botoes'); E.botoes = l => { botoes.innerHTML = ''; for (const [nome, cod, cls] of l) { const b = document.createElement('button'); b.type = 'button'; b.textContent = nome; if (cls) b.className = cls; b.addEventListener('pointerdown', e => { e.preventDefault(); desce(cod); b.classList.add('ap'); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, () => { sobe(cod); b.classList.remove('ap'); }); botoes.append(b); } };
};
