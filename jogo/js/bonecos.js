// Lua e o Jardim dos Sonhos — bonecos articulados
// Cada personagem é desenhado em partes (corpo, braços, pernas, asas, cauda...)
// que giram nas juntas. As poses mudam suavemente (sem trocar de quadro), por isso
// nada treme. As partes são geradas por ferramentas/recortar_partes.py.
(function () {
  'use strict';
  const PARTES = window.PARTES || {};
  const IMG = {};
  let total = 0, prontas = 0;
  const RAD = Math.PI / 180;

  function carregar(base) {
    Object.keys(PARTES).forEach(nome => {
      Object.keys(PARTES[nome].partes).forEach(p => {
        const im = new Image();
        total++;
        im.onload = im.onerror = () => { prontas++; };
        im.src = base + 'partes/' + nome + '_' + p + '.png';
        IMG[nome + '_' + p] = im;
      });
    });
    return total;
  }

  // Esqueleto: quem é filho de quem (o filho acompanha o movimento do pai)
  const PAI = {
    lua: { bracoE: 'corpo', bracoD: 'corpo' },
    faisca: { asaF: 'corpo', asaT: 'corpo' },
    mosgo: { cabeca: 'corpo', bengala: 'corpo' },
    triluz: { cabeca: 'corpo', cauda: 'corpo' },
  };
  // onde fica o "chão" (pés) e o centro de cada boneco, na imagem de origem
  const PES = { lua: [112, 372], faisca: [110, 212], triluz: [130, 150], triluz_s: [110, 227], mosgo: [200, 314] };

  const ordem = {};
  function partesEmOrdem(nome) {
    if (!ordem[nome]) {
      const ps = PARTES[nome].partes;
      ordem[nome] = Object.keys(ps).sort((a, b) => ps[a].z - ps[b].z);
    }
    return ordem[nome];
  }

  function aplicarJunta(c, m, ang, esc) {
    // gira (e estica) a parte em volta da sua junta
    if (!ang && !esc) return;
    c.translate(m.gx, m.gy);
    if (ang) c.rotate(ang);
    if (esc) c.scale(esc[0], esc[1]);
    c.translate(-m.gx, -m.gy);
  }

  // pose: { rot, sx, sy, dy (pixels da tela), corpo: {dy, rot, sx, sy, gx, gy}, a: {parte: ângulo}, e: {parte: [sx, sy]}, d: {parte: [dx, dy]} }
  function desenhar(c, nome, x, y, altura, pose, opts) {
    const B = PARTES[nome];
    if (!B) return false;
    const corpoImg = IMG[nome + '_corpo'];
    if (!corpoImg || !corpoImg.width) return false;
    opts = opts || {};
    pose = pose || {};
    const s = altura / B.h;
    const pes = PES[nome] || [B.w / 2, B.h];
    const a = pose.a || {}, e = pose.e || {}, d = pose.d || {};
    const pai = PAI[nome] || {};
    const co = pose.corpo || {};
    c.save();
    c.translate(x, y + (pose.dy || 0));
    if (pose.rot) c.rotate(pose.rot);
    c.scale((opts.virar ? -1 : 1) * (pose.sx || 1) * s, (pose.sy || 1) * s);
    c.translate(-pes[0], -pes[1]);
    if (opts.alfa !== undefined) c.globalAlpha *= opts.alfa;
    partesEmOrdem(nome).forEach(p => {
      const m = B.partes[p], im = IMG[nome + '_' + p];
      if (!im || !im.width) return;
      c.save();
      if (p === 'corpo' || pai[p] === 'corpo') {
        // o corpo sobe/desce e se inclina; braços, asas e cabeça vão junto
        const gx = co.gx !== undefined ? co.gx : pes[0], gy = co.gy !== undefined ? co.gy : pes[1];
        c.translate(gx, gy + (co.dy || 0) / s);
        if (co.rot) c.rotate(co.rot);
        if (co.sx || co.sy) c.scale(co.sx || 1, co.sy || 1);
        c.translate(-gx, -gy);
      }
      if (d[p]) c.translate(d[p][0], d[p][1]);
      if (p !== 'corpo') aplicarJunta(c, m, a[p] || 0, e[p]);
      else if (e.corpo) aplicarJunta(c, { gx: m.gx, gy: m.gy }, 0, e.corpo);
      c.drawImage(im, m.x, m.y);
      c.restore();
    });
    c.restore();
    return true;
  }

  // ------------------------------------------------------------------
  // Mistura suave entre poses (cada número vai devagar até o alvo)
  // ------------------------------------------------------------------
  function misturar(atual, alvo, k) {
    // valores neutros: escalas = 1, o resto = 0 ("e" guarda escalas [sx, sy])
    const neutro = (key, emE) => (emE || key === 'sx' || key === 'sy') ? 1 : 0;
    const vai = (o, n, emE) => {
      const chaves = Object.keys(n).concat(Object.keys(o).filter(q => n[q] === undefined));
      chaves.forEach(key => {
        const v = n[key];
        const ehE = emE || key === 'e';
        if (typeof v === 'number' || (v === undefined && typeof o[key] === 'number')) {
          const alvoN = v === undefined ? neutro(key, emE) : v;
          const de = typeof o[key] === 'number' ? o[key] : neutro(key, emE);
          o[key] = de + (alvoN - de) * k;
        } else if (Array.isArray(v) || Array.isArray(o[key])) {
          const ne = emE ? 1 : 0;
          if (!Array.isArray(o[key])) o[key] = [ne, ne];
          const av = v || [ne, ne];
          o[key][0] += (av[0] - o[key][0]) * k;
          o[key][1] += (av[1] - o[key][1]) * k;
        } else if ((v && typeof v === 'object') || (o[key] && typeof o[key] === 'object')) {
          if (!o[key] || typeof o[key] !== 'object') o[key] = {};
          vai(o[key], v || {}, ehE);
        }
      });
    };
    atual = atual || {};
    vai(atual, alvo, false);
    return atual;
  }

  // ------------------------------------------------------------------
  // Poses da Lua
  //   Na arte original ela está se espreguiçando (braços para cima).
  //   Ângulos são o quanto cada parte gira a partir da arte.
  // ------------------------------------------------------------------
  const LUA_BAIXO = { bracoE: -158 * RAD, bracoD: 136 * RAD, pernaE: 0, pernaD: 17 * RAD };

  function poseLua(est, t, info) {
    info = info || {};
    const B = LUA_BAIXO;
    const sin = Math.sin;
    switch (est) {
      case 'parada': {
        const r = sin(t * 2.2);
        return {
          corpo: { dy: r * 1.2, rot: sin(t * 1.1) * 0.015, sy: 1 + r * 0.008 },
          a: { bracoE: B.bracoE + 0.06 + r * 0.04, bracoD: B.bracoD - 0.06 - r * 0.04, pernaE: 0.02, pernaD: B.pernaD - 0.02 },
        };
      }
      case 'anda': {
        // passo: fase do ciclo (radianos). k: 0 = andando devagar, 1 = correndo
        const p = info.passo || 0, k = info.k || 1;
        const pe = sin(p), sobe = Math.abs(Math.cos(p));
        const ab = 0.45 + 0.25 * k;   // abertura das pernas
        const bb = 0.55 + 0.35 * k;   // balanço dos braços
        return {
          rot: -0.07 * k,                       // inclina para a frente
          dy: -sobe * (2 + 3 * k),
          corpo: { dy: sobe * 1.5, rot: pe * 0.03 },
          a: {
            pernaE: pe * ab - 0.04,
            pernaD: B.pernaD - pe * ab + 0.04,
            bracoE: B.bracoE + 0.15 - pe * bb,
            bracoD: B.bracoD - 0.15 - pe * bb,
          },
        };
      }
      case 'pulo': // subindo: braços para cima (como na arte!), pernas encolhidas
        return {
          corpo: { dy: -2 },
          a: { bracoE: -0.15, bracoD: 0.12, pernaE: 0.55, pernaD: B.pernaD - 0.6 },
          e: { pernaE: [1, 0.86], pernaD: [1, 0.86] },
        };
      case 'cai': { // caindo: braços abertos, pernas soltas
        const w = sin(t * 9) * 0.08;
        return {
          a: { bracoE: -52 * RAD + w, bracoD: 40 * RAD - w, pernaE: -0.22 + w, pernaD: B.pernaD + 0.3 - w },
        };
      }
      case 'flutua': { // flutuando: braços abanando devagar, como asas
        const w = sin(t * 7);
        return {
          dy: sin(t * 3) * 2,
          corpo: { rot: sin(t * 3) * 0.03 },
          a: { bracoE: -40 * RAD + w * 0.35, bracoD: 30 * RAD - w * 0.35, pernaE: 0.18 + sin(t * 3.5) * 0.12, pernaD: B.pernaD - 0.1 - sin(t * 3.5) * 0.12 },
        };
      }
      case 'aponta': { // braço da frente apontando para cima/frente
        const r = sin(t * 3);
        return {
          corpo: { rot: -0.04, dy: r * 0.8 },
          a: { bracoE: -40 * RAD + r * 0.05, bracoD: B.bracoD - 0.05, pernaE: 0, pernaD: B.pernaD },
        };
      }
      case 'acorda': { // espreguiçando (a pose da arte), k vai de 0 a 1
        const k = info.k || 0;
        const w = sin(k * Math.PI * 3) * 0.12 * (1 - k);
        return {
          corpo: { dy: -3 * sin(k * Math.PI), sy: 1 + 0.03 * sin(k * Math.PI) },
          a: { bracoE: w, bracoD: -w, pernaE: 0, pernaD: 0 },
        };
      }
      case 'feliz': { // pulinhos de alegria com os braços para cima
        const p = Math.abs(sin(t * 6));
        return {
          dy: -p * 10,
          a: { bracoE: -0.1 - p * 0.2, bracoD: 0.1 + p * 0.2, pernaE: 0.2 * p, pernaD: B.pernaD - 0.2 * p },
        };
      }
    }
    return {};
  }

  // ------------------------------------------------------------------
  // Faísca: asas batendo, bracinhos e antenas balançando
  // ------------------------------------------------------------------
  function poseFaisca(est, t) {
    const sin = Math.sin;
    if (est === 'dorme') {
      const r = sin(t * 1.5);
      return {
        corpo: { sy: 1 + r * 0.02, dy: r },
        a: { asa: 0.25, asaT: -0.25, bracoE: -0.55, bracoD: 0.55, antenas: sin(t * 0.8) * 0.04 },
        e: { asa: [0.9, 1], asaT: [0.9, 1] },
      };
    }
    const f = sin(t * 15);   // bater de asas (rápido, mas suave)
    return {
      corpo: { rot: sin(t * 1.7) * 0.04 },
      a: { asa: -0.15 + f * 0.4, asaT: 0.15 - f * 0.4, bracoE: sin(t * 3) * 0.3, bracoD: -sin(t * 3 + 1.2) * 0.3, antenas: sin(t * 2.3) * 0.07 },
      e: { asa: [0.88 + 0.12 * f, 1], asaT: [0.88 + 0.12 * f, 1] },
    };
  }

  // ------------------------------------------------------------------
  // Triluz: galope (a arte olha para a esquerda)
  // ------------------------------------------------------------------
  function poseTriluz(est, t, info) {
    const sin = Math.sin, cos = Math.cos;
    if (est === 'corre') {
      const p = (info && info.passo) || 0;
      return {
        dy: -Math.abs(sin(p)) * 7,
        corpo: { rot: cos(p) * 0.07, gx: 130, gy: 110 },
        a: { pataF: 0.15 + sin(p) * 0.6, pataT: -0.1 - sin(p) * 0.55, cauda: sin(p * 0.5) * 0.12 + cos(p) * 0.1 },
      };
    }
    // sentada (triluz_s): cabeça inclinando, respirando
    const r = sin(t * 2);
    const olha = (info && info.feliz) ? sin(t * 4) * 0.12 : sin(t * 1.1) * 0.06;
    return { corpo: { sy: 1 + r * 0.012 }, a: { cabeca: olha } };
  }

  // ------------------------------------------------------------------
  // Mosgo: passos lentos de tartaruga (a arte olha para a direita)
  // ------------------------------------------------------------------
  function poseMosgo(est, t, info) {
    const sin = Math.sin;
    if (est === 'anda') {
      const p = (info && info.passo) || 0;
      const perna = (f) => [-0.14 * sin(f), -Math.max(0, sin(f)) * 8];
      const T = perna(p), F = perna(p + Math.PI), M = perna(p + Math.PI * 0.5);
      return {
        corpo: { dy: -Math.abs(sin(p)) * 2, rot: sin(p) * 0.012 },
        a: { pernaT: T[0], pernaF: F[0], pernaM: M[0], cabeca: sin(p * 2) * 0.03 },
        d: { pernaT: [0, T[1]], pernaF: [0, F[1]], pernaM: [0, M[1]] },
      };
    }
    // parado: respira e balança a cabeça devagar
    return { corpo: { sy: 1 + sin(t * 1.6) * 0.01 }, a: { cabeca: sin(t * 1.2) * 0.05 } };
  }

  const POSES = { lua: poseLua, faisca: poseFaisca, triluz: poseTriluz, triluz_s: poseTriluz, mosgo: poseMosgo };
  function pose(nome, est, t, info) { return (POSES[nome] || poseLua)(est, t, info); }

  window.Bonecos = {
    pose,
    carregar,
    prontas: () => prontas,
    total: () => total,
    desenhar,
    misturar,
    poseLua,
  };
})();
