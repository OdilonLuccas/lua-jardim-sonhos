// Lua e o Jardim dos Sonhos — o jogo
(function () {
  'use strict';
  const W = 1280, H = 720, TAU = Math.PI * 2;
  const canvas = document.getElementById('tela');
  const c = canvas.getContext('2d');

  // ------------------------------------------------------------------
  // Tela: mantém 16:9 e fica nítida em qualquer tamanho
  // ------------------------------------------------------------------
  function redimensionar() {
    const esc = Math.min(window.innerWidth / W, window.innerHeight / H);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.style.width = Math.floor(W * esc) + 'px';
    canvas.style.height = Math.floor(H * esc) + 'px';
    canvas.width = Math.round(W * esc * dpr);
    canvas.height = Math.round(H * esc * dpr);
  }
  window.addEventListener('resize', redimensionar);
  redimensionar();

  // ------------------------------------------------------------------
  // Imagens
  // ------------------------------------------------------------------
  // (Lua andando, Faísca, Mosgo andando e Triluz são bonecos articulados: veja bonecos.js)
  const NOMES_IMG = ['capa.jpg', 'mapa.jpg', 'lua_aponta.png', 'lua_abraco.png', 'lua_dorme.png',
    'mosgo_feliz.png', 'mosgo_dorme.png', 'triluz_dorme.png', 'semente_vaso.png', 'lua_anda.png', 'lua_parada.png',
    'semente_folha.png', 'semente_pedra.png', 'semente_tronco.png'];
  const IMG = {};
  let carregadas = 0;
  const BASE = (document.currentScript && document.currentScript.dataset.base) || 'jogo/img/';
  NOMES_IMG.forEach(n => {
    const im = new Image();
    im.onload = im.onerror = () => { carregadas++; };
    im.src = BASE + n;
    IMG[n.replace(/\.(png|jpg)$/, '')] = im;
  });

  // bonecos articulados (partes geradas por ferramentas/recortar_partes.py)
  const TOTAL_IMG = NOMES_IMG.length + Bonecos.carregar(BASE);
  const imagensProntas = () => carregadas + Bonecos.prontas();

  function desenharImg(nome, x, y, altura, opts) {
    // desenha a imagem com os pés (base) em x,y
    opts = opts || {};
    const im = IMG[nome];
    if (!im || !im.width) return;
    const s = altura / im.height;
    const w = im.width * s;
    c.save();
    c.translate(x, y);
    if (opts.rot) c.rotate(opts.rot);
    c.scale((opts.virar ? -1 : 1) * (opts.sx || 1), opts.sy || 1);
    if (opts.alfa !== undefined) c.globalAlpha = opts.alfa;
    c.drawImage(im, -w / 2, -altura, w, altura);
    c.restore();
  }

  // desenha um quadro de uma folha desenhada (ex.: a Lua andando), com a cabeça em x e os pés em y
  function desenharQuadro(nome, i, x, y, altura, opts) {
    opts = opts || {};
    const m = (window.QUADROS || {})[nome], im = IMG[nome];
    if (!m || !im || !im.width) return;
    const s = altura / m.h;
    c.save();
    c.translate(x, y);
    if (opts.rot) c.rotate(opts.rot);
    c.scale((opts.virar ? -1 : 1) * (opts.sx || 1) * s, (opts.sy || 1) * s);
    if (opts.alfa !== undefined) c.globalAlpha *= opts.alfa;
    const k = ((i % m.n) + m.n) % m.n;
    c.drawImage(im, k * m.w, 0, m.w, m.h, -m.cx, -m.pesY, m.w, m.h);
    c.restore();
  }

  // desenha um boneco articulado; 'dono' guarda a pose atual para as trocas serem suaves
  function boneco(nome, est, x, y, altura, opts, dono, info) {
    opts = opts || {};
    const alvo = Bonecos.pose(nome, est, tempo + (opts.fase || 0), info);
    let pose = alvo;
    if (dono) {
      if (!dono._pose || dono._pn !== nome) dono._pose = JSON.parse(JSON.stringify(alvo));
      else Bonecos.misturar(dono._pose, alvo, 1 - Math.exp(-Math.max(0, Math.min(0.1, tempo - dono._pt)) * (opts.suave || 16)));
      dono._pt = tempo; dono._pn = nome;
      pose = dono._pose;
    }
    if (opts.rot || opts.sx || opts.sy || opts.dy) {
      pose = Object.assign({}, pose, {
        rot: (pose.rot || 0) + (opts.rot || 0), sx: (pose.sx || 1) * (opts.sx || 1),
        sy: (pose.sy || 1) * (opts.sy || 1), dy: (pose.dy || 0) + (opts.dy || 0),
      });
    }
    Bonecos.desenhar(c, nome, x, y, altura, pose, opts);
  }

  // ------------------------------------------------------------------
  // Progresso salvo
  // ------------------------------------------------------------------
  const CHAVE = 'luaJardim.progresso';
  let prog;
  try { prog = JSON.parse(localStorage.getItem(CHAVE)); } catch (e) { prog = null; }
  if (!prog || !prog.sementes) prog = { liberada: 1, completas: [], sementes: { 1: [], 2: [], 3: [], 4: [] } };
  const salvar = () => { try { localStorage.setItem(CHAVE, JSON.stringify(prog)); } catch (e) { /* ok */ } };
  const totalSementes = () => [1, 2, 3, 4].reduce((s, k) => s + (prog.sementes[k] || []).length, 0);
  const completou = id => prog.completas.indexOf(id) >= 0;

  // ------------------------------------------------------------------
  // Controles: teclado, toque e controle (gamepad)
  // ------------------------------------------------------------------
  const teclas = {};
  const batidas = {};        // teclas apertadas desde o último quadro (mesmo toques rapidinhos)
  const toques = new Map();
  let toquesNovos = [];
  let mostraToque = false;
  const inp = { esq: false, dir: false, pulo: false, magia: false, pausa: false };
  const ant = Object.assign({}, inp);
  const apertou = {};
  let qualquerTecla = false;

  window.addEventListener('keydown', e => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].indexOf(e.code) >= 0) e.preventDefault();
    if (!e.repeat) qualquerTecla = true;
    teclas[e.code] = true;
    batidas[e.code] = true;
    Som.iniciar();
  });
  window.addEventListener('keyup', e => { teclas[e.code] = false; });
  window.addEventListener('blur', () => { for (const k in teclas) teclas[k] = false; });

  function paraLogico(e) {
    const r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H };
  }
  canvas.addEventListener('pointerdown', e => {
    e.preventDefault();
    Som.iniciar();
    if (e.pointerType === 'touch') mostraToque = true;
    const p = paraLogico(e);
    toques.set(e.pointerId, p);
    toquesNovos.push(p);
    try { canvas.setPointerCapture(e.pointerId); } catch (er) { /* ok */ }
  });
  canvas.addEventListener('pointermove', e => { if (toques.has(e.pointerId)) toques.set(e.pointerId, paraLogico(e)); });
  const solta = e => toques.delete(e.pointerId);
  canvas.addEventListener('pointerup', solta);
  canvas.addEventListener('pointercancel', solta);
  canvas.addEventListener('contextmenu', e => e.preventDefault());

  const BOTOES = {
    esq: { x: 105, y: 625, r: 60, icone: '◀' },
    dir: { x: 255, y: 625, r: 60, icone: '▶' },
    magia: { x: 1025, y: 640, r: 54, icone: '✨' },
    pulo: { x: 1170, y: 595, r: 66, icone: '⬆' },
  };
  function botaoTocado(b) {
    for (const p of toques.values()) if (Math.hypot(p.x - b.x, p.y - b.y) < b.r * 1.3) return true;
    for (const p of toquesNovos) if (Math.hypot(p.x - b.x, p.y - b.y) < b.r * 1.3) return true;
    return false;
  }

  function lerControles() {
    Object.assign(ant, inp);
    const k = {};
    for (const n in teclas) k[n] = teclas[n] || batidas[n];
    for (const n in batidas) { k[n] = true; delete batidas[n]; }
    let gp = null;
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const p of pads) if (p && p.connected) { gp = p; break; }
    const gb = i => !!(gp && gp.buttons[i] && gp.buttons[i].pressed);
    const ax = gp ? gp.axes[0] || 0 : 0;
    const jogando = cena === 'jogo' && mostraToque;
    inp.esq = !!(k.ArrowLeft || k.KeyA) || ax < -0.4 || gb(14) || (jogando && botaoTocado(BOTOES.esq));
    inp.dir = !!(k.ArrowRight || k.KeyD) || ax > 0.4 || gb(15) || (jogando && botaoTocado(BOTOES.dir));
    inp.pulo = !!(k.Space || k.ArrowUp || k.KeyW) || gb(0) || gb(12) || (jogando && botaoTocado(BOTOES.pulo));
    inp.magia = !!(k.KeyZ || k.KeyX || k.KeyE || k.Enter || k.NumpadEnter) || gb(1) || gb(2) || gb(3) || (jogando && botaoTocado(BOTOES.magia));
    inp.pausa = !!(k.Escape || k.KeyP) || gb(9) || gb(8);
    for (const n in inp) apertou[n] = inp[n] && !ant[n];
    if (gp && gp.buttons.some(b => b.pressed)) Som.iniciar();
  }
  const confirmou = () => apertou.pulo || apertou.magia || (cena !== 'jogo' && toquesNovos.length > 0);

  // ------------------------------------------------------------------
  // Cenas e transições
  // ------------------------------------------------------------------
  let cena = 'carregando';
  let fade = 1, fadeAlvo = 0, aoEscurecer = null;
  function trocar(fn) { if (aoEscurecer) return; fadeAlvo = 1; aoEscurecer = fn; }

  let tempo = 0;
  let J = null;              // estado da fase atual
  let mapaSel = 1, mapaDestaque = 0;
  let pres = null;           // cena de presente
  let fin = null;            // cena final
  let pausa = null;          // menu de pausa

  // ------------------------------------------------------------------
  // Partículas
  // ------------------------------------------------------------------
  let parts = [];
  function brilhos(x, y, n, cor, forca) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, v = (forca || 160) * (0.3 + Math.random());
      parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, vida: 0.6 + Math.random() * 0.8, max: 1.4, cor: cor || '#fff3b0', tam: 2 + Math.random() * 3, tipo: 'b' });
    }
  }
  function coracoes(x, y, n) {
    for (let i = 0; i < n; i++) parts.push({ x: x + (Math.random() - 0.5) * 60, y, vx: (Math.random() - 0.5) * 60, vy: -60 - Math.random() * 80, vida: 1.5 + Math.random(), max: 2.5, cor: ['#ff8fb1', '#ffb3c7', '#ffd1e0'][i % 3], tam: 7 + Math.random() * 6, tipo: 'c' });
  }
  function atualizarParts(dt) {
    for (const p of parts) {
      p.vida -= dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.tipo === 'b') { p.vx *= 0.96; p.vy = p.vy * 0.96 + 30 * dt; } else { p.vx = Math.sin(p.vida * 3) * 30; }
    }
    parts = parts.filter(p => p.vida > 0);
  }
  function desenharParts() {
    for (const p of parts) {
      const a = Math.min(1, p.vida / 0.5);
      c.globalAlpha = a;
      if (p.tipo === 'c') Arte.coracao(c, p.x, p.y, p.tam, p.cor);
      else { c.fillStyle = p.cor; c.beginPath(); c.arc(p.x, p.y, p.tam, 0, TAU); c.fill(); }
    }
    c.globalAlpha = 1;
  }

  // ------------------------------------------------------------------
  // Montar uma fase
  // ------------------------------------------------------------------
  function iniciarFase(id) {
    const F = window.FASES[id - 1];
    J = {
      F, t: 0, intro: 3.2, idle: 0, concluindo: 0, travaAviso: 0,
      cam: { x: 0, y: Math.max(0, F.altura - H) },
      chao: F.chao.map(b => ({ x: b[0], y: b[1], w: b[2] })),
      plats: F.plataformas.map((p, i) => {
        const ex = p[4] || {};
        return { id: 'p' + i, x0: p[0], y0: p[1], x: p[0], y: p[1], w: p[2], tipo: p[3], mov: ex.mov, grupo: ex.grupo, cor: ex.cor, alfa: ex.grupo ? 0 : 1, dx: 0, dy: 0 };
      }),
      flores: (F.flores || []).map(f => ({ x: f.x, y: f.y, cresce: f.cresce || 0, prog: 0, aberta: false, plat: null })),
      sementes: (F.sementes || []).map((s, i) => ({ x: s[0], y: s[1], i, pega: (prog.sementes[F.id] || []).indexOf(i) >= 0, anim: 0 })),
      estrelinhas: (F.estrelinhas || []).map(s => ({ x: s[0], y: s[1], pega: false })),
      lanternas: (F.lanternas || []).map(l => ({ x: l.x, y: l.y, grupo: l.grupo, acesa: 0, ligada: false })),
      cps: F.checkpoints.map((p, i) => ({ x: p[0], y: p[1], i, ativo: i === 0 })),
      revelados: {},
      npcs: [],
      obj: Object.assign({}, F.objetivo),
    };
    J.cp = J.cps[0];
    const ini = F.inicio;
    J.lua = { x: ini.x, y: ini.y, vx: 0, vy: 0, chao: true, plat: null, dir: 1, coyote: 0, buffer: 0, passo: 0, aponta: 0, pouso: 0, flutuando: false, estado: F.luaDormindo ? 'dorme' : 'normal', sumir: 0, acordaT: 0 };
    J.faisca = { x: ini.x - 60, y: ini.y - 130, dorme: false, dica: null, dicaT: 0 };
    F.npcs.forEach(n => {
      if (n.quem === 'faisca') { J.faisca.dorme = true; J.faisca.x = n.x; J.faisca.y = n.y - 30; return; }
      const o = { quem: n.quem, x: n.x, y: n.y, dorme: !!n.dorme, enfeite: !!n.enfeite, estado: n.dorme ? 'dorme' : 'parado', dir: 1, t: 0, rio: n.rio };
      if (n.rio) { o.plat = { id: 'mosgo', x: 0, y: n.rio.topo, w: 160, tipo: 'mosgo', alfa: 0, dx: 0, dy: 0 }; J.plats.push(o.plat); }
      J.npcs.push(o);
    });
    // flores que crescem viram plataformas
    J.flores.forEach(f => {
      if (f.cresce) { f.plat = { id: 'flor', x: f.x - 58, y: f.y - 56, w: 116, tipo: 'flor', alfa: 0, dx: 0, dy: 0 }; J.plats.push(f.plat); }
    });
    // onde cada sementinha está apoiada (chão = pedra/tronco/folha; no ar = folha flutuante)
    J.sementes.forEach(s => {
      let base = null, noChao = false;
      J.chao.forEach(b => { if (s.x > b.x + 10 && s.x < b.x + b.w - 10 && b.y >= s.y && b.y - s.y < 90 && (base === null || b.y < base)) { base = b.y; noChao = true; } });
      J.plats.forEach(p => { if (!p.mov && p.tipo !== 'mosgo' && p.tipo !== 'flor' && s.x > p.x + 6 && s.x < p.x + p.w - 6 && p.y >= s.y && p.y - s.y < 90 && (base === null || p.y < base)) { base = p.y; noChao = false; } });
      s.base = base;
      s.var = (base !== null && noChao) ? ['semente_pedra', 'semente_tronco', 'semente_folha'][s.i % 3] : 'semente_folha';
    });
    J.plantas = Natureza.espalhar(F, J);
    parts = [];
    cena = 'jogo';
    pausa = null;
    Som.musica(F.tema);
  }

  function objetivoPronto() {
    const p = J.obj.precisa;
    if (p === 'flores') return J.flores.every(f => f.aberta);
    if (p === 'mosgo') return J.npcs.every(n => n.quem !== 'mosgo' || !n.dorme);
    if (p === 'lanternas') return J.lanternas.every(l => l.ligada);
    if (p === 'estrelinhas') return J.estrelinhas.every(s => s.pega);
    return true;
  }

  function revelar(grupo) {
    if (J.revelados[grupo]) return;
    J.revelados[grupo] = true;
    Som.sfx('aparece');
    J.plats.forEach(p => { if (p.grupo === grupo) { p.revelando = true; brilhos(p.x + p.w / 2, p.y, 10, '#c8fff0', 120); } });
  }

  // lista do que ainda falta fazer (a Faísca usa para dar dicas)
  function pendentes() {
    const l = [];
    if (J.faisca.dorme) l.push({ x: J.faisca.x, y: J.faisca.y });
    J.npcs.forEach(n => { if (n.dorme) l.push({ x: n.x, y: n.y - 60 }); });
    J.flores.forEach(f => { if (!f.aberta) l.push({ x: f.x, y: f.y - 70 }); });
    J.lanternas.forEach(la => { if (!la.ligada) l.push({ x: la.x + 18, y: la.y - 70 }); });
    J.estrelinhas.forEach(s => { if (!s.pega) l.push({ x: s.x, y: s.y }); });
    if (!l.length) l.push({ x: J.obj.x, y: J.obj.y - 120 });
    return l;
  }

  // ------------------------------------------------------------------
  // Física da Lua
  // ------------------------------------------------------------------
  const LUA_W = 36, LUA_H = 96;
  const GRAV = 1800, PULO = 800, VEL = 250, FLUTUA = 150;

  function atualizarLua(dt) {
    const L = J.lua, F = J.F;
    if (L.estado === 'dorme') {
      if (qualquerTecla || toquesNovos.length || apertou.pulo || apertou.magia || apertou.esq || apertou.dir) {
        L.estado = 'acordando'; L.acordaT = 1.1; Som.sfx('acordar'); brilhos(L.x, L.y - 40, 24, '#fff3b0', 140);
      }
      return;
    }
    if (L.estado === 'acordando') { L.acordaT -= dt; if (L.acordaT <= 0) L.estado = 'normal'; return; }
    if (L.estado === 'volta') {
      L.sumir -= dt;
      if (L.sumir <= 0) {
        L.estado = 'normal'; L.x = J.cp.x; L.y = J.cp.y - 2; L.vx = 0; L.vy = 0;
        brilhos(L.x, L.y - 50, 30, '#fff3b0', 160); Som.sfx('volta');
      }
      return;
    }

    // movimento horizontal
    let alvo = 0;
    if (inp.esq) alvo -= VEL;
    if (inp.dir) alvo += VEL;
    if (alvo) L.dir = Math.sign(alvo);
    const acel = L.chao ? 2400 : 1600;
    if (alvo) L.vx += Math.sign(alvo - L.vx) * Math.min(Math.abs(alvo - L.vx), acel * dt);
    else L.vx -= Math.sign(L.vx) * Math.min(Math.abs(L.vx), (L.chao ? 2800 : 900) * dt);

    // pulo com tempo de tolerância
    L.coyote = L.chao ? 0.12 : L.coyote - dt;
    L.buffer = apertou.pulo ? 0.15 : L.buffer - dt;
    if (L.buffer > 0 && L.coyote > 0) {
      L.vy = -PULO; L.chao = false; L.coyote = 0; L.buffer = 0; L.plat = null;
      Som.sfx('pulo'); brilhos(L.x, L.y, 6, '#ffffff', 80);
    }
    let g = GRAV;
    if (L.vy < 0 && !inp.pulo) g *= 2.2;
    L.vy += g * dt;
    L.flutuando = false;
    if (inp.pulo && L.vy > FLUTUA) { L.vy = Math.max(FLUTUA, L.vy - 3000 * dt); L.flutuando = true; }
    if (L.vy > 1100) L.vy = 1100;

    // carregada por plataforma que se move
    if (L.plat && L.chao) { L.x += L.plat.dx; L.y += L.plat.dy; }

    // eixo X
    L.x += L.vx * dt;
    for (const b of J.chao) {
      if (L.y > b.y + 0.5 && L.y - LUA_H < b.y + 4000 && L.x + LUA_W / 2 > b.x && L.x - LUA_W / 2 < b.x + b.w) {
        if (L.x < b.x + b.w / 2) L.x = b.x - LUA_W / 2; else L.x = b.x + b.w + LUA_W / 2;
        L.vx = 0;
      }
    }
    L.x = Math.max(24, Math.min(F.largura - 24, L.x));

    // eixo Y
    const yAntes = L.y;
    L.y += L.vy * dt;
    const estavaNoChao = L.chao;
    const vyAntes = L.vy;
    L.chao = false;
    let pousou = null;
    for (const b of J.chao) {
      if (L.x + LUA_W / 2 > b.x + 2 && L.x - LUA_W / 2 < b.x + b.w - 2 && L.vy >= 0 && yAntes <= b.y + 1 && L.y >= b.y) {
        L.y = b.y; pousou = b;
      }
    }
    if (!pousou) {
      for (const p of J.plats) {
        if (p.alfa < 0.6) continue;
        if (L.x + LUA_W / 2 > p.x - 4 && L.x - LUA_W / 2 < p.x + p.w + 4 && L.vy >= 0 && yAntes <= p.y + 3 + Math.max(0, p.dy) && L.y >= p.y) {
          L.y = p.y; pousou = p; break;
        }
      }
    }
    if (pousou) {
      L.chao = true; L.vy = 0; L.plat = pousou.tipo ? pousou : null;
      if (!estavaNoChao && vyAntes > 350) { L.pouso = 0.15; Som.sfx('pousar'); }
    } else L.plat = null;

    if (L.chao && Math.abs(L.vx) > 20) L.passo += dt * 11;
    if (L.flutuando && Math.random() < 0.5) parts.push({ x: L.x + (Math.random() - 0.5) * 30, y: L.y - 10, vx: 0, vy: 30, vida: 0.7, max: 0.7, cor: '#fff6c8', tam: 2 + Math.random() * 2, tipo: 'b' });
    L.pouso = Math.max(0, L.pouso - dt);
    L.aponta = Math.max(0, L.aponta - dt);

    // caiu na água ou no buraco: volta com carinho, sem "game over"
    if (L.y > F.altura + 60) {
      L.estado = 'volta'; L.sumir = 0.9;
      brilhos(L.x, F.altura - 40, 20, '#bfe6ff', 200);
      J.faisca.x = L.x; J.faisca.y = F.altura - 60;
    }
  }

  // ------------------------------------------------------------------
  // Interações (botão de magia)
  // ------------------------------------------------------------------
  function perto(x, y, rx, ry) { return Math.abs(J.lua.x - x) < rx && Math.abs(J.lua.y - 50 - y) < ry; }

  function interagir() {
    const L = J.lua;
    L.aponta = 0.55;
    // Faísca dormindo
    if (J.faisca.dorme && perto(J.faisca.x, J.faisca.y, 130, 140)) {
      J.faisca.dorme = false; Som.sfx('acordar'); brilhos(J.faisca.x, J.faisca.y, 30, '#fff3b0'); coracoes(J.faisca.x, J.faisca.y - 30, 5);
      return;
    }
    for (const n of J.npcs) {
      if (n.dorme && perto(n.x, n.y - 60, 170, 160)) {
        n.dorme = false; n.estado = 'acordando'; n.t = 0;
        Som.sfx('acordar'); brilhos(n.x, n.y - 80, 30, '#fff3b0'); coracoes(n.x, n.y - 120, 6);
        return;
      }
    }
    for (const f of J.flores) {
      if (!f.aberta && perto(f.x, f.y - 60, 110, 140)) {
        f.aberta = true; Som.sfx('florir');
        brilhos(f.x, f.y - 70, 30, '#ffd1e0', 150);
        return;
      }
    }
    for (const la of J.lanternas) {
      if (!la.ligada && perto(la.x + 18, la.y - 60, 120, 140)) {
        la.ligada = true; Som.sfx('lanterna'); brilhos(la.x + 18, la.y - 62, 30, '#ffd38a', 150);
        setTimeout(() => { if (J && J.lanternas.indexOf(la) >= 0) revelar(la.grupo); }, 500);
        return;
      }
    }
    // magia livre: só brilhinhos
    brilhos(L.x + L.dir * 20, L.y - 90, 12, ['#fff3b0', '#ffd1e0', '#c8fff0'][Math.floor(Math.random() * 3)], 120);
    Som.sfx('flutua');
  }

  // ------------------------------------------------------------------
  // Atualizar a fase
  // ------------------------------------------------------------------
  function atualizarFase(dt) {
    const L = J.lua, F = J.F;
    J.t += dt;

    if (J.intro > 0) {
      J.intro -= dt;
      if (J.intro < 2.6 && L.estado !== 'dorme' && (apertou.pulo || apertou.magia || apertou.esq || apertou.dir)) J.intro = Math.min(J.intro, 0.4);
    }

    // plataformas móveis e reveladas
    for (const p of J.plats) {
      if (p.mov) {
        const ph = J.t * TAU / p.mov.t;
        const nx = p.x0 + Math.sin(ph) * p.mov.dx, ny = p.y0 + Math.sin(ph) * p.mov.dy;
        p.dx = nx - p.x; p.dy = ny - p.y; p.x = nx; p.y = ny;
      }
      if (p.revelando && p.alfa < 1) p.alfa = Math.min(1, p.alfa + dt * 1.5);
    }
    // flores crescendo
    for (const f of J.flores) {
      if (f.aberta && f.prog < 1) {
        f.prog = Math.min(1, f.prog + dt * 1.2);
        if (Math.random() < 0.4) brilhos(f.x, f.y - 56 - f.cresce * f.prog, 1, '#ffe1ec', 60);
      }
      if (f.plat) {
        const ny = f.y - 56 - f.cresce * f.prog - 6;
        f.plat.dy = ny - f.plat.y; f.plat.y = ny; f.plat.dx = 0;
        f.plat.alfa = f.prog >= 0.98 ? 1 : 0;
      }
    }
    J.lanternas.forEach(la => { if (la.ligada) la.acesa = Math.min(1, la.acesa + dt * 2); });

    // NPCs
    atualizarNpcs(dt);

    const congelada = J.concluindo > 0;
    if (!congelada && !(J.intro > 2.2 && L.estado !== 'dorme')) {
      atualizarLua(dt);
      if (apertou.magia && L.estado === 'normal') interagir();
    }

    // Faísca: companheira que segue a Lua e mostra o caminho
    const fa = J.faisca;
    const mexendo = inp.esq || inp.dir || inp.pulo;
    J.idle = (mexendo || L.estado !== 'normal') ? 0 : J.idle + dt;
    if (!fa.dorme) {
      if (!fa.dica && J.idle > 4) {
        const pend = pendentes();
        let melhor = null, md = 1e9;
        pend.forEach(p => { const d = Math.abs(p.x - L.x) + Math.abs(p.y - L.y) * 0.5; if (d < md) { md = d; melhor = p; } });
        if (melhor && md > 140 && md < 1400) { fa.dica = melhor; fa.dicaT = 0; }
      }
      if (fa.dica) {
        fa.dicaT += dt;
        if (Math.abs(L.x - fa.dica.x) < 150 || fa.dicaT > 7) fa.dica = null;
      }
      let tx, ty;
      if (fa.dica) { tx = fa.dica.x; ty = fa.dica.y - 70 + Math.sin(J.t * 3) * 12; }
      else { tx = L.x - 60 * L.dir; ty = L.y - 135 + Math.sin(J.t * 2.2) * 10; }
      const k = 1 - Math.exp(-dt * (fa.dica ? 2.5 : 4));
      fa.x += (tx - fa.x) * k; fa.y += (ty - fa.y) * k;
      if (fa.dica && Math.random() < 0.3) brilhos(fa.x, fa.y, 1, '#fff3b0', 50);
    }

    // sementinhas
    for (const s of J.sementes) {
      if (s.pega) { s.anim = Math.min(1, s.anim + dt * 1.5); continue; }
      if (L.estado === 'normal' && Math.hypot(L.x - s.x, L.y - 50 - s.y) < 60) {
        s.pega = true; s.anim = 0;
        const lista = prog.sementes[F.id] || (prog.sementes[F.id] = []);
        if (lista.indexOf(s.i) < 0) { lista.push(s.i); salvar(); }
        Som.sfx('coletar'); brilhos(s.x, s.y, 24, '#fff1d2'); coracoes(s.x, s.y - 20, 3);
      }
    }
    // estrelinhas (fase 4)
    for (const s of J.estrelinhas) {
      if (!s.pega && L.estado === 'normal' && Math.hypot(L.x - s.x, L.y - 50 - s.y) < 65) {
        s.pega = true; Som.sfx('estrela'); brilhos(s.x, s.y, 30, '#ffe27a', 180);
        if (J.estrelinhas.every(e => e.pega)) setTimeout(() => { if (J) revelar('E'); }, 600);
      }
    }
    // pontos de descanso (checkpoints)
    for (const cp of J.cps) {
      if (cp.i > J.cp.i && L.estado === 'normal' && L.x > cp.x - 30 && Math.abs(L.y - cp.y) < 250) {
        J.cps.forEach(o => { if (o.i <= cp.i) o.ativo = true; });
        J.cp = cp; Som.sfx('checkpoint'); brilhos(cp.x, cp.y - 52, 16, '#e0fff0', 90);
      }
    }

    // objetivo da fase
    const o = J.obj;
    J.travaAviso = Math.max(0, J.travaAviso - dt);
    if (!congelada && L.estado === 'normal' && Math.abs(L.x - o.x) < 70 && Math.abs(L.y - o.y) < 160) {
      if (objetivoPronto()) {
        J.concluindo = 2.2;
        Som.sfx('presente'); brilhos(o.x, o.y - 90, 60, '#fff3b0', 260); coracoes(o.x, o.y - 60, 10);
        if (prog.completas.indexOf(F.id) < 0) prog.completas.push(F.id);
        prog.liberada = Math.max(prog.liberada, Math.min(4, F.id + 1));
        salvar();
      } else if (J.travaAviso <= 0) {
        J.travaAviso = 3; Som.sfx('trava');
        const pend = pendentes(); let m = null, md = 1e9;
        pend.forEach(p => { const d = Math.abs(p.x - L.x); if (d < md) { md = d; m = p; } });
        if (m) { fa.dica = m; fa.dicaT = 0; }
      }
    }
    if (J.concluindo > 0) {
      J.concluindo -= dt;
      if (Math.random() < 0.3) coracoes(L.x, L.y - 100, 1);
      if (J.concluindo <= 0) {
        if (F.id === 4) trocar(iniciarFinal);
        else trocar(() => iniciarPresente(F));
      }
    }

    // câmera
    const alvoX = L.x - W * 0.42 + L.dir * 50;
    J.cam.x += (alvoX - J.cam.x) * (1 - Math.exp(-dt * 4));
    J.cam.x = Math.max(0, Math.min(F.largura - W, J.cam.x));
    if (F.altura > H) {
      const alvoY = L.y - H * 0.62;
      J.cam.y += (alvoY - J.cam.y) * (1 - Math.exp(-dt * 3.5));
      J.cam.y = Math.max(0, Math.min(F.altura - H, J.cam.y));
    }

    // vagalumes de ambiente
    if (Math.random() < dt * 6) {
      parts.push({ x: J.cam.x + Math.random() * W, y: J.cam.y + H * (0.2 + Math.random() * 0.7), vx: (Math.random() - 0.5) * 20, vy: -10 - Math.random() * 15, vida: 3 + Math.random() * 2, max: 5, cor: Arte.PALETAS[F.tema].particula, tam: 1.5 + Math.random() * 2, tipo: 'm' });
    }
    atualizarParts(dt);

    if (apertou.pausa && J.concluindo <= 0) { pausa = { sel: 0 }; Som.sfx('menu'); }
  }

  function atualizarNpcs(dt) {
    const L = J.lua;
    for (const n of J.npcs) {
      n.t += dt;
      if (n.quem === 'mosgo' && n.rio) {
        const r = n.rio;
        if (n.estado === 'acordando' && n.t > 1.3) { n.estado = 'indo'; }
        if (n.estado === 'indo') {
          n.x = Math.min(r.a, n.x + 110 * dt); n.dir = 1; n.passo = (n.passo || 0) + 110 * dt / 9;
          if (n.x >= r.a) { n.estado = 'barco'; n.plat.alfa = 1; }
        }
        if (n.estado === 'barco') {
          const montada = L.plat === n.plat && L.chao;
          if (montada && !n.destino) n.destino = Math.abs(n.x - r.a) < Math.abs(n.x - r.b) ? r.b : r.a;
          if (!montada && L.chao) n.destino = null;
          let alvo = n.destino || ((L.x < (r.a + r.b) / 2) ? r.a : r.b);
          if (!montada && n.destino) alvo = n.destino;
          const vel = montada ? 130 : 220;
          const ant = n.x;
          if (Math.abs(alvo - n.x) > 1) n.x += Math.sign(alvo - n.x) * Math.min(Math.abs(alvo - n.x), vel * dt);
          if (n.x !== ant) { n.dir = Math.sign(n.x - ant); n.passo = (n.passo || 0) + Math.abs(n.x - ant) / 9; }
          const yAnt = n.plat.y;
          n.plat.y = r.topo + Math.sin(n.t * 2) * 3;
          n.plat.dx = n.x - 80 - n.plat.x; n.plat.x = n.x - 80;
          n.plat.dy = n.plat.y - yAnt;
          if (Math.random() < dt * 4 && n.x !== ant) brilhos(n.x - n.dir * 90, r.topo + 90, 2, '#cfe8ff', 50);
        }
      } else if (n.quem === 'triluz' && !n.enfeite) {
        if (n.estado === 'acordando' && n.t > 0.8) n.estado = 'senta';
        if (n.estado === 'senta' || n.estado === 'corre') {
          const prox = J.lanternas.find(l => !l.ligada);
          const alvo = prox ? { x: prox.x - 70, y: prox.y } : { x: J.obj.x - 130, y: J.obj.y };
          const dist = Math.hypot(alvo.x - n.x, alvo.y - n.y);
          if (dist > 4 && (Math.abs(L.x - n.x) < 380 || n.estado === 'corre')) {
            n.estado = 'corre';
            const v = Math.min(dist, 360 * dt);
            n.x += (alvo.x - n.x) / dist * v; n.y += (alvo.y - n.y) / dist * v;
            n.dir = alvo.x >= n.x ? 1 : -1;
            if (Math.random() < 0.5) parts.push({ x: n.x - n.dir * 40, y: n.y - 30, vx: 0, vy: -15, vida: 0.8, max: 0.8, cor: '#fff1a8', tam: 2.5, tipo: 'b' });
          } else if (dist <= 4) n.estado = 'senta';
        }
      }
    }
  }

  // ------------------------------------------------------------------
  // Desenhar a fase
  // ------------------------------------------------------------------
  function desenharFase() {
    const F = J.F, L = J.lua, t = J.t, tema = F.tema;
    const cx = Math.round(J.cam.x), cy = Math.round(J.cam.y);
    Arte.ceu(c, tema, cx, cy, t, F.altura);

    c.save();
    c.translate(-cx, -cy);

    // fundo do mundo da fase 4: brilho distante da casa
    for (const b of J.chao) if (b.x < cx + W + 50 && b.x + b.w > cx - 50) Arte.chao(c, b, tema, F.altura);
    for (const pl of J.plantas.fundo) if (pl.x > cx - 80 && pl.x < cx + W + 80) Natureza.desenharPlanta(c, pl, tema, t, L.x);

    for (const cp of J.cps) Arte.checkpoint(c, cp, t);
    Arte.objetivo(c, J.obj, t, objetivoPronto());
    for (const la of J.lanternas) Arte.lanterna(c, la, t);
    for (const p of J.plats) {
      if (p.tipo === 'flor' || p.tipo === 'mosgo') continue;
      if (p.x > cx + W + 50 || p.x + p.w < cx - 50) continue;
      if (p.grupo && p.alfa <= 0) {
        // contorno fantasma: mostra que algo vai aparecer ali
        c.save(); c.globalAlpha = 0.12 + Math.sin(t * 2 + p.x) * 0.05; c.setLineDash([6, 8]);
        c.strokeStyle = '#ffffff'; c.lineWidth = 2; Arte.arredondado(c, p.x, p.y, p.w, 16, 8); c.stroke(); c.restore();
        continue;
      }
      Arte.plataforma(c, p, tema, t);
    }
    for (const f of J.flores) Arte.flor(c, f, t);
    for (const s of J.estrelinhas) if (!s.pega) Arte.estrelinha(c, s.x, s.y, t);
    for (const s of J.sementes) {
      if (!s.pega) desenharSemente(s, t, 0, 1);
      else if (s.anim < 1) desenharSemente(s, t, -s.anim * 70, 1 - s.anim);
    }

    // NPCs
    for (const n of J.npcs) desenharNpc(n, t);

    // Lua
    desenharLua(L, t);

    // Faísca
    desenharFaisca(t);

    // capim na frente (dá profundidade)
    for (const pl of J.plantas.frente) if (pl.x > cx - 60 && pl.x < cx + W + 60) Natureza.desenharPlanta(c, pl, tema, t, L.x);

    // água por cima (só nos buracos entre os pedaços de chão)
    if (F.agua) {
      c.save();
      c.beginPath();
      let x0 = cx - 20;
      const blocos = J.chao.filter(b => b.y < F.agua).sort((a, b) => a.x - b.x);
      for (const b of blocos) { if (b.x > x0) c.rect(x0, F.agua - 20, b.x - x0, 200); x0 = Math.max(x0, b.x + b.w); }
      if (x0 < cx + W + 20) c.rect(x0, F.agua - 20, cx + W + 20 - x0, 200);
      c.clip();
      c.translate(cx, 0);
      Arte.agua(c, cx, F.agua, t, tema);
      c.restore();
    }

    desenharParts();

    // balões de ação (o que dá para fazer aqui)
    if (L.estado === 'normal') {
      let alvo = null;
      if (J.faisca.dorme && perto(J.faisca.x, J.faisca.y, 130, 140)) alvo = { x: J.faisca.x, y: J.faisca.y - 70, i: '✨' };
      J.npcs.forEach(n => { if (n.dorme && perto(n.x, n.y - 60, 170, 160)) alvo = { x: n.x, y: n.y - 200, i: '✨' }; });
      J.flores.forEach(f => { if (!f.aberta && perto(f.x, f.y - 60, 110, 140)) alvo = { x: f.x, y: f.y - 140, i: '💧' }; });
      J.lanternas.forEach(la => { if (!la.ligada && perto(la.x + 18, la.y - 60, 120, 140)) alvo = { x: la.x + 18, y: la.y - 150, i: '🔥' }; });
      if (alvo) Arte.balao(c, alvo.x, alvo.y, alvo.i, t);
      if (J.travaAviso > 1.5) {
        const o = J.obj, ic = { flores: '🌸', lanternas: '🏮', estrelinhas: '⭐', mosgo: '🐢' }[o.precisa] || '✨';
        Arte.balao(c, o.x, o.y - 230, ic, t);
      }
    }
    c.restore();

    // escuridão da floresta (com buracos de luz)
    if (F.escuro) desenharEscuro(cx, cy, t);

    desenharHud(t);
    if (mostraToque) desenharBotoesToque();

    // cartão de título da fase
    if (J.intro > 0) {
      const a = Math.min(1, J.intro / 0.8) * Math.min(1, (3.2 - J.intro) / 0.4);
      c.save(); c.globalAlpha = a;
      c.fillStyle = 'rgba(30,20,50,0.35)'; c.fillRect(0, 250, W, 170);
      c.textAlign = 'center'; c.fillStyle = '#fff8e8';
      c.font = 'italic 30px Georgia, serif';
      c.fillText('Fase ' + F.id, W / 2, 310);
      c.font = 'bold 58px Georgia, serif';
      c.shadowColor = 'rgba(0,0,0,0.4)'; c.shadowBlur = 12;
      c.fillText(F.nome, W / 2, 380);
      c.restore();
    }
    if (J.lua.estado === 'dorme' && J.intro <= 0.5) {
      c.save(); c.globalAlpha = 0.6 + Math.sin(tempo * 3) * 0.3;
      c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = 'bold 30px Georgia, serif';
      c.shadowColor = 'rgba(0,0,0,0.5)'; c.shadowBlur = 8;
      c.fillText(mostraToque ? 'Toque para acordar a Lua ☀️' : 'Aperte uma tecla para acordar a Lua ☀️', W / 2, 200);
      c.restore();
    }
  }

  const SEM_ALT = { semente_folha: [74, 0.36], semente_pedra: [56, 0.25], semente_tronco: [72, 0.45] };
  function desenharSemente(s, t, dy, alfa) {
    const [alt, cx] = SEM_ALT[s.var], im = IMG[s.var];
    const w = im && im.height ? im.width * alt / im.height : 0;
    const flutua = s.base === null;
    let by = (flutua ? s.y + 34 + Math.sin(t * 2 + s.x) * 6 : s.base + 3) + dy;
    // pulinhos de alegria (suaves): sobe, estica, cai e amassa um pouquinho
    let sx = 1, sy = 1;
    if (!flutua) {
      const f = (t * 0.8 + s.i * 0.37) % 1;
      if (f < 0.4) { const k = Math.sin(f / 0.4 * Math.PI); by -= k * 12; sy = 1 + k * 0.05; sx = 1 - k * 0.04; }
      else if (f < 0.55) { const k = Math.sin((f - 0.4) / 0.15 * Math.PI); sy = 1 - k * 0.08; sx = 1 + k * 0.07; }
    }
    Arte.halo(c, s.x, by - alt * 0.55, 70, 'rgba(255,240,180,0.9)', 0.35 * alfa);
    desenharImg(s.var, s.x + (0.5 - cx) * w, by, alt, { alfa, sx, sy, rot: flutua ? Math.sin(t * 1.6 + s.x) * 0.06 : 0 });
  }

  function desenharLua(L, t) {
    // pequena sombra
    if (L.chao && L.estado !== 'volta') {
      c.fillStyle = 'rgba(0,0,0,0.15)'; c.beginPath(); c.ellipse(L.x, L.y + 2, 28, 6, 0, 0, TAU); c.fill();
    }
    if (L.estado === 'volta') return;
    if (completou(1) || J.F.id > 1) Arte.halo(c, L.x, L.y - 60, 110, 'rgba(255,240,190,0.8)', 0.35);
    if (L.estado === 'dorme') {
      desenharImg('lua_dorme', L.x, L.y + 6, 78);
      c.fillStyle = 'rgba(255,255,255,' + (0.6 + Math.sin(t * 2) * 0.3) + ')';
      c.font = 'bold 22px Georgia'; c.fillText('z', L.x + 40, L.y - 80 - (t * 12 % 16)); c.font = 'bold 16px Georgia'; c.fillText('z', L.x + 56, L.y - 100 - (t * 9 % 12));
      return;
    }
    // a Lua desenhada andando olha para a direita: vira quando ela vai para a esquerda
    // quadros: 0 = parada, 1..6 = passos, 3 = joelho para cima, 5 = pernas abertas, 7 = parada
    const virar = L.dir < 0, ALT = 132;
    let q = 0, rot = 0, sx = 1, sy = 1, dy = 0, folha = 'lua_anda';
    if (L.estado === 'acordando') {
      folha = 'lua_parada';
      const k = Math.min(1, 1 - L.acordaT / 1.1);      // espreguiça: estica e volta
      sy = 1 + Math.sin(k * Math.PI) * 0.06; sx = 1 - Math.sin(k * Math.PI) * 0.03;
    } else if (L.aponta > 0 && L.chao) {
      q = -1;   // usando a magia: a arte dela apontando (olha para a esquerda)
    } else if (L.chao) {
      if (Math.abs(L.vx) > 20) {
        q = 1 + Math.floor(L.passo / TAU * 6) % 6;
      } else {
        // parada: respira devagar e pisca de vez em quando (quadros de lua_parada)
        folha = 'lua_parada';
        const ciclo = (t + 1.3) % 4.2;
        q = (ciclo > 3.9 && ciclo < 4.08) ? 3 : 0;
        sy = 1 + Math.sin(t * 2.2) * 0.008;
      }
      if (L.pouso > 0) { sy *= 1 - L.pouso * 0.6; sx = 1 + L.pouso * 0.45; }
    } else {
      rot = Math.max(-0.08, Math.min(0.08, L.vx / 3200));
      if (L.flutuando) { q = 3; dy = Math.sin(t * 4) * 2; rot += Math.sin(t * 3) * 0.03; }
      else if (L.vy < 0) { q = 3; if (L.vy < -200) { sy = 1.04; sx = 0.97; } }
      else q = 5;
    }
    if (q < 0) desenharImg('lua_aponta', L.x, L.y + 6, 112, { virar: L.dir > 0 });
    else desenharQuadro(folha, q, L.x, L.y + 3 + dy, ALT, { virar, rot, sx, sy });
    // presentes que a Lua já ganhou aparecem nela
    const temCoroa = completou(2) || J.F.id > 2;
    if (temCoroa && !(L.aponta > 0 && L.chao)) Arte.presente(c, 'coroa', L.x + L.dir * 4, L.y - 112, t, 0.28);
    if ((completou(3) || J.F.id > 3)) Arte.halo(c, L.x - L.dir * 18, L.y - 108, 26, 'rgba(255,230,120,1)', 0.7);
  }

  function desenharFaisca(t) {
    const fa = J.faisca;
    if (fa.dorme) {
      boneco('faisca', 'dorme', fa.x, fa.y + 32, 70, { rot: Math.sin(t) * 0.05 }, fa);
      Arte.halo(c, fa.x, fa.y, 80, 'rgba(255,240,160,0.9)', 0.3 + Math.sin(t * 2) * 0.1);
      c.fillStyle = 'rgba(255,255,255,0.8)'; c.font = 'bold 20px Georgia';
      c.fillText('z', fa.x + 30, fa.y - 40 - (t * 12 % 16));
      return;
    }
    Arte.halo(c, fa.x, fa.y + 10, 110, 'rgba(255,240,150,0.95)', 0.5 + Math.sin(t * 4) * 0.08);
    const virar = (J.lua.x < fa.x);
    boneco('faisca', 'voa', fa.x, fa.y + 38, 76, { virar, rot: Math.sin(t * 1.3) * 0.05 }, fa);
  }

  function desenharNpc(n, t) {
    if (n.quem === 'mosgo') {
      if (n.enfeite) { desenharImg('mosgo_feliz', n.x, n.y + 8, 150, { sy: 1 + Math.sin(t * 2) * 0.02 }); if (Math.random() < 0.01) coracoes(n.x + 40, n.y - 140, 1); return; }
      if (n.estado === 'dorme') {
        desenharImg('mosgo_dorme', n.x, n.y + 10, 165, { sy: 1 + Math.sin(t * 1.5) * 0.02 });
        c.fillStyle = 'rgba(255,255,255,0.8)'; c.font = 'bold 26px Georgia';
        c.fillText('z', n.x + 80, n.y - 150 - (t * 12 % 18)); c.font = 'bold 18px Georgia'; c.fillText('z', n.x + 100, n.y - 175 - (t * 9 % 14));
      } else if (n.estado === 'acordando') {
        desenharImg('mosgo_feliz', n.x, n.y + 10, 165);
      } else if (n.estado === 'indo') {
        const r = n.rio;
        const k = Math.max(0, Math.min(1, (n.x - 1950) / (r.a - 1950)));
        const yb = n.y + 10 + k * (r.topo - 20 + 190 - (n.y + 10));
        boneco('mosgo', 'anda', n.x, yb, 175 + k * 15, {}, n, { passo: (n.passo || 0) / 8 * TAU });
      } else {
        const anda = n._ux !== undefined && Math.abs(n.x - n._ux) > 0.01;
        boneco('mosgo', anda ? 'anda' : 'parado', n.x, n.plat.y - 20 + 190, 190, { virar: n.dir < 0 }, n, { passo: (n.passo || 0) / 8 * TAU });
      }
      n._ux = n.x;
    } else if (n.quem === 'triluz') {
      Arte.halo(c, n.x, n.y - 40, 120, 'rgba(255,240,170,0.95)', 0.55);
      if (n.enfeite) { boneco('triluz_s', 'senta', n.x, n.y + 4, 115, {}, n, { feliz: true }); return; }
      if (n.estado === 'dorme') {
        desenharImg('triluz_dorme', n.x, n.y + 6, 80);
        c.fillStyle = 'rgba(255,255,255,0.8)'; c.font = 'bold 20px Georgia'; c.fillText('z', n.x + 40, n.y - 70 - (t * 12 % 16));
      } else if (n.estado === 'corre') {
        // a arte da Triluz olha para a esquerda: vira quando ela corre para a direita
        n._dist = (n._dist || 0) + (n._ux !== undefined ? Math.abs(n.x - n._ux) : 0);
        boneco('triluz', 'corre', n.x, n.y + 4, 72, { virar: n.dir > 0 }, n, { passo: n._dist / 9 });
      } else boneco('triluz_s', 'senta', n.x, n.y + 4, 105, { virar: J.lua.x > n.x, fase: n.x * 0.01 }, n);
      n._ux = n.x;
    }
  }

  let escuroCanvas = null;
  function desenharEscuro(cx, cy, t) {
    if (!escuroCanvas) { escuroCanvas = document.createElement('canvas'); escuroCanvas.width = W / 2; escuroCanvas.height = H / 2; }
    const e = escuroCanvas.getContext('2d');
    e.setTransform(0.5, 0, 0, 0.5, 0, 0);
    e.globalCompositeOperation = 'source-over';
    e.clearRect(0, 0, W, H);
    e.fillStyle = 'rgba(6,10,32,0.72)'; e.fillRect(0, 0, W, H);
    e.globalCompositeOperation = 'destination-out';
    const furo = (x, y, r, f) => {
      const g = e.createRadialGradient(x - cx, y - cy, r * 0.1, x - cx, y - cy, r);
      g.addColorStop(0, 'rgba(0,0,0,' + (f || 1) + ')'); g.addColorStop(1, 'rgba(0,0,0,0)');
      e.fillStyle = g; e.beginPath(); e.arc(x - cx, y - cy, r, 0, TAU); e.fill();
    };
    furo(J.lua.x, J.lua.y - 50, 260);
    furo(J.faisca.x, J.faisca.y, 230);
    J.npcs.forEach(n => furo(n.x, n.y - 40, n.dorme ? 150 : 230));
    J.lanternas.forEach(l => { if (l.acesa > 0) furo(l.x + 18, l.y - 62, 340 * l.acesa); else furo(l.x + 18, l.y - 62, 70, 0.5); });
    J.plats.forEach(p => { if (p.tipo === 'cogumelo' && p.alfa > 0) furo(p.x + p.w / 2, p.y, 130 * p.alfa, 0.8); });
    J.sementes.forEach(s => { if (!s.pega) furo(s.x, s.y, 80, 0.7); });
    J.cps.forEach(p => { if (p.ativo) furo(p.x, p.y - 50, 100, 0.7); });
    furo(J.obj.x, J.obj.y - 80, objetivoPronto() ? 320 : 120, 0.8);
    c.drawImage(escuroCanvas, 0, 0, W, H);
  }

  function desenharHud(t) {
    const F = J.F;
    // sementinhas desta fase
    J.sementes.forEach((s, i) => Arte.semente(c, 40 + i * 46, 46, t, 0.75, s.pega ? 1 : 0.28));
    // objetivo
    let lista = [], tipo = null;
    if (F.objetivo.precisa === 'flores') { lista = J.flores.map(f => f.aberta); tipo = 'flor'; }
    if (F.objetivo.precisa === 'lanternas') { lista = J.lanternas.map(l => l.ligada); tipo = 'lant'; }
    if (F.objetivo.precisa === 'estrelinhas') { lista = J.estrelinhas.map(s => s.pega); tipo = 'est'; }
    const x0 = W / 2 - (lista.length - 1) * 24;
    lista.forEach((ok, i) => {
      const x = x0 + i * 48, y = 42;
      c.save(); c.globalAlpha = ok ? 1 : 0.35;
      if (tipo === 'flor') {
        c.fillStyle = ok ? '#ffb3c7' : '#d8d0e8';
        for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; c.beginPath(); c.arc(x + Math.cos(a) * 9, y + Math.sin(a) * 9, 7, 0, TAU); c.fill(); }
        c.fillStyle = '#ffd36b'; c.beginPath(); c.arc(x, y, 6, 0, TAU); c.fill();
      } else if (tipo === 'lant') {
        if (ok) Arte.halo(c, x, y, 30, 'rgba(255,200,110,1)', 0.6);
        c.fillStyle = ok ? '#ffd38a' : '#8a93b2'; Arte.arredondado(c, x - 10, y - 14, 20, 28, 7); c.fill();
      } else {
        if (ok) Arte.halo(c, x, y, 30, 'rgba(255,230,140,1)', 0.6);
        Arte.estrela(c, x, y, 16, ok ? '#ffe27a' : '#c9c9e0', 0);
      }
      c.restore();
    });
    // botões de som e pausa
    botaoRedondo(1230, 44, 24, Som.mudo() ? '🔇' : '🔊');
    botaoRedondo(1172, 44, 24, '⏸');
  }

  function botaoRedondo(x, y, r, icone, alfa) {
    c.save(); c.globalAlpha = alfa || 0.85;
    c.fillStyle = 'rgba(255,255,255,0.75)'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
    c.font = Math.round(r * 1.05) + 'px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#4a3a6a';
    c.fillText(icone, x, y + 1);
    c.restore();
  }

  function desenharBotoesToque() {
    for (const n in BOTOES) {
      const b = BOTOES[n];
      const ativo = botaoTocado(b);
      c.save(); c.globalAlpha = ativo ? 0.75 : 0.42;
      c.fillStyle = '#ffffff'; c.beginPath(); c.arc(b.x, b.y, b.r, 0, TAU); c.fill();
      c.strokeStyle = '#ffffff'; c.lineWidth = 4; c.stroke();
      c.globalAlpha = 0.9;
      c.font = Math.round(b.r * 0.8) + 'px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#6a4a8a';
      c.fillText(b.icone, b.x, b.y + 2);
      c.restore();
    }
  }

  function toqueEm(x, y, r) { return toquesNovos.some(p => Math.hypot(p.x - x, p.y - y) < r); }

  // ------------------------------------------------------------------
  // Menu de pausa
  // ------------------------------------------------------------------
  const OPCOES_PAUSA = ['▶  Continuar', '🗺  Mapa', '🏠  Início'];
  function atualizarPausa() {
    if (apertou.pausa) { pausa = null; return; }
    if (apertou.esq || (teclas.ArrowUp && !ant._up)) pausa.sel = (pausa.sel + 2) % 3;
    if (apertou.dir || (teclas.ArrowDown && !ant._down)) pausa.sel = (pausa.sel + 1) % 3;
    ant._up = teclas.ArrowUp; ant._down = teclas.ArrowDown;
    let escolha = -1;
    if (apertou.magia || (teclas.Space && apertou.pulo)) escolha = pausa.sel;
    OPCOES_PAUSA.forEach((_, i) => { if (toqueEm(W / 2, 290 + i * 100, 60) || toquesNovos.some(p => Math.abs(p.x - W / 2) < 200 && Math.abs(p.y - (290 + i * 100)) < 40)) escolha = i; });
    if (escolha === 0) { pausa = null; Som.sfx('menu'); }
    if (escolha === 1) { Som.sfx('confirma'); trocar(() => irMapa()); }
    if (escolha === 2) { Som.sfx('confirma'); trocar(() => { cena = 'titulo'; Som.musica('titulo'); }); }
  }
  function desenharPausa() {
    c.fillStyle = 'rgba(30,20,60,0.6)'; c.fillRect(0, 0, W, H);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = '#fff8e8'; c.font = 'bold 50px Georgia, serif'; c.fillText('Pausa', W / 2, 170);
    OPCOES_PAUSA.forEach((o, i) => {
      const y = 290 + i * 100, sel = pausa.sel === i;
      c.fillStyle = sel ? 'rgba(255,240,200,0.95)' : 'rgba(255,255,255,0.6)';
      Arte.arredondado(c, W / 2 - 200, y - 38, 400, 76, 38); c.fill();
      c.fillStyle = '#4a3a6a'; c.font = (sel ? 'bold ' : '') + '34px Georgia, serif';
      c.fillText(o, W / 2, y + 2);
    });
    c.textBaseline = 'alphabetic';
  }

  // ------------------------------------------------------------------
  // Título
  // ------------------------------------------------------------------
  function atualizarTitulo() {
    if (toqueEm(1230, 44, 30)) { Som.alternarMudo(); toquesNovos = []; }
    if (toqueEm(1172, 44, 30)) { telaCheia(); toquesNovos = []; }
    if (confirmou() || (qualquerTecla && !teclas.Escape)) { Som.sfx('confirma'); trocar(irMapa); }
  }
  function desenharTitulo() {
    const im = IMG.capa;
    const z = 1.04 + Math.sin(tempo * 0.1) * 0.03;
    const w = W * z, h = w * (im.height / im.width || 0.666);
    c.drawImage(im, (W - w) / 2, -(h - H) * 0.12 - (w - W) * 0.05, w, h);
    // vagalumes
    for (let i = 0; i < 30; i++) {
      const x = (Arte.hash(i) * W + Math.sin(tempo * 0.3 + i) * 40), y = (Arte.hash(i + 9) * H + Math.cos(tempo * 0.4 + i) * 30);
      Arte.halo(c, x, y, 16, 'rgba(255,240,160,1)', 0.4 + 0.4 * Math.sin(tempo * 2 + i));
    }
    const g = c.createLinearGradient(0, H - 170, 0, H);
    g.addColorStop(0, 'rgba(20,10,40,0)'); g.addColorStop(1, 'rgba(20,10,40,0.75)');
    c.fillStyle = g; c.fillRect(0, H - 170, W, 170);
    c.save();
    c.textAlign = 'center'; c.fillStyle = '#fff8e8';
    c.globalAlpha = 0.65 + Math.sin(tempo * 3) * 0.35;
    c.font = 'bold 36px Georgia, serif'; c.shadowColor = 'rgba(0,0,0,0.6)'; c.shadowBlur = 10;
    c.fillText(mostraToque ? '✨ Toque para começar ✨' : '✨ Aperte ESPAÇO para começar ✨', W / 2, H - 70);
    c.globalAlpha = 0.85; c.font = 'italic 20px Georgia, serif';
    c.fillText('Um presente feito com amor 💛', W / 2, H - 28);
    c.restore();
    botaoRedondo(1230, 44, 24, Som.mudo() ? '🔇' : '🔊');
    botaoRedondo(1172, 44, 24, '⛶');
  }

  function telaCheia() {
    const d = document;
    if (!d.fullscreenElement && d.documentElement.requestFullscreen) d.documentElement.requestFullscreen().catch(() => {});
    else if (d.exitFullscreen) d.exitFullscreen().catch(() => {});
  }

  // ------------------------------------------------------------------
  // Mapa
  // ------------------------------------------------------------------
  const NOS = [{ x: 96, y: 285 }, { x: 470, y: 540 }, { x: 800, y: 530 }, { x: 1180, y: 120 }];
  function irMapa() {
    cena = 'mapa'; J = null; pausa = null;
    mapaSel = Math.min(prog.liberada, 4);
    Som.musica('mapa');
  }
  function atualizarMapa() {
    if (apertou.esq) { mapaSel = Math.max(1, mapaSel - 1); Som.sfx('menu'); }
    if (apertou.dir) { if (mapaSel < prog.liberada) { mapaSel++; Som.sfx('menu'); } else Som.sfx('trava'); }
    if (toqueEm(1230, 44, 30)) { Som.alternarMudo(); return; }
    if (toqueEm(1172, 44, 30)) { telaCheia(); return; }
    if (completou(4) && toquesNovos.some(p => p.x > 40 && p.x < 300 && p.y > 640 && p.y < 700)) { Som.sfx('confirma'); trocar(iniciarFinal); return; }
    let entrar = apertou.pulo || apertou.magia;
    NOS.forEach((n, i) => {
      if (toqueEm(n.x, n.y + 11, 70)) {
        if (i + 1 <= prog.liberada) { if (mapaSel === i + 1) entrar = true; mapaSel = i + 1; Som.sfx('menu'); entrar = true; }
        else Som.sfx('trava');
      }
    });
    if (apertou.pausa) { trocar(() => { cena = 'titulo'; Som.musica('titulo'); }); return; }
    if (entrar && mapaSel <= prog.liberada) { Som.sfx('confirma'); const id = mapaSel; trocar(() => iniciarFase(id)); }
  }
  function desenharMapa() {
    c.fillStyle = '#2a2140'; c.fillRect(0, 0, W, H);
    c.drawImage(IMG.mapa, 0, 11, W, 698);
    c.fillStyle = 'rgba(40,20,60,0.15)'; c.fillRect(0, 0, W, H);
    // caminho
    c.save(); c.setLineDash([4, 14]); c.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const a = NOS[i], b = NOS[i + 1];
      c.strokeStyle = i + 2 <= prog.liberada ? 'rgba(255,245,200,0.95)' : 'rgba(255,255,255,0.35)';
      c.lineWidth = 7;
      c.beginPath(); c.moveTo(a.x, a.y + 11); c.quadraticCurveTo((a.x + b.x) / 2, Math.min(a.y, b.y) - 60, b.x, b.y + 11); c.stroke();
    }
    c.restore();
    window.FASES.forEach((F, i) => {
      const n = NOS[i], y = n.y + 11, livre = F.id <= prog.liberada, sel = mapaSel === F.id;
      if (livre) Arte.halo(c, n.x, y, sel ? 110 : 70, 'rgba(255,240,170,1)', 0.7 + Math.sin(tempo * 3) * 0.15);
      c.fillStyle = livre ? (completou(F.id) ? '#ffe27a' : '#fff6e0') : 'rgba(120,110,150,0.85)';
      c.beginPath(); c.arc(n.x, y, sel ? 34 : 28, 0, TAU); c.fill();
      c.strokeStyle = '#6a4a8a'; c.lineWidth = 4; c.stroke();
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillStyle = '#4a3a6a'; c.font = 'bold 28px Georgia, serif';
      c.fillText(livre ? String(F.id) : '🔒', n.x, y + 2);
      // nome da fase
      const ny = y + (i === 3 ? 62 : 62);
      c.font = (sel ? 'bold ' : '') + '20px Georgia, serif';
      const tw = c.measureText(F.nome).width + 30;
      c.fillStyle = sel ? 'rgba(255,248,225,0.95)' : 'rgba(255,255,255,0.7)';
      const nx = Math.max(tw / 2 + 8, Math.min(W - tw / 2 - 8, n.x));
      Arte.arredondado(c, nx - tw / 2, ny - 18, tw, 36, 18); c.fill();
      c.fillStyle = livre ? '#4a3a6a' : '#8a80a0';
      c.fillText(F.nome, nx, ny + 1);
      // sementinhas da fase
      const qtd = (prog.sementes[F.id] || []).length;
      if (livre) for (let k = 0; k < 3; k++) Arte.semente(c, nx - 30 + k * 30, ny + 42, tempo + k, 0.5, k < qtd ? 1 : 0.3);
      c.textBaseline = 'alphabetic';
    });
    // Lua no mapa
    const n = NOS[mapaSel - 1];
    desenharQuadro('lua_anda', 1 + Math.floor(tempo * 7) % 6, n.x + 44, n.y + 4, 84);
    boneco('faisca', 'voa', n.x - 44, n.y - 30 + Math.sin(tempo * 2) * 8, 42);
    // topo
    c.fillStyle = 'rgba(255,255,255,0.8)'; Arte.arredondado(c, 20, 20, 170, 50, 25); c.fill();
    Arte.semente(c, 52, 50, tempo, 0.7);
    c.fillStyle = '#4a3a6a'; c.font = 'bold 26px Georgia, serif'; c.textAlign = 'left';
    c.fillText(totalSementes() + ' / 12', 80, 55);
    botaoRedondo(1230, 44, 24, Som.mudo() ? '🔇' : '🔊');
    botaoRedondo(1172, 44, 24, '⛶');
    if (completou(4)) {
      c.fillStyle = 'rgba(255,245,210,0.9)'; Arte.arredondado(c, 40, 645, 260, 52, 26); c.fill();
      c.fillStyle = '#4a3a6a'; c.font = 'bold 24px Georgia, serif'; c.textAlign = 'center';
      c.fillText('🌙 Ver o final', 170, 680);
    }
    c.textAlign = 'left';
  }

  // ------------------------------------------------------------------
  // Presente (fim de cada fase)
  // ------------------------------------------------------------------
  function iniciarPresente(F) {
    pres = { F, t: 0 };
    cena = 'presente';
    parts = [];
    Som.musica('titulo');
  }
  function atualizarPresente(dt) {
    pres.t += dt;
    if (Math.random() < dt * 8) brilhos(W / 2 + (Math.random() - 0.5) * 300, 360 + (Math.random() - 0.5) * 200, 1, '#fff3b0', 80);
    if (Math.random() < dt * 2) coracoes(W / 2 + (Math.random() - 0.5) * 500, 650, 1);
    atualizarParts(dt);
    if (pres.t > 1.5 && confirmou()) {
      Som.sfx('confirma');
      trocar(() => { irMapa(); mapaSel = Math.min(prog.liberada, 4); mapaDestaque = 2; });
    }
  }
  function desenharPresente() {
    const F = pres.F, t = pres.t;
    Arte.ceu(c, F.tema, 0, 0, tempo, 720);
    c.fillStyle = 'rgba(30,20,60,0.45)'; c.fillRect(0, 0, W, H);
    // raios
    c.save(); c.translate(W / 2, 360); c.rotate(tempo * 0.15);
    for (let i = 0; i < 14; i++) {
      c.rotate(TAU / 14);
      c.fillStyle = 'rgba(255,240,190,0.08)';
      c.beginPath(); c.moveTo(0, 0); c.lineTo(-60, -700); c.lineTo(60, -700); c.closePath(); c.fill();
    }
    c.restore();
    const ent = Math.min(1, t / 0.8);
    const qx = 260 - (1 - ent) * 300, qy = 620 + Math.sin(tempo * 2) * 6;
    if (F.presente.de === 'faisca') boneco('faisca', 'voa', qx, qy, 230);
    else if (F.presente.de === 'triluz') boneco('triluz_s', 'senta', qx, qy, 230, { virar: true }, null, { feliz: true });
    else desenharImg('mosgo_feliz', qx, qy, 250, { sy: 1 + Math.sin(tempo * 2) * 0.015 });
    desenharImg('lua_aponta', 1020 + (1 - ent) * 300, 630, 260);
    Arte.presente(c, F.presente.tipo, W / 2, 330 + Math.sin(tempo * 2) * 12, tempo, ent);
    desenharParts();
    c.save(); c.textAlign = 'center'; c.fillStyle = '#fff8e8';
    c.shadowColor = 'rgba(0,0,0,0.5)'; c.shadowBlur = 12;
    c.font = 'bold 44px Georgia, serif'; c.globalAlpha = ent;
    c.fillText(F.presente.texto, W / 2, 110);
    c.font = 'italic 26px Georgia, serif';
    const q = (prog.sementes[F.id] || []).length;
    c.fillText('Sementinhas encontradas: ' + q + ' de 3' + (q === 3 ? ' 🌱 Todas!' : ''), W / 2, 160);
    if (t > 1.5) { c.globalAlpha = 0.6 + Math.sin(tempo * 3) * 0.35; c.font = 'bold 30px Georgia, serif'; c.fillText('✨ Continuar ✨', W / 2, 690); }
    c.restore();
  }

  // ------------------------------------------------------------------
  // Final
  // ------------------------------------------------------------------
  function iniciarFinal() {
    fin = { t: 0 };
    cena = 'final'; J = null; parts = [];
    Som.musica('final');
  }
  const FALAS = [
    [1.0, 'A Lua voltou para casa...', 'italic 34px Georgia, serif'],
    [4.0, 'com uma luzinha, uma coroa de flores e uma estrela dourada.', 'italic 28px Georgia, serif'],
    [7.5, 'E o maior presente de todos: amigos para sempre. 💛', 'italic 30px Georgia, serif'],
    [11.0, 'Boa noite, Lua 🌙', 'bold 60px Georgia, serif'],
  ];
  function atualizarFinal(dt) {
    fin.t += dt;
    if (Math.random() < dt * 3) parts.push({ x: Math.random() * W, y: -10, vx: -60, vy: 120, vida: 3, max: 3, cor: '#fff8dc', tam: 2, tipo: 'b' });
    if (Math.random() < dt * 1.5) coracoes(Math.random() * W, H + 10, 1);
    atualizarParts(dt);
    if (fin.t > 13 && confirmou()) { Som.sfx('confirma'); trocar(irMapa); }
  }
  function desenharFinal() {
    const t = fin.t;
    Arte.ceu(c, 'ceu', t * 20, 0, tempo, 720);
    c.fillStyle = 'rgba(10,10,40,0.2)'; c.fillRect(0, 0, W, H);
    // morrinho
    c.fillStyle = '#3a4a7a'; c.beginPath(); c.ellipse(W / 2, H + 120, 900, 260, 0, 0, TAU); c.fill();
    c.fillStyle = '#4c5f8f'; c.beginPath(); c.ellipse(W / 2, H + 150, 800, 230, 0, 0, TAU); c.fill();
    const ap = k => Math.max(0, Math.min(1, (t - k) / 1.2));
    desenharImg('mosgo_feliz', 250, 660, 220 * 1, { alfa: ap(2) });
    desenharImg('semente_vaso', 440, 665, 110, { alfa: ap(3) });
    boneco('triluz_s', 'senta', 1030, 665, 190, { alfa: ap(2.5), virar: true }, null, { feliz: true });
    Arte.halo(c, 330, 300 + Math.sin(tempo * 2) * 10, 120, 'rgba(255,240,150,0.9)', 0.5 * ap(1.5));
    boneco('faisca', 'voa', 330, 360 + Math.sin(tempo * 2) * 10, 130, { alfa: ap(1.5) });
    Arte.halo(c, W / 2 + 10, 450, 260, 'rgba(255,235,170,0.95)', 0.5);
    desenharImg('lua_abraco', W / 2 + 40, 680, 340, { sy: 1 + Math.sin(tempo * 1.6) * 0.01 });
    desenharParts();
    c.save(); c.textAlign = 'center'; c.fillStyle = '#fff8e8';
    c.shadowColor = 'rgba(0,0,0,0.6)'; c.shadowBlur = 12;
    let ultima = null;
    FALAS.forEach(f => { if (t > f[0]) ultima = f; });
    if (ultima) {
      c.globalAlpha = Math.min(1, (t - ultima[0]) / 1);
      c.font = ultima[2]; c.fillText(ultima[1], W / 2, ultima === FALAS[3] ? 120 : 110);
    }
    if (t > 12) {
      c.globalAlpha = Math.min(1, (t - 12) / 1.5);
      c.font = 'italic 24px Georgia, serif';
      c.fillText('Feito com todo amor do papai, para a minha filha. 💛', W / 2, 175);
      c.font = '22px Georgia, serif';
      c.fillText('Sementinhas encontradas: ' + totalSementes() + ' de 12' + (totalSementes() === 12 ? ' — todas! 🌱🌱🌱' : ''), W / 2, 210);
    }
    if (t > 13) { c.globalAlpha = 0.55 + Math.sin(tempo * 3) * 0.35; c.font = 'bold 28px Georgia, serif'; c.fillText('✨ Fim ✨', W / 2, 700); }
    c.restore();
  }

  // ------------------------------------------------------------------
  // Laço principal
  // ------------------------------------------------------------------
  let ultimo = performance.now();
  function quadro(agora) {
    let dt = (agora - ultimo) / 1000;
    ultimo = agora;
    if (dt > 1 / 30) dt = 1 / 30;
    tempo += dt;
    lerControles();

    c.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);

    if (cena === 'carregando') {
      c.fillStyle = '#2a2140'; c.fillRect(0, 0, W, H);
      c.fillStyle = '#fff8e8'; c.font = 'italic 32px Georgia, serif'; c.textAlign = 'center';
      c.fillText('Carregando o jardim... 🌸', W / 2, H / 2 - 20);
      c.fillStyle = 'rgba(255,255,255,0.25)'; c.fillRect(W / 2 - 200, H / 2 + 10, 400, 14);
      c.fillStyle = '#ffd1e0'; c.fillRect(W / 2 - 200, H / 2 + 10, 400 * Math.min(1, imagensProntas() / TOTAL_IMG), 14);
      c.textAlign = 'left';
      if (imagensProntas() >= TOTAL_IMG) { cena = 'titulo'; Som.musica('titulo'); }
    } else if (cena === 'titulo') {
      atualizarTitulo(); desenharTitulo();
    } else if (cena === 'mapa') {
      atualizarMapa(); if (cena === 'mapa') desenharMapa();
    } else if (cena === 'jogo') {
      if (toqueEm(1230, 44, 32)) { Som.alternarMudo(); toquesNovos = toquesNovos.filter(p => Math.hypot(p.x - 1230, p.y - 44) > 32); }
      if (toqueEm(1172, 44, 32) && !pausa) { pausa = { sel: 0 }; toquesNovos = []; Som.sfx('menu'); }
      if (pausa) atualizarPausa(); else if (!aoEscurecer) atualizarFase(dt);
      if (J) { desenharFase(); if (pausa) desenharPausa(); }
    } else if (cena === 'presente') {
      atualizarPresente(dt); desenharPresente();
    } else if (cena === 'final') {
      atualizarFinal(dt); desenharFinal();
    }

    // escurecer/clarear entre cenas
    if (fadeAlvo === 1) {
      fade = Math.min(1, fade + dt * 2.8);
      if (fade >= 1) { const fn = aoEscurecer; aoEscurecer = null; fadeAlvo = 0; if (fn) fn(); }
    } else fade = Math.max(0, fade - dt * 2.2);
    if (fade > 0) { c.fillStyle = 'rgba(20,12,36,' + fade + ')'; c.fillRect(0, 0, W, H); }

    toquesNovos = [];
    qualquerTecla = false;
    requestAnimationFrame(quadro);
  }
  requestAnimationFrame(quadro);

  // atalho para testes: ?fase=N abre direto uma fase
  const q = new URLSearchParams(location.search);
  if (q.get('fase')) {
    const id = Math.max(1, Math.min(4, parseInt(q.get('fase'), 10) || 1));
    const espera = setInterval(() => { if (imagensProntas() >= TOTAL_IMG) { clearInterval(espera); iniciarFase(id); } }, 50);
  }
  window.__jogo = {
    estado: () => ({ cena, J, prog }),
    // atalhos para testes
    presente: id => iniciarPresente(FASES[id - 1]), final: () => iniciarFinal(), mapa: () => irMapa(),
  };
})();
