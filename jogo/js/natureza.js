// Lua e o Jardim dos Sonhos — natureza pintada em código:
// textura da terra, faixa de grama, plantas decorativas que balançam, flores mágicas.
// Tudo é desenhado uma vez em telas escondidas (cache) e depois só copiado.
(function () {
  const N = {};
  const TAU = Math.PI * 2;
  const cache = {};
  const tela = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  // gerador aleatório com semente (sempre igual para o mesmo número)
  function rnd(semente) {
    let s = (semente * 9301 + 49297) % 233280 || 1;
    return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  }
  function hex(c) {
    if (c.indexOf('rgb') === 0) return c.match(/[\d.]+/g).slice(0, 3).map(Number);
    c = c.replace('#', '');
    return [parseInt(c.substr(0, 2), 16), parseInt(c.substr(2, 2), 16), parseInt(c.substr(4, 2), 16)];
  }
  function mistura(a, b, t) { const A = hex(a), B = hex(b); return 'rgb(' + A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',') + ')'; }
  function clarear(c, t) { return mistura(c, '#ffffff', t); }
  function escurecer(c, t) { return mistura(c, '#000000', t); }
  N.mistura = mistura; N.clarear = clarear; N.escurecer = escurecer;

  // ---------------------------------------------------------------- textura da terra
  // ruído periódico (emenda perfeita nas bordas) em tons neutros, usado com 'overlay'
  N.texturaTerra = function () {
    if (cache.terra) return cache.terra;
    const S = 256, c = tela(S, S), x = c.getContext('2d');
    const img = x.createImageData(S, S);
    const r = rnd(7);
    const grades = [8, 16, 32, 64].map(n => { const g = []; for (let i = 0; i < n * n; i++) g.push(r()); return { n, g }; });
    const amostra = (gr, u, v) => {
      const n = gr.n, X = u * n, Y = v * n, x0 = Math.floor(X), y0 = Math.floor(Y), fx = X - x0, fy = Y - y0;
      const g = (i, j) => gr.g[((j % n + n) % n) * n + ((i % n + n) % n)];
      const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
      const a = g(x0, y0) + (g(x0 + 1, y0) - g(x0, y0)) * sx;
      const b = g(x0, y0 + 1) + (g(x0 + 1, y0 + 1) - g(x0, y0 + 1)) * sx;
      return a + (b - a) * sy;
    };
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
      const u = i / S, v = j / S;
      let n = amostra(grades[0], u, v) * 0.45 + amostra(grades[1], u, v) * 0.3 + amostra(grades[2], u, v) * 0.15 + amostra(grades[3], u, v) * 0.1;
      n = 128 + (n - 0.5) * 70 + (r() - 0.5) * 14;
      const k = (j * S + i) * 4;
      img.data[k] = img.data[k + 1] = img.data[k + 2] = n; img.data[k + 3] = 255;
    }
    x.putImageData(img, 0, 0);
    // pedrinhas com luz e sombra (desenhadas 3x para emendar nas bordas)
    for (let p = 0; p < 12; p++) {
      const px = r() * S, py = r() * S, w = 3 + r() * 7, h = w * (0.5 + r() * 0.3);
      for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) {
        x.fillStyle = 'rgba(0,0,0,0.22)'; x.beginPath(); x.ellipse(px + ox + 1.5, py + oy + 2, w, h, 0, 0, TAU); x.fill();
        x.fillStyle = 'rgb(' + (150 + r() * 40) + ',' + (150 + r() * 40) + ',' + (150 + r() * 40) + ')';
        x.beginPath(); x.ellipse(px + ox, py + oy, w, h, 0, 0, TAU); x.fill();
        x.fillStyle = 'rgba(255,255,255,0.35)'; x.beginPath(); x.ellipse(px + ox - w * 0.3, py + oy - h * 0.35, w * 0.4, h * 0.3, 0, 0, TAU); x.fill();
      }
    }
    // raízes finas
    x.lineCap = 'round';
    for (let p = 0; p < 5; p++) {
      let px = r() * S, py = r() * S;
      x.strokeStyle = 'rgba(40,30,20,0.35)'; x.lineWidth = 1 + r() * 2;
      x.beginPath(); x.moveTo(px, py);
      for (let k = 0; k < 4; k++) { px += (r() - 0.5) * 40; py += 6 + r() * 18; x.lineTo(px, py); }
      x.stroke();
    }
    cache.terra = c;
    return c;
  };

  // ---------------------------------------------------------------- faixa de grama
  N.faixaGrama = function (tema) {
    const k = 'grama-' + tema;
    if (cache[k]) return cache[k];
    const p = Arte.PALETAS[tema];
    const W = 512, H = 64, base = 40, c = tela(W, H), x = c.getContext('2d');
    const r = rnd(tema.length * 31 + 3);
    // faixa de base com borda irregular embaixo
    const g = x.createLinearGradient(0, base - 14, 0, base + 16);
    g.addColorStop(0, clarear(p.grama, 0.15)); g.addColorStop(1, escurecer(p.grama, 0.25));
    x.fillStyle = g;
    x.beginPath(); x.moveTo(0, base - 12);
    x.lineTo(W, base - 12);
    for (let i = W; i >= 0; i -= 8) x.lineTo(i, base + 8 + Math.sin(i * 0.11) * 4 + Math.sin(i * 0.37) * 3);
    x.closePath(); x.fill();
    // sombra da grama sobre a terra
    x.fillStyle = 'rgba(0,0,0,0.18)';
    x.beginPath(); x.moveTo(0, base + 8);
    for (let i = 0; i <= W; i += 8) x.lineTo(i, base + 10 + Math.sin(i * 0.11) * 4 + Math.sin(i * 0.37) * 3 + 6);
    x.lineTo(W, base + 8); x.closePath(); x.fill();
    // folhinhas: três camadas, do fundo (escuro) para a frente (claro)
    const tons = [escurecer(p.grama, 0.22), p.grama, clarear(p.grama, 0.18), p.gramaClara];
    for (let camada = 0; camada < 4; camada++) {
      const qtd = [140, 160, 120, 70][camada];
      for (let i = 0; i < qtd; i++) {
        const bx = r() * W, alt = 8 + r() * (camada < 2 ? 22 : 16), inc = (r() - 0.5) * 12, larg = 2 + r() * 2.5;
        const by = base - 6 + camada * 3 + r() * 4;
        x.fillStyle = tons[camada];
        for (const ox of [-W, 0, W]) {
          x.beginPath();
          x.moveTo(bx + ox - larg, by);
          x.quadraticCurveTo(bx + ox + inc * 0.3, by - alt * 0.6, bx + ox + inc, by - alt);
          x.quadraticCurveTo(bx + ox + inc * 0.3 + larg * 0.3, by - alt * 0.5, bx + ox + larg, by);
          x.closePath(); x.fill();
        }
      }
    }
    // trevinhos e florzinhas
    for (let i = 0; i < 16; i++) {
      const bx = r() * W, by = base - 8 - r() * 8;
      for (const ox of [-W, 0, W]) {
        if (r() < 0.5) {
          x.fillStyle = clarear(p.grama, 0.3);
          for (let a = 0; a < 3; a++) { x.beginPath(); x.arc(bx + ox + Math.cos(a * 2.1) * 3, by + Math.sin(a * 2.1) * 3, 2.6, 0, TAU); x.fill(); }
        } else {
          const cor = p.flores[Math.floor(r() * p.flores.length)];
          x.fillStyle = cor;
          for (let a = 0; a < 5; a++) { x.beginPath(); x.arc(bx + ox + Math.cos(a * 1.26) * 2.4, by - 3 + Math.sin(a * 1.26) * 2.4, 1.8, 0, TAU); x.fill(); }
          x.fillStyle = '#ffd36b'; x.beginPath(); x.arc(bx + ox, by - 3, 1.2, 0, TAU); x.fill();
        }
      }
    }
    cache[k] = c;
    return c;
  };

  // ---------------------------------------------------------------- plantas
  // cada planta vira uma imagem com a base no meio de baixo
  function folha(x, cx, cy, comp, larg, ang, cor) {
    x.save(); x.translate(cx, cy); x.rotate(ang);
    const g = x.createLinearGradient(0, -larg, 0, larg);
    g.addColorStop(0, clarear(cor, 0.25)); g.addColorStop(1, escurecer(cor, 0.2));
    x.fillStyle = g;
    x.beginPath(); x.moveTo(0, 0);
    x.quadraticCurveTo(comp * 0.45, -larg, comp, 0);
    x.quadraticCurveTo(comp * 0.45, larg, 0, 0);
    x.fill();
    x.strokeStyle = escurecer(cor, 0.3); x.lineWidth = 0.8; x.globalAlpha = 0.6;
    x.beginPath(); x.moveTo(0, 0); x.lineTo(comp * 0.9, 0); x.stroke();
    x.restore();
  }
  function flor5(x, cx, cy, r, cor, miolo) {
    for (let a = 0; a < 5; a++) {
      const an = a / 5 * TAU;
      const g = x.createRadialGradient(cx, cy, 0, cx + Math.cos(an) * r, cy + Math.sin(an) * r, r);
      g.addColorStop(0, clarear(cor, 0.4)); g.addColorStop(1, cor);
      x.fillStyle = g;
      x.beginPath(); x.ellipse(cx + Math.cos(an) * r * 0.62, cy + Math.sin(an) * r * 0.62, r * 0.55, r * 0.38, an, 0, TAU); x.fill();
    }
    x.fillStyle = miolo || '#ffcf5a'; x.beginPath(); x.arc(cx, cy, r * 0.3, 0, TAU); x.fill();
    x.fillStyle = 'rgba(255,255,255,0.6)'; x.beginPath(); x.arc(cx - r * 0.1, cy - r * 0.1, r * 0.1, 0, TAU); x.fill();
  }

  const DESENHOS = {
    arbusto(x, W, H, r, p) {
      const verde = p.arvores[2], cores = p.flores;
      x.fillStyle = 'rgba(0,0,0,0.15)'; x.beginPath(); x.ellipse(W / 2, H - 4, W * 0.42, 6, 0, 0, TAU); x.fill();
      const bolas = [];
      for (let i = 0; i < 9; i++) bolas.push([W / 2 + (r() - 0.5) * W * 0.6, H - 16 - r() * H * 0.45, 14 + r() * 14]);
      bolas.sort((a, b) => a[1] - b[1]);
      bolas.forEach(([bx, by, br]) => {
        const g = x.createRadialGradient(bx - br * 0.4, by - br * 0.5, br * 0.1, bx, by, br);
        g.addColorStop(0, clarear(verde, 0.35)); g.addColorStop(1, escurecer(verde, 0.25));
        x.fillStyle = g; x.beginPath(); x.arc(bx, by, br, 0, TAU); x.fill();
      });
      for (let i = 0; i < 26; i++) folha(x, W / 2 + (r() - 0.5) * W * 0.75, H - 12 - r() * H * 0.6, 9 + r() * 6, 3.5, r() * TAU, clarear(verde, 0.1));
      for (let i = 0; i < 6; i++) flor5(x, W / 2 + (r() - 0.5) * W * 0.6, H - 22 - r() * H * 0.45, 5 + r() * 3, cores[Math.floor(r() * cores.length)]);
    },
    samambaia(x, W, H, r, p) {
      const verde = p.arvores[1];
      for (let f = 0; f < 6; f++) {
        const ang = -Math.PI / 2 + (f - 2.5) * 0.32 + (r() - 0.5) * 0.1, comp = H * (0.65 + r() * 0.3);
        x.save(); x.translate(W / 2, H - 2); x.rotate(ang);
        x.strokeStyle = escurecer(verde, 0.2); x.lineWidth = 2;
        x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(comp * 0.5, comp * 0.08 * (f < 3 ? -1 : 1), comp, 0); x.stroke();
        for (let k = 3; k < 15; k++) {
          const t = k / 15, px = comp * t, py = comp * 0.04 * Math.sin(t * Math.PI) * (f < 3 ? -1 : 1), l = (1 - t) * 14 + 4;
          folha(x, px, py, l, 2.5, -1.1, clarear(verde, t * 0.25));
          folha(x, px, py, l, 2.5, 1.1, clarear(verde, t * 0.2));
        }
        x.restore();
      }
    },
    lavanda(x, W, H, r, p) {
      for (let i = 0; i < 7; i++) {
        const bx = W / 2 + (i - 3) * 5, alt = H * (0.6 + r() * 0.35), inc = (i - 3) * 4;
        x.strokeStyle = '#6f9f75'; x.lineWidth = 1.8;
        x.beginPath(); x.moveTo(bx, H); x.quadraticCurveTo(bx + inc * 0.3, H - alt * 0.5, bx + inc, H - alt); x.stroke();
        for (let k = 0; k < 9; k++) {
          const t = k / 9;
          const fx = bx + inc * (0.65 + t * 0.35), fy = H - alt * (0.65 + t * 0.35);
          x.fillStyle = mistura('#a77fd6', '#d9c2ff', r() * 0.6);
          x.beginPath(); x.ellipse(fx + (k % 2 ? 2 : -2), fy, 2.6, 3.6, 0, 0, TAU); x.fill();
        }
        folha(x, bx, H - 6, 12, 2, -Math.PI / 2 - 0.5 + r() * 0.2, '#7aa982');
      }
    },
    capim(x, W, H, r, p) {
      for (let i = 0; i < 18; i++) {
        const bx = W / 2 + (r() - 0.5) * W * 0.5, alt = H * (0.5 + r() * 0.5), inc = (r() - 0.5) * W * 0.6;
        x.fillStyle = mistura(escurecer(p.grama, 0.25), p.gramaClara, r());
        x.beginPath(); x.moveTo(bx - 2.5, H);
        x.quadraticCurveTo(bx + inc * 0.2, H - alt * 0.6, bx + inc, H - alt);
        x.quadraticCurveTo(bx + inc * 0.2 + 1, H - alt * 0.5, bx + 2.5, H); x.fill();
      }
    },
    margaridas(x, W, H, r, p) {
      DESENHOS.capim(x, W, H * 0.6 + 0, r, p);
      for (let i = 0; i < 5; i++) {
        const bx = W / 2 + (i - 2) * 9 + (r() - 0.5) * 6, alt = H * (0.5 + r() * 0.45), inc = (r() - 0.5) * 14;
        x.strokeStyle = '#5f9b6b'; x.lineWidth = 1.8;
        x.beginPath(); x.moveTo(bx, H); x.quadraticCurveTo(bx, H - alt * 0.5, bx + inc, H - alt); x.stroke();
        const cor = r() < 0.5 ? '#ffffff' : p.flores[Math.floor(r() * p.flores.length)];
        for (let a = 0; a < 9; a++) {
          const an = a / 9 * TAU;
          x.fillStyle = a % 2 ? cor : clarear(cor, 0.3);
          x.beginPath(); x.ellipse(bx + inc + Math.cos(an) * 5, H - alt + Math.sin(an) * 5, 4.2, 1.8, an, 0, TAU); x.fill();
        }
        x.fillStyle = '#ffc94a'; x.beginPath(); x.arc(bx + inc, H - alt, 2.8, 0, TAU); x.fill();
      }
    },
    cogumelos(x, W, H, r, p, brilha) {
      const cores = brilha ? ['#7ee8f0', '#f5a8ff', '#a8ffcf'] : ['#e8736c', '#b88ad9', '#f0a35e'];
      const qt = 3;
      for (let i = 0; i < qt; i++) {
        const bx = W / 2 + (i - 1) * 16 + (r() - 0.5) * 6, alt = H * (0.35 + r() * 0.4) * (i === 1 ? 1.3 : 0.9), rr = 8 + r() * 6 + (i === 1 ? 5 : 0);
        const cor = cores[Math.floor(r() * cores.length)];
        if (brilha) { const g = x.createRadialGradient(bx, H - alt, 0, bx, H - alt, rr * 3); g.addColorStop(0, 'rgba(200,255,250,0.5)'); g.addColorStop(1, 'rgba(200,255,250,0)'); x.fillStyle = g; x.beginPath(); x.arc(bx, H - alt, rr * 3, 0, TAU); x.fill(); }
        const gs = x.createLinearGradient(bx - 4, 0, bx + 4, 0); gs.addColorStop(0, '#fff6e6'); gs.addColorStop(1, '#d8c9b0');
        x.fillStyle = gs; x.beginPath(); x.moveTo(bx - 4, H); x.quadraticCurveTo(bx - 3, H - alt * 0.5, bx - 3, H - alt); x.lineTo(bx + 3, H - alt); x.quadraticCurveTo(bx + 3, H - alt * 0.5, bx + 4, H); x.fill();
        const g = x.createRadialGradient(bx - rr * 0.3, H - alt - rr * 0.5, 1, bx, H - alt, rr * 1.2);
        g.addColorStop(0, clarear(cor, 0.4)); g.addColorStop(1, escurecer(cor, 0.15));
        x.fillStyle = g; x.beginPath(); x.ellipse(bx, H - alt, rr, rr * 0.75, 0, Math.PI, TAU); x.quadraticCurveTo(bx, H - alt + rr * 0.25, bx - rr, H - alt); x.fill();
        x.fillStyle = 'rgba(255,255,255,0.85)';
        for (let k = 0; k < 4; k++) { x.beginPath(); x.arc(bx + (r() - 0.5) * rr * 1.2, H - alt - rr * (0.2 + r() * 0.4), 1.2 + r() * 1.6, 0, TAU); x.fill(); }
      }
      DESENHOS.capim(x, W, H * 0.35, r, p);
    },
    taboa(x, W, H, r, p) {
      for (let i = 0; i < 5; i++) {
        const bx = W / 2 + (i - 2) * 8, alt = H * (0.65 + r() * 0.35), inc = (i - 2) * 3;
        x.strokeStyle = '#5c8a6a'; x.lineWidth = 2;
        x.beginPath(); x.moveTo(bx, H); x.lineTo(bx + inc, H - alt); x.stroke();
        if (i % 2 === 0) { x.fillStyle = '#8a5a3c'; x.beginPath(); x.ellipse(bx + inc * 0.85, H - alt * 0.8, 3.6, 10, inc * 0.02, 0, TAU); x.fill(); }
        folha(x, bx, H - 2, alt * 0.7, 3, -Math.PI / 2 + (i - 2) * 0.25, '#6f9f7c');
      }
    },
    sino(x, W, H, r, p) {
      x.strokeStyle = '#4f8a74'; x.lineWidth = 2;
      x.beginPath(); x.moveTo(W / 2, H); x.quadraticCurveTo(W / 2 - 4, H * 0.4, W / 2 + 10, H * 0.15); x.stroke();
      for (let i = 0; i < 4; i++) {
        const t = 0.25 + i * 0.18, bx = W / 2 + 10 - i * 6 + (i % 2 ? 8 : -6), by = H * t + 6;
        const g = x.createRadialGradient(bx, by, 0, bx, by, 18); g.addColorStop(0, 'rgba(170,220,255,0.6)'); g.addColorStop(1, 'rgba(170,220,255,0)');
        x.fillStyle = g; x.beginPath(); x.arc(bx, by, 18, 0, TAU); x.fill();
        x.fillStyle = mistura('#8fc8ff', '#d9b3ff', r());
        x.beginPath(); x.moveTo(bx - 6, by + 6); x.quadraticCurveTo(bx - 6, by - 6, bx, by - 7); x.quadraticCurveTo(bx + 6, by - 6, bx + 6, by + 6);
        x.quadraticCurveTo(bx + 3, by + 3, bx, by + 7); x.quadraticCurveTo(bx - 3, by + 3, bx - 6, by + 6); x.fill();
        x.fillStyle = '#fff8c8'; x.beginPath(); x.arc(bx, by + 6, 1.8, 0, TAU); x.fill();
      }
      folha(x, W / 2, H - 4, 18, 4, -Math.PI / 2 - 0.6, '#5f9b80');
      folha(x, W / 2, H - 4, 16, 4, -Math.PI / 2 + 0.6, '#5f9b80');
    },
    pedra(x, W, H, r, p) {
      const cor = p.astro === 'lua' ? '#5a6680' : '#a99fbd';
      x.fillStyle = 'rgba(0,0,0,0.18)'; x.beginPath(); x.ellipse(W / 2, H - 3, W * 0.42, 5, 0, 0, TAU); x.fill();
      const g = x.createRadialGradient(W * 0.38, H * 0.35, 2, W / 2, H * 0.6, W * 0.5);
      g.addColorStop(0, clarear(cor, 0.3)); g.addColorStop(1, escurecer(cor, 0.25));
      x.fillStyle = g; x.beginPath(); x.ellipse(W / 2, H - H * 0.38, W * 0.4, H * 0.38, 0, 0, TAU); x.fill();
      x.fillStyle = p.grama;
      x.beginPath(); x.ellipse(W * 0.42, H * 0.35, W * 0.22, H * 0.1, -0.2, 0, TAU); x.fill();
      x.fillStyle = clarear(p.grama, 0.25);
      for (let i = 0; i < 8; i++) { x.beginPath(); x.arc(W * (0.3 + r() * 0.25), H * (0.3 + r() * 0.08), 2 + r() * 2, 0, TAU); x.fill(); }
    },
  };
  const TAMANHOS = { arbusto: [110, 80], samambaia: [110, 80], lavanda: [60, 70], capim: [60, 44], margaridas: [70, 56], cogumelos: [70, 60], taboa: [60, 110], sino: [50, 70], pedra: [70, 46] };

  N.planta = function (tipo, tema, variante) {
    const k = tipo + '|' + tema + '|' + variante;
    if (cache[k]) return cache[k];
    const [W, H] = TAMANHOS[tipo], S = 2; // desenha em dobro para ficar nítido
    const c = tela(W * S, H * S), x = c.getContext('2d');
    x.scale(S, S);
    DESENHOS[tipo](x, W, H, rnd(variante * 97 + tipo.length * 13 + 1), Arte.PALETAS[tema], tema === 'noite');
    c.lw = W; c.lh = H;
    cache[k] = c;
    return c;
  };

  // conjunto de plantas por cenário (tipo, peso, na frente?)
  const CONJUNTOS = {
    aurora: [['arbusto', 3], ['lavanda', 3], ['margaridas', 4], ['cogumelos', 2], ['samambaia', 2], ['pedra', 1]],
    crepusculo: [['taboa', 3], ['margaridas', 3], ['arbusto', 2], ['lavanda', 2], ['pedra', 2]],
    noite: [['samambaia', 4], ['cogumelos', 3], ['sino', 4], ['pedra', 1]],
    ceu: [['margaridas', 4], ['lavanda', 3]],
  };

  // espalha plantas pelo chão da fase, longe dos pontos importantes
  N.espalhar = function (F, J) {
    const lista = [], frente = [];
    const r = rnd(F.id * 1000 + 17);
    const conj = CONJUNTOS[F.tema];
    const soma = conj.reduce((s, c) => s + c[1], 0);
    const escolhe = () => { let v = r() * soma; for (const c of conj) { v -= c[1]; if (v <= 0) return c[0]; } return conj[0][0]; };
    const livre = (x) => {
      const pts = [].concat(J.flores.map(f => f.x), J.lanternas.map(l => l.x + 18), J.cps.map(c => c.x));
      return pts.every(px => Math.abs(px - x) > 70) && Math.abs(J.obj.x - x) > 150;
    };
    J.chao.forEach(b => {
      for (let x = b.x + 30; x < b.x + b.w - 30; x += 70 + r() * 90) {
        if (!livre(x)) continue;
        lista.push({ x, y: b.y + 4, tipo: escolhe(), v: Math.floor(r() * 3), esc: 0.8 + r() * 0.5, fase: r() * TAU });
      }
      for (let x = b.x + 20; x < b.x + b.w - 20; x += 40 + r() * 80) {
        if (r() < 0.55) frente.push({ x, y: b.y + 14, tipo: 'capim', v: Math.floor(r() * 3), esc: 0.5 + r() * 0.35, fase: r() * TAU });
      }
    });
    // perto da água, taboas
    if (F.agua) J.chao.forEach(b => {
      const vizinho = x => J.chao.some(o => o !== b && x >= o.x - 2 && x <= o.x + o.w + 2);
      if (b.x > 0 && !vizinho(b.x - 1)) lista.push({ x: b.x + 16, y: b.y + 6, tipo: 'taboa', v: 1, esc: 1, fase: 0 });
      if (b.x + b.w < F.largura && !vizinho(b.x + b.w + 1)) lista.push({ x: b.x + b.w - 16, y: b.y + 6, tipo: 'taboa', v: 2, esc: 1, fase: 1 });
    });
    return { fundo: lista, frente };
  };

  // desenha uma planta balançando com o vento (e quando a Lua passa)
  N.desenharPlanta = function (c, pl, tema, t, luaX) {
    const im = N.planta(pl.tipo, tema, pl.v);
    const w = im.lw * pl.esc, h = im.lh * pl.esc;
    let ar = Math.sin(t * 1.3 + pl.fase) * 0.06;
    if (luaX !== undefined) { const d = luaX - pl.x; if (Math.abs(d) < 45) ar -= (d / 45) * 0.25 * (1 - Math.abs(d) / 45 * 0.5); }
    c.save(); c.translate(pl.x, pl.y);
    c.transform(1, 0, ar, 1, 0, 0);
    c.drawImage(im, -w / 2, -h, w, h);
    c.restore();
  };

  window.Natureza = N;
})();
