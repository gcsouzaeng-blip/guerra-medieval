// Níveis de qualidade. O jogo mede o tempo de quadro e ajusta a resolução sozinho.
'use strict';
const QUALIDADES = {
  baixa: { nome: 'baixa', raios: 0, reflexo: 0, mp: .72, msaa: 0, sombra: 1024, amSombra: 6, ao: 0, vol: 10, dof: 0, mb: 1, anel: 48, niveis: 7, passo0: .7, marca: 1024, grama: 3200, raioGrama: 34, soldados: 170, part: 1100, chuva: 1300, arvores: 260, luzes: 3, leve: true, entulho: 420, sombraCada: 2 },
  media: { nome: 'media', raios: 1, reflexo: .5, mp: 1.35, msaa: 2, sombra: 2048, amSombra: 10, ao: 1, vol: 16, dof: 1, mb: 1, anel: 64, niveis: 7, passo0: .5, marca: 1024, grama: 7500, raioGrama: 44, soldados: 280, part: 2000, chuva: 2600, arvores: 460, luzes: 5, leve: false, entulho: 800, sombraCada: 1 },
  alta: { nome: 'alta', raios: 1, reflexo: .7, mp: 2.6, msaa: 4, sombra: 4096, amSombra: 16, ao: 1, vol: 26, dof: 1, mb: 1, anel: 96, niveis: 7, passo0: .32, marca: 2048, grama: 15000, raioGrama: 58, soldados: 420, part: 3200, chuva: 4200, arvores: 720, luzes: 6, leve: false, entulho: 1300, sombraCada: 1 },
};
