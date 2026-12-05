// Lua e o Jardim dos Sonhos — desenho das 4 fases
// chao: [x, y, largura] blocos de terra que vão até o fundo
// plataformas: [x, y, largura, tipo, extras] — só dá para subir por cima
//   extras: { mov: {dx, dy, t}, grupo: 'nome' (aparece quando o grupo é revelado) }
(function () {
  const F = [];

  // ===================== FASE 1 =====================
  F.push({
    id: 1,
    nome: 'O Jardim que Desperta',
    tema: 'aurora',
    largura: 4400, altura: 720,
    inicio: { x: 150, y: 600 },
    luaDormindo: true,
    chao: [[0, 600, 900], [1020, 600, 980], [2000, 400, 500], [2500, 600, 450], [3150, 600, 1250]],
    plataformas: [
      [1250, 480, 160, 'pedra'],
      [3000, 585, 110, 'folha', { mov: { dx: 0, dy: 6, t: 3 } }],
      [3420, 335, 200, 'pedra'],
    ],
    agua: 655,
    flores: [
      { x: 760, y: 600 },
      { x: 1880, y: 600, cresce: 70 },
      { x: 2250, y: 400 },
      { x: 3300, y: 600, cresce: 90 },
      { x: 3600, y: 600 },
    ],
    sementes: [[1330, 440], [2420, 360], [3520, 295]],
    checkpoints: [[150, 600], [1700, 600], [2620, 600], [3800, 600]],
    npcs: [{ quem: 'faisca', x: 520, y: 600, dorme: true }],
    objetivo: { tipo: 'arco', x: 4150, y: 600, precisa: 'flores' },
    presente: { de: 'faisca', tipo: 'luzinha', texto: 'A Faísca te deu uma luzinha mágica!' },
  });

  // ===================== FASE 2 =====================
  F.push({
    id: 2,
    nome: 'O Rio de Estrelas',
    tema: 'crepusculo',
    largura: 5000, altura: 720,
    inicio: { x: 120, y: 600 },
    chao: [[0, 600, 700], [1450, 600, 500], [3300, 600, 600], [4400, 600, 600]],
    plataformas: [
      [810, 590, 130, 'pedra'],
      [1010, 565, 130, 'pedra'],
      [1220, 575, 130, 'folha', { mov: { dx: 50, dy: 0, t: 4 } }],
      [1600, 460, 120, 'estrela'],
      [3990, 580, 130, 'folha', { mov: { dx: 0, dy: 30, t: 3 } }],
      [4210, 570, 130, 'folha', { mov: { dx: 50, dy: 0, t: 4 } }],
      [4120, 430, 110, 'estrela'],
    ],
    agua: 650,
    sementes: [[1660, 420], [2650, 430], [4175, 395]],
    checkpoints: [[120, 600], [1500, 600], [3350, 600], [4500, 600]],
    npcs: [{ quem: 'mosgo', x: 1830, y: 600, dorme: true, rio: { a: 2050, b: 3200, topo: 560 } }],
    objetivo: { tipo: 'portal', x: 4800, y: 600, precisa: 'mosgo' },
    presente: { de: 'mosgo', tipo: 'coroa', texto: 'O Mosgo te deu uma coroa de flores!' },
  });

  // ===================== FASE 3 =====================
  const cog = (x, y, w, g, cor) => [x, y, w, 'cogumelo', { grupo: g, cor: cor }];
  F.push({
    id: 3,
    nome: 'A Floresta dos Sussurros',
    tema: 'noite',
    largura: 5100, altura: 720,
    inicio: { x: 120, y: 600 },
    escuro: true,
    chao: [[0, 600, 1100], [1700, 600, 800], [2500, 330, 800], [4130, 560, 970]],
    plataformas: [
      cog(1160, 520, 130, 'L1', '#7ee8f0'), cog(1350, 440, 130, 'L1', '#f5a8ff'), cog(1540, 520, 130, 'L1', '#7ee8f0'),
      cog(2280, 505, 130, 'L2', '#a8ffcf'), cog(2380, 415, 110, 'L2', '#f5a8ff'),
      cog(3400, 400, 130, 'L3', '#7ee8f0'), cog(3590, 450, 130, 'L3', '#ffd38a'), cog(3780, 410, 130, 'L3', '#a8ffcf'), cog(3970, 460, 130, 'L3', '#f5a8ff'),
      cog(4600, 460, 130, 'L4', '#7ee8f0'), cog(4730, 370, 130, 'L4', '#ffd38a'),
      [700, 470, 140, 'galho'],
    ],
    lanternas: [
      { x: 900, y: 600, grupo: 'L1' },
      { x: 2200, y: 600, grupo: 'L2' },
      { x: 3200, y: 330, grupo: 'L3' },
      { x: 4450, y: 560, grupo: 'L4' },
    ],
    sementes: [[770, 430], [2900, 290], [4795, 330]],
    checkpoints: [[120, 600], [1760, 600], [2560, 330], [4260, 560]],
    npcs: [{ quem: 'triluz', x: 380, y: 600, dorme: true }],
    objetivo: { tipo: 'arvore', x: 4940, y: 560, precisa: 'lanternas' },
    presente: { de: 'triluz', tipo: 'estrela', texto: 'A Triluz te deu uma estrela dourada!' },
  });

  // ===================== FASE 4 =====================
  const nv = (x, y, w, ex) => [x, y, w, 'nuvem', ex];
  const pe = (x, y, w) => [x, y, w, 'estrela', { grupo: 'E' }];
  F.push({
    id: 4,
    nome: 'O Lar que Brilha',
    tema: 'ceu',
    largura: 3800, altura: 1440,
    inicio: { x: 150, y: 1340 },
    chao: [[0, 1340, 700], [3350, 440, 450]],
    plataformas: [
      nv(720, 1260, 200), nv(940, 1180, 200), nv(1160, 1100, 200), nv(1380, 1020, 200),
      nv(1160, 940, 200), nv(940, 860, 200), nv(1160, 780, 200), nv(1380, 700, 240),
      nv(1640, 660, 180, { mov: { dx: 0, dy: 25, t: 4 } }), nv(1840, 600, 200), nv(2060, 640, 180), nv(2260, 580, 200),
      nv(2480, 640, 340),
      nv(2560, 500, 180), nv(2340, 420, 200), nv(2560, 340, 180),
      pe(2840, 575, 150), pe(3010, 510, 150), pe(3180, 445, 150),
    ],
    estrelinhas: [[1040, 1120], [1040, 800], [1940, 540], [2650, 440], [2650, 280]],
    sementes: [[1560, 650], [2360, 520], [3085, 450]],
    checkpoints: [[150, 1340], [1440, 700], [2510, 640]],
    npcs: [
      { quem: 'mosgo', x: 2750, y: 640, enfeite: true },
      { quem: 'triluz', x: 2610, y: 640, enfeite: true },
    ],
    objetivo: { tipo: 'casa', x: 3580, y: 440, precisa: 'estrelinhas' },
    presente: { de: 'lua', tipo: 'abraco', texto: '' },
  });

  window.FASES = F;
})();
