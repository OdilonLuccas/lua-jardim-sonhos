// Lua e o Jardim dos Sonhos — desenhos feitos em código (cenários, flores, sementinhas...)
(function () {
  const Arte = {};
  const TAU = Math.PI * 2;
  const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  Arte.hash = hash;

  Arte.PALETAS = {
    aurora: {
      ceu: ['#a99ad8', '#f0bccf', '#ffe0bf'], astro: 'sol',
      morros: ['#d9c4ea', '#b8d3bd', '#8fc29d'], arvores: ['#c7b0e0', '#9cc4a6', '#74ad84'],
      grama: '#86c98f', gramaClara: '#b5e3a8', terra: '#b48a6e', terraEscura: '#8d6650',
      flores: ['#ffb3c7', '#fff1a8', '#c9b3ff', '#ffffff'], particula: '#fff6c8', estrelas: 0,
    },
    crepusculo: {
      ceu: ['#463a8c', '#a46fb0', '#f6ab9c'], astro: 'sol-poente',
      morros: ['#8c6fb8', '#6f6aa8', '#5b7a9c'], arvores: ['#7a62a8', '#5d5f98', '#47708a'],
      grama: '#6fb39a', gramaClara: '#a5dcb8', terra: '#8a6a7e', terraEscura: '#6a4e63',
      flores: ['#ffc4d6', '#ffe6a3', '#b6c8ff', '#ffffff'], particula: '#ffe9b0', estrelas: 40,
    },
    noite: {
      ceu: ['#0d1636', '#1b3458', '#2c5560'], astro: 'lua',
      morros: ['#1e3550', '#1a3a48', '#173a3e'], arvores: ['#1c3149', '#183542', '#13302f'],
      grama: '#3f7f6a', gramaClara: '#6fb59a', terra: '#3b4356', terraEscura: '#2a3042',
      flores: ['#9ef0ff', '#d9b3ff', '#fff1a8', '#ffffff'], particula: '#c8fff0', estrelas: 70,
    },
    ceu: {
      ceu: ['#0a0f33', '#272f6b', '#59488f'], astro: 'lua-grande',
      morros: ['#3a3a7a', '#323a70', '#2a3264'], arvores: ['#383a78', '#2f3a6c', '#283262'],
      grama: '#7fb79d', gramaClara: '#b6e3c4', terra: '#6a5a8a', terraEscura: '#524573',
      flores: ['#ffd1e0', '#fff1a8', '#c9d3ff', '#ffffff'], particula: '#fff3c4', estrelas: 140,
    },
  };

  // ---------- Céu e paralaxe ----------
  Arte.ceu = function (c, tema, camx, camy, t, alturaMundo) {
    const p = Arte.PALETAS[tema];
    const g = c.createLinearGradient(0, 0, 0, 720);
    g.addColorStop(0, p.ceu[0]); g.addColorStop(0.55, p.ceu[1]); g.addColorStop(1, p.ceu[2]);
    c.fillStyle = g; c.fillRect(0, 0, 1280, 720);
    const vy = (alturaMundo > 720) ? -(camy - (alturaMundo - 720)) * 0.15 : 0;

    // estrelinhas
    for (let i = 0; i < p.estrelas; i++) {
      const x = ((hash(i) * 1600 - camx * 0.03) % 1300 + 1300) % 1300 - 10;
      const y = hash(i + 50) * 480 + vy * 0.5;
      const a = 0.35 + 0.65 * Math.abs(Math.sin(t * (0.6 + hash(i + 9)) + i));
      c.globalAlpha = a; c.fillStyle = '#fffbe6';
      const r = hash(i + 3) < 0.15 ? 2.2 : 1.2;
      c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
    }
    c.globalAlpha = 1;

    // astro
    if (p.astro === 'sol') brilho(c, 980, 170 + vy, 70, '#fff7d6', '#ffd6a0', 0.9);
    if (p.astro === 'sol-poente') brilho(c, 300, 440 + vy, 90, '#ffe1b0', '#ff9fa0', 0.8);
    if (p.astro === 'lua') { brilho(c, 1040, 120 + vy, 46, '#fdf6d8', '#b9d6ff', 0.6); }
    if (p.astro === 'lua-grande') { Arte.luaSorridente(c, 1050, 150 + vy, 70, t); }

    // camadas de morros e árvores
    for (let i = 0; i < 3; i++) {
      const f = 0.15 + i * 0.2;
      const base = 470 + i * 70 + vy * (1 + i * 0.5);
      const amp = 40 - i * 8;
      nevoa(c, base - amp * 0.5, { aurora: 'rgba(255,236,244,0.4)', crepusculo: 'rgba(250,200,225,0.25)', noite: 'rgba(120,180,200,0.12)', ceu: 'rgba(160,150,230,0.16)' }[tema]);
      const gm = c.createLinearGradient(0, base - amp - 40, 0, base + 160);
      gm.addColorStop(0, Natureza.clarear(p.morros[i], 0.12)); gm.addColorStop(1, Natureza.escurecer(p.morros[i], 0.08));
      c.fillStyle = gm;
      c.beginPath(); c.moveTo(0, 720);
      for (let sx = 0; sx <= 1280; sx += 16) {
        const wx = sx + camx * f;
        const y = base + Math.sin(wx * 0.0035 + i * 2) * amp + Math.sin(wx * 0.011 + i) * amp * 0.35;
        c.lineTo(sx, y);
      }
      c.lineTo(1280, 720); c.closePath(); c.fill();
      // árvores arredondadas, com luz no alto da copa
      const ga = c.createLinearGradient(0, base - 130, 0, base);
      ga.addColorStop(0, Natureza.clarear(p.arvores[i], tema === 'aurora' ? 0.2 : 0.1)); ga.addColorStop(1, Natureza.escurecer(p.arvores[i], 0.1));
      c.fillStyle = ga;
      const passo = 120 + i * 30;
      const ini = Math.floor((camx * f) / passo) - 1;
      for (let k = ini; k < ini + 1280 / passo + 3; k++) {
        if (hash(k * 7 + i * 101) < 0.45) continue;
        const sx = k * passo - camx * f + hash(k + i) * 50;
        const wx = sx + camx * f;
        const y = base + Math.sin(wx * 0.0035 + i * 2) * amp + Math.sin(wx * 0.011 + i) * amp * 0.35;
        const r = 26 + hash(k * 3 + i) * 26 + i * 6;
        if (tema === 'noite' && hash(k + 77) < 0.6) { pinheiro(c, sx, y + 10, r * 1.1, r * 3.2); continue; }
        c.fillRect(sx - 4, y - r, 8, r + 10);
        c.beginPath();
        circ(c, sx, y - r * 1.3, r);
        circ(c, sx - r * 0.6, y - r * 0.9, r * 0.7);
        circ(c, sx + r * 0.6, y - r * 0.9, r * 0.7);
        c.fill();
      }
    }
  };

  function nevoa(c, y, cor) {
    const g = c.createLinearGradient(0, y - 60, 0, y + 60);
    g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, cor); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.fillRect(0, y - 60, 1280, 120);
  }
  function circ(c, x, y, r) { c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); }

  function pinheiro(c, x, y, r, h) {
    c.beginPath();
    c.moveTo(x, y - h);
    c.lineTo(x + r, y); c.lineTo(x - r, y); c.closePath(); c.fill();
  }

  function brilho(c, x, y, r, cor, halo, forca) {
    const g = c.createRadialGradient(x, y, r * 0.2, x, y, r * 3.2);
    g.addColorStop(0, halo); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.globalAlpha = forca * 0.6; c.fillStyle = g;
    c.beginPath(); c.arc(x, y, r * 3.2, 0, TAU); c.fill();
    c.globalAlpha = 1; c.fillStyle = cor;
    c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
  }
  Arte.brilho = brilho;

  Arte.halo = function (c, x, y, r, cor, alfa) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, cor); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = alfa;
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.restore();
  };

  Arte.luaSorridente = function (c, x, y, r, t) {
    brilho(c, x, y, r, '#fff3c4', '#ffeaa0', 0.8);
    c.fillStyle = 'rgba(230,200,120,0.35)';
    c.beginPath(); circ(c, x - r * 0.35, y - r * 0.35, r * 0.14); circ(c, x + r * 0.4, y + r * 0.42, r * 0.1); c.fill();
    c.strokeStyle = '#8a6a3a'; c.lineWidth = r * 0.05; c.lineCap = 'round';
    c.beginPath(); c.arc(x - r * 0.3, y - r * 0.05, r * 0.13, Math.PI * 0.15, Math.PI * 0.85); c.stroke();
    c.beginPath(); c.arc(x + r * 0.3, y - r * 0.05, r * 0.13, Math.PI * 0.15, Math.PI * 0.85); c.stroke();
    c.beginPath(); c.arc(x, y + r * 0.2, r * 0.25, Math.PI * 0.2, Math.PI * 0.8); c.stroke();
    c.fillStyle = 'rgba(255,150,150,0.45)';
    c.beginPath(); circ(c, x - r * 0.5, y + r * 0.2, r * 0.12); circ(c, x + r * 0.5, y + r * 0.2, r * 0.12); c.fill();
  };

  // ---------- Chão e plataformas ----------
  function padrao(c, nome, fonte, rep) {
    c.__padroes = c.__padroes || {};
    if (!c.__padroes[nome]) c.__padroes[nome] = c.createPattern(fonte, rep);
    return c.__padroes[nome];
  }
  Arte.chao = function (c, b, tema, fundoMundo) {
    const p = Arte.PALETAS[tema];
    const h = fundoMundo - b.y + 40;
    const g = c.createLinearGradient(0, b.y, 0, b.y + Math.min(h, 420));
    g.addColorStop(0, p.terra); g.addColorStop(1, p.terraEscura);
    c.save();
    arredondado(c, b.x, b.y, b.w, h, 18);
    c.fillStyle = g; c.fill();
    c.clip();
    // textura pintada (pedrinhas, raízes, manchas)
    c.globalCompositeOperation = 'overlay'; c.globalAlpha = 0.5;
    c.fillStyle = padrao(c, 'terra', Natureza.texturaTerra(), 'repeat');
    c.fillRect(b.x, b.y, b.w, Math.min(h, 900));
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
    // luz na borda esquerda e sombra na direita, dá volume
    const gl = c.createLinearGradient(b.x, 0, b.x + 40, 0);
    gl.addColorStop(0, 'rgba(255,255,255,0.14)'); gl.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = gl; c.fillRect(b.x, b.y, 40, h);
    const gr = c.createLinearGradient(b.x + b.w - 50, 0, b.x + b.w, 0);
    gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.22)');
    c.fillStyle = gr; c.fillRect(b.x + b.w - 50, b.y, 50, h);
    c.restore();
    // faixa de grama por cima
    const fg = Natureza.faixaGrama(tema);
    c.save();
    c.translate(0, b.y - 40);
    c.fillStyle = padrao(c, 'grama-' + tema, fg, 'repeat-x');
    c.beginPath();
    c.moveTo(b.x - 4, 64); c.lineTo(b.x - 4, 20); c.quadraticCurveTo(b.x - 4, 0, b.x + 14, 0);
    c.lineTo(b.x + b.w - 14, 0); c.quadraticCurveTo(b.x + b.w + 4, 0, b.x + b.w + 4, 20); c.lineTo(b.x + b.w + 4, 64);
    c.fill();
    c.restore();
    // folhinhas penduradas nas beiradas
    c.fillStyle = p.grama;
    for (const [ex, dir] of [[b.x, -1], [b.x + b.w, 1]]) {
      for (let k = 0; k < 4; k++) {
        const yy = b.y + 4 + k * 7, l = 10 - k * 2;
        c.beginPath(); c.moveTo(ex, yy); c.quadraticCurveTo(ex + dir * l, yy + 2, ex + dir * (l - 2), yy + l); c.quadraticCurveTo(ex + dir * 2, yy + 4, ex, yy + 5); c.fill();
      }
    }
  };

  function florzinha(c, x, y, cor, r) {
    c.strokeStyle = '#5d9b6d'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - r * 2.4); c.stroke();
    c.fillStyle = cor;
    for (let i = 0; i < 5; i++) {
      const a = i / 5 * TAU;
      c.beginPath(); c.arc(x + Math.cos(a) * r * 0.7, y - r * 2.4 + Math.sin(a) * r * 0.7, r * 0.55, 0, TAU); c.fill();
    }
    c.fillStyle = '#ffd36b'; c.beginPath(); c.arc(x, y - r * 2.4, r * 0.4, 0, TAU); c.fill();
  }
  Arte.florzinha = florzinha;

  function arredondado(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r);
    c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r);
    c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y); c.closePath();
  }
  Arte.arredondado = arredondado;

  Arte.plataforma = function (c, pl, tema, t) {
    const a = pl.alfa === undefined ? 1 : pl.alfa;
    if (a <= 0) return;
    c.save(); c.globalAlpha = a;
    const x = pl.x, y = pl.y, w = pl.w;
    switch (pl.tipo) {
      case 'pedra': {
        const cor = tema === 'noite' ? '#5c6884' : '#a99fbd';
        c.fillStyle = 'rgba(0,0,0,0.15)'; c.beginPath(); c.ellipse(x + w / 2, y + 34, w / 2 - 4, 6, 0, 0, TAU); c.fill();
        const g = c.createRadialGradient(x + w * 0.35, y, 4, x + w / 2, y + 14, w * 0.6);
        g.addColorStop(0, Natureza.clarear(cor, 0.3)); g.addColorStop(1, Natureza.escurecer(cor, 0.3));
        c.fillStyle = g;
        c.beginPath(); c.moveTo(x + 4, y + 8); c.quadraticCurveTo(x + w * 0.1, y - 4, x + w * 0.5, y - 4); c.quadraticCurveTo(x + w * 0.92, y - 4, x + w - 2, y + 10);
        c.quadraticCurveTo(x + w, y + 30, x + w * 0.5, y + 34); c.quadraticCurveTo(x, y + 32, x + 4, y + 8); c.fill();
        c.save(); c.clip(); c.globalCompositeOperation = 'overlay'; c.globalAlpha = 0.5;
        c.fillStyle = padrao(c, 'terra', Natureza.texturaTerra(), 'repeat'); c.fillRect(x, y - 6, w, 42); c.restore();
        // musgo
        const pg = Arte.PALETAS[tema];
        c.fillStyle = pg.grama;
        c.beginPath(); c.moveTo(x + 8, y + 2); c.quadraticCurveTo(x + w * 0.5, y - 10, x + w - 10, y + 3); c.quadraticCurveTo(x + w * 0.5, y + 4, x + 8, y + 2); c.fill();
        c.fillStyle = pg.gramaClara;
        for (let i = 0; i < w / 14; i++) { c.beginPath(); c.arc(x + 12 + i * 13, y - 1 + Math.sin(i * 2) * 2, 2.5, 0, TAU); c.fill(); }
        break;
      }
      case 'folha': {
        const cx = x + w / 2, cy = y + 7;
        c.fillStyle = 'rgba(20,40,60,0.25)'; c.beginPath(); c.ellipse(cx, cy + 8, w / 2 + 8, 10, 0, 0, TAU); c.fill();
        const g = c.createRadialGradient(cx - w * 0.15, cy - 4, 2, cx, cy, w * 0.6);
        g.addColorStop(0, '#9ad9a2'); g.addColorStop(1, '#3f8a5c');
        c.fillStyle = g;
        c.beginPath(); c.ellipse(cx, cy, w / 2 + 6, 12, 0, 0.22, TAU - 0.22); c.lineTo(cx, cy); c.closePath(); c.fill();
        c.strokeStyle = 'rgba(40,100,60,0.55)'; c.lineWidth = 1.4;
        for (let i = 1; i < 9; i++) { const a = 0.22 + i * (TAU - 0.44) / 9; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a) * (w / 2 + 2), cy + Math.sin(a) * 10); c.stroke(); }
        c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 2;
        c.beginPath(); c.ellipse(cx, cy, w / 2 + 4, 10, 0, 3.6, 5.6); c.stroke();
        Natureza && florzinha(c, x + w * 0.78, y + 4, '#ffc4d6', 5);
        break;
      }
      case 'estrela': {
        Arte.halo(c, x + w / 2, y + 8, w * 0.8, 'rgba(255,230,140,0.9)', 0.35 * a);
        c.fillStyle = '#ffe9a6';
        arredondado(c, x, y, w, 16, 8); c.fill();
        c.fillStyle = '#fff8dc';
        for (let i = 0; i < w / 30; i++) estrela(c, x + 15 + i * 30, y + 8, 6, '#fff8dc', t * 0.5 + i);
        break;
      }
      case 'cogumelo': {
        const cor = pl.cor || '#7ee8f0';
        c.fillStyle = '#d9d2c4'; c.fillRect(x + w / 2 - 9, y + 10, 18, 46);
        Arte.halo(c, x + w / 2, y + 6, w, cor, 0.35 * a);
        c.fillStyle = cor;
        c.beginPath(); c.ellipse(x + w / 2, y + 12, w / 2 + 6, 24, 0, Math.PI, TAU); c.fill();
        c.fillRect(x - 6, y + 10, w + 12, 6);
        c.fillStyle = 'rgba(255,255,255,0.7)';
        for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(x + w * (0.25 + i * 0.25), y - 2 + (i % 2) * 6, 4, 0, TAU); c.fill(); }
        break;
      }
      case 'nuvem': {
        c.fillStyle = 'rgba(214,214,255,0.55)';
        nuvem(c, x, y + 6, w);
        c.fillStyle = '#f4f1ff';
        nuvem(c, x, y, w);
        break;
      }
      case 'galho': {
        const gg = c.createLinearGradient(0, y, 0, y + 18);
        gg.addColorStop(0, '#8a6a52'); gg.addColorStop(1, '#4f3a2e');
        c.fillStyle = gg; arredondado(c, x, y, w, 18, 9); c.fill();
        c.strokeStyle = 'rgba(30,20,15,0.45)'; c.lineWidth = 1.2;
        for (let i = 0; i < w / 18; i++) { c.beginPath(); c.moveTo(x + 8 + i * 18, y + 5); c.quadraticCurveTo(x + 16 + i * 18, y + 9, x + 12 + i * 18, y + 14); c.stroke(); }
        c.fillStyle = '#5d4536'; c.beginPath(); c.ellipse(x + w - 4, y + 9, 5, 8, 0, 0, TAU); c.fill();
        c.fillStyle = '#a5876c'; c.beginPath(); c.ellipse(x + w - 4, y + 9, 3, 5.5, 0, 0, TAU); c.fill();
        c.fillStyle = Arte.PALETAS[tema].grama;
        arredondado(c, x + 6, y - 3, w - 12, 7, 4); c.fill();
        break;
      }
      default: {
        c.fillStyle = Arte.PALETAS[tema].terra;
        arredondado(c, x, y, w, 24, 10); c.fill();
        c.fillStyle = Arte.PALETAS[tema].grama;
        arredondado(c, x, y - 4, w, 12, 6); c.fill();
      }
    }
    c.restore();
  };

  function nuvem(c, x, y, w) {
    c.beginPath();
    const n = Math.max(3, Math.round(w / 40));
    for (let i = 0; i < n; i++) {
      const cx = x + 20 + (w - 40) * (i / (n - 1));
      const r = 22 + (i % 2) * 10;
      c.moveTo(cx + r, y + 10); c.arc(cx, y + 10, r, 0, TAU);
    }
    c.rect(x + 10, y + 8, w - 20, 22);
    c.fill();
  }

  function estrela(c, x, y, r, cor, rot) {
    c.fillStyle = cor; c.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = rot + i * Math.PI / 5 - Math.PI / 2;
      const rr = i % 2 === 0 ? r : r * 0.45;
      c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    c.closePath(); c.fill();
  }
  Arte.estrela = estrela;

  // ---------- Água ----------
  Arte.agua = function (c, camx, nivel, t, tema) {
    const y = nivel;
    const g = c.createLinearGradient(0, y, 0, 760);
    if (tema === 'crepusculo') { g.addColorStop(0, 'rgba(120,140,230,0.85)'); g.addColorStop(1, 'rgba(60,60,150,0.95)'); }
    else { g.addColorStop(0, 'rgba(140,190,230,0.85)'); g.addColorStop(1, 'rgba(80,110,180,0.95)'); }
    c.fillStyle = g;
    c.beginPath(); c.moveTo(0, 780);
    for (let sx = 0; sx <= 1280; sx += 10) c.lineTo(sx, y + Math.sin((sx + camx) * 0.03 + t * 2) * 4);
    c.lineTo(1280, 780); c.closePath(); c.fill();
    // brilhos de estrela refletidos
    for (let i = 0; i < 40; i++) {
      const sx = ((hash(i) * 2000 - camx * 1) % 1300 + 1300) % 1300;
      const sy = y + 14 + hash(i + 4) * 60;
      const a = Math.max(0, Math.sin(t * 2 + i * 1.7));
      c.globalAlpha = a * 0.9; c.fillStyle = '#fff6d0';
      c.fillRect(sx - 8, sy, 16, 2); c.fillRect(sx - 1, sy - 3, 2, 8);
    }
    c.globalAlpha = 1;
  };

  // ---------- Flores mágicas ----------
  function petala(c, cx, cy, comp, larg, ang, corA, corB) {
    c.save(); c.translate(cx, cy); c.rotate(ang);
    const g = c.createLinearGradient(0, 0, comp, 0);
    g.addColorStop(0, corB); g.addColorStop(0.7, corA); g.addColorStop(1, Arte.clarear ? corA : corA);
    c.fillStyle = g;
    c.beginPath(); c.moveTo(0, 0);
    c.bezierCurveTo(comp * 0.3, -larg, comp * 0.95, -larg * 0.9, comp, 0);
    c.bezierCurveTo(comp * 0.95, larg * 0.9, comp * 0.3, larg, 0, 0);
    c.fill();
    c.strokeStyle = 'rgba(160,70,110,0.25)'; c.lineWidth = 1;
    c.beginPath(); c.moveTo(comp * 0.15, 0); c.lineTo(comp * 0.8, 0); c.stroke();
    c.restore();
  }
  Arte.flor = function (c, f, t) {
    const prog = f.prog; // 0 fechada .. 1 aberta
    const altura = 56 + (f.cresce || 0) * prog;
    const balanco = Math.sin(t * 1.5 + f.x * 0.01) * (3 - prog * 2);
    const topoX = f.x + balanco, topoY = f.y - altura;
    const grosso = 7 + (f.cresce ? 4 : 0);
    // caule com luz
    c.lineCap = 'round';
    c.strokeStyle = '#3f8458'; c.lineWidth = grosso;
    c.beginPath(); c.moveTo(f.x, f.y); c.quadraticCurveTo(f.x + balanco * 2 + 10, f.y - altura / 2, topoX, topoY); c.stroke();
    c.strokeStyle = '#7cc790'; c.lineWidth = grosso * 0.35;
    c.beginPath(); c.moveTo(f.x - grosso * 0.2, f.y); c.quadraticCurveTo(f.x + balanco * 2 + 8, f.y - altura / 2, topoX - grosso * 0.2, topoY); c.stroke();
    // folhas grandes
    const fl = (x, y, comp, ang) => {
      c.save(); c.translate(x, y); c.rotate(ang);
      const g = c.createLinearGradient(0, -8, 0, 8); g.addColorStop(0, '#8fd19c'); g.addColorStop(1, '#3f8a5c');
      c.fillStyle = g; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(comp * 0.5, -comp * 0.32, comp, 0); c.quadraticCurveTo(comp * 0.5, comp * 0.32, 0, 0); c.fill();
      c.strokeStyle = 'rgba(30,80,50,0.5)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(2, 0); c.lineTo(comp * 0.9, 0); c.stroke();
      c.restore();
    };
    fl(f.x, f.y - 12, 30, -0.45 + Math.sin(t * 1.3 + f.x) * 0.06);
    fl(f.x, f.y - 26 - altura * 0.2, 26, Math.PI + 0.5 + Math.sin(t * 1.1 + f.x) * 0.06);
    if (prog < 0.05) {
      // botão fechado, sonolento
      Arte.halo(c, topoX, topoY - 16, 40, 'rgba(200,170,255,0.8)', 0.25 + Math.sin(t * 2) * 0.1);
      const g = c.createRadialGradient(topoX - 5, topoY - 26, 2, topoX, topoY - 14, 24);
      g.addColorStop(0, '#d9c8ff'); g.addColorStop(1, '#8a6cc8');
      c.fillStyle = g;
      c.beginPath(); c.moveTo(topoX, topoY - 40); c.bezierCurveTo(topoX + 20, topoY - 26, topoX + 16, topoY - 2, topoX, topoY - 2);
      c.bezierCurveTo(topoX - 16, topoY - 2, topoX - 20, topoY - 26, topoX, topoY - 40); c.fill();
      c.strokeStyle = 'rgba(90,60,150,0.4)'; c.lineWidth = 1.2;
      c.beginPath(); c.moveTo(topoX, topoY - 38); c.quadraticCurveTo(topoX + 6, topoY - 20, topoX, topoY - 4); c.stroke();
      c.fillStyle = '#4f9b6a';
      for (const d of [-1, 1]) { c.beginPath(); c.moveTo(topoX, topoY); c.quadraticCurveTo(topoX + d * 16, topoY - 4, topoX + d * 10, topoY - 18); c.quadraticCurveTo(topoX + d * 6, topoY - 8, topoX, topoY - 6); c.fill(); }
      // carinha dormindo
      c.strokeStyle = '#5a3f8a'; c.lineWidth = 1.5;
      c.beginPath(); c.arc(topoX - 5, topoY - 17, 2.5, 0.2, Math.PI - 0.2); c.stroke();
      c.beginPath(); c.arc(topoX + 5, topoY - 17, 2.5, 0.2, Math.PI - 0.2); c.stroke();
      c.fillStyle = 'rgba(255,255,255,' + (0.5 + Math.sin(t * 2) * 0.3) + ')';
      c.font = 'bold 14px Georgia'; c.fillText('z', topoX + 16, topoY - 34 - (t * 10 % 10));
      return;
    }
    const grande = !!f.cresce;
    const r = (grande ? 60 : 32) * (0.35 + 0.65 * prog);
    Arte.halo(c, topoX, topoY - r * 0.2, r * 2.4, 'rgba(255,220,170,0.9)', 0.45 * prog);
    const giro = t * 0.12;
    const achatar = grande ? 0.4 : 1;  // flores-plataforma são vistas de lado (achatadas)
    c.save(); c.translate(topoX, topoY); c.scale(1, achatar);
    for (let i = 0; i < 8; i++) petala(c, 0, 0, r * 1.05, r * 0.38, i / 8 * TAU + giro, '#ffd0de', '#ff8fb1');
    for (let i = 0; i < 8; i++) petala(c, 0, 0, r * 0.72, r * 0.3, i / 8 * TAU + giro + 0.39, '#fff0f5', '#ffb3c7');
    c.restore();
    const g = c.createRadialGradient(topoX - r * 0.06, topoY - r * 0.06, 1, topoX, topoY, r * 0.28);
    g.addColorStop(0, '#fff1a8'); g.addColorStop(1, '#f2b94a');
    c.fillStyle = g; c.beginPath(); c.ellipse(topoX, topoY, r * 0.26, r * 0.26 * (grande ? 0.6 : 1), 0, 0, TAU); c.fill();
    c.fillStyle = 'rgba(180,110,40,0.6)';
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; c.beginPath(); c.arc(topoX + Math.cos(a) * r * 0.16, topoY + Math.sin(a) * r * 0.16 * (grande ? 0.6 : 1), 1.3, 0, TAU); c.fill(); }
    // carinha feliz
    c.fillStyle = '#6a3a22';
    c.beginPath(); c.arc(topoX - r * 0.08, topoY - 1, 1.8, 0, TAU); c.fill();
    c.beginPath(); c.arc(topoX + r * 0.08, topoY - 1, 1.8, 0, TAU); c.fill();
    c.strokeStyle = '#6a3a22'; c.lineWidth = 1.3;
    c.beginPath(); c.arc(topoX, topoY + 1, 2.6, 0.3, Math.PI - 0.3); c.stroke();
  };

  // ---------- Sementinha ----------
  Arte.semente = function (c, x, y, t, escala, alfa) {
    escala = escala || 1;
    c.save(); c.translate(x, y + Math.sin(t * 3 + x) * 2); c.scale(escala, escala);
    c.globalAlpha = alfa === undefined ? 1 : alfa;
    // broto com duas folhinhas
    c.strokeStyle = '#5d8a45'; c.lineWidth = 2; c.lineCap = 'round';
    c.beginPath(); c.moveTo(0, -15); c.quadraticCurveTo(1, -21, 0, -25); c.stroke();
    const folhinha = (ang) => {
      c.save(); c.translate(0, -24); c.rotate(ang);
      const g = c.createLinearGradient(0, -4, 0, 4); g.addColorStop(0, '#b9d98a'); g.addColorStop(1, '#6f9a4a');
      c.fillStyle = g; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(6, -6, 13, 0); c.quadraticCurveTo(6, 5, 0, 0); c.fill();
      c.strokeStyle = 'rgba(60,90,40,0.6)'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(1, 0); c.lineTo(11, 0); c.stroke();
      c.restore();
    };
    folhinha(-2.6 + Math.sin(t * 2) * 0.12); folhinha(-0.5 - Math.sin(t * 2) * 0.12);
    // corpinho em gota, sombreado como na arte
    const g = c.createRadialGradient(-5, -7, 2, 0, -1, 19);
    g.addColorStop(0, '#fbf0d6'); g.addColorStop(0.7, '#e3cfa6'); g.addColorStop(1, '#c4a77c');
    c.fillStyle = g;
    c.beginPath(); c.moveTo(0, -17); c.bezierCurveTo(15, -11, 17, 12, 0, 12); c.bezierCurveTo(-17, 12, -15, -11, 0, -17); c.fill();
    c.strokeStyle = '#7a6347'; c.lineWidth = 1.2; c.stroke();
    // carinha
    c.fillStyle = '#2e241c';
    c.beginPath(); c.ellipse(-5, 0, 2.3, 2.8, 0, 0, TAU); c.fill();
    c.beginPath(); c.ellipse(5, 0, 2.3, 2.8, 0, 0, TAU); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); circ(c, -4.3, -0.9, 0.8); circ(c, 5.7, -0.9, 0.8); c.fill();
    c.strokeStyle = '#2e241c'; c.lineWidth = 1.2;
    c.beginPath(); c.moveTo(-2, 4); c.quadraticCurveTo(-1, 5.5, 0, 4.3); c.quadraticCurveTo(1, 5.5, 2, 4); c.stroke();
    c.fillStyle = 'rgba(240,140,120,0.45)';
    c.beginPath(); circ(c, -9, 4, 3); circ(c, 9, 4, 3); c.fill();
    c.restore();
  };

  // ---------- Lanterna ----------
  Arte.lanterna = function (c, l, t) {
    const x = l.x, y = l.y;
    c.fillStyle = '#4a3a34'; c.fillRect(x - 4, y - 90, 8, 90);
    c.fillRect(x - 4, y - 92, 26, 5);
    c.strokeStyle = '#4a3a34'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(x + 18, y - 88); c.lineTo(x + 18, y - 78); c.stroke();
    const lx = x + 18, ly = y - 62;
    if (l.acesa > 0) {
      Arte.halo(c, lx, ly, 120 + Math.sin(t * 3) * 6, 'rgba(255,200,110,0.9)', 0.55 * l.acesa);
    }
    c.fillStyle = l.acesa > 0 ? 'rgb(255,' + Math.round(200 + 30 * l.acesa) + ',120)' : '#6a7392';
    arredondado(c, lx - 12, ly - 16, 24, 32, 8); c.fill();
    c.strokeStyle = '#3a2e2a'; c.lineWidth = 3;
    arredondado(c, lx - 12, ly - 16, 24, 32, 8); c.stroke();
    c.beginPath(); c.moveTo(lx, ly - 16); c.lineTo(lx, ly + 16); c.stroke();
    if (l.acesa > 0) { c.fillStyle = '#fff6d6'; c.beginPath(); c.arc(lx, ly, 5 + l.acesa * 3, 0, TAU); c.fill(); }
  };

  // ---------- Marcador de checkpoint (dente-de-leão luminoso) ----------
  Arte.checkpoint = function (c, cp, t) {
    const x = cp.x, y = cp.y;
    c.strokeStyle = '#5d9b6d'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 6, y - 25, x, y - 48); c.stroke();
    if (cp.ativo) Arte.halo(c, x, y - 52, 50, 'rgba(200,255,230,0.9)', 0.5);
    c.fillStyle = cp.ativo ? '#f4fff8' : 'rgba(255,255,255,0.55)';
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * TAU + t * 0.2;
      c.beginPath(); c.arc(x + Math.cos(a) * 12, y - 52 + Math.sin(a) * 12, 3, 0, TAU); c.fill();
    }
    c.beginPath(); c.arc(x, y - 52, 5, 0, TAU); c.fill();
  };

  // ---------- Estrelinha colecionável (fase 4) ----------
  Arte.estrelinha = function (c, x, y, t) {
    const b = Math.sin(t * 3 + x) * 5;
    Arte.halo(c, x, y + b, 60, 'rgba(255,230,140,0.95)', 0.6);
    estrela(c, x, y + b, 22, '#ffe27a', t * 0.8);
    estrela(c, x, y + b, 12, '#fff8dc', t * 0.8);
  };

  // ---------- Objetivos de cada fase ----------
  Arte.objetivo = function (c, o, t, aberto) {
    const x = o.x, y = o.y;
    if (o.tipo === 'arco') {
      // arco de flores
      if (aberto) Arte.halo(c, x, y - 90, 170, 'rgba(255,230,170,0.95)', 0.7 + Math.sin(t * 2) * 0.1);
      c.strokeStyle = '#4f9b6a'; c.lineWidth = 14; c.lineCap = 'round';
      c.beginPath(); c.moveTo(x - 80, y); c.bezierCurveTo(x - 90, y - 170, x + 90, y - 170, x + 80, y); c.stroke();
      for (let i = 0; i <= 10; i++) {
        const u = i / 10;
        const px = x - 80 + (160) * u, py = y - Math.sin(u * Math.PI) * 135;
        const cor = aberto ? ['#ffb3c7', '#fff1a8', '#c9b3ff'][i % 3] : '#9b8bbd';
        c.fillStyle = cor;
        for (let k = 0; k < 5; k++) { const a = k / 5 * TAU + t * (aberto ? 0.5 : 0); c.beginPath(); c.arc(px + Math.cos(a) * 8, py + Math.sin(a) * 8, 6, 0, TAU); c.fill(); }
        c.fillStyle = '#ffd36b'; c.beginPath(); c.arc(px, py, 4, 0, TAU); c.fill();
      }
      if (!aberto) {
        c.strokeStyle = 'rgba(79,155,106,0.85)'; c.lineWidth = 5;
        for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(x + i * 20, y - 120 + Math.abs(i) * 10); c.quadraticCurveTo(x + i * 20 + 12, y - 60, x + i * 20, y); c.stroke(); }
      } else {
        c.fillStyle = 'rgba(255,250,225,0.55)';
        c.beginPath(); c.ellipse(x, y - 60, 60, 60, 0, 0, TAU); c.fill();
      }
    } else if (o.tipo === 'portal') {
      Arte.halo(c, x, y - 90, 150, 'rgba(255,235,160,0.95)', aberto ? 0.7 : 0.25);
      for (let i = 0; i < 26; i++) {
        const a = i / 26 * TAU + t * 0.6;
        const r = 70 + Math.sin(t * 3 + i) * 6;
        const px = x + Math.cos(a) * r * 0.8, py = y - 90 + Math.sin(a) * r;
        Arte.halo(c, px, py, 14, 'rgba(255,240,150,1)', aberto ? 0.9 : 0.4);
        c.fillStyle = '#fffbe0'; c.beginPath(); c.arc(px, py, 3, 0, TAU); c.fill();
      }
    } else if (o.tipo === 'arvore') {
      c.fillStyle = '#3c2f3a';
      c.beginPath(); c.moveTo(x - 90, y); c.quadraticCurveTo(x - 50, y - 120, x - 70, y - 260); c.lineTo(x + 70, y - 260); c.quadraticCurveTo(x + 50, y - 120, x + 90, y); c.fill();
      c.fillStyle = '#1f3a36';
      c.beginPath(); circ(c, x, y - 320, 150); circ(c, x - 130, y - 260, 90); circ(c, x + 130, y - 260, 90); c.fill();
      if (aberto) Arte.halo(c, x, y - 70, 160, 'rgba(255,220,140,0.95)', 0.8);
      c.fillStyle = aberto ? '#ffe6a6' : '#1a1622';
      c.beginPath(); c.ellipse(x, y - 60, 38, 60, 0, 0, TAU); c.fill();
      for (let i = 0; i < 6; i++) {
        const px = x - 150 + i * 60, py = y - 330 + Math.sin(i * 2) * 60;
        Arte.halo(c, px, py, 20, aberto ? 'rgba(160,255,230,1)' : 'rgba(100,140,140,1)', 0.6);
      }
    } else if (o.tipo === 'casa') {
      // casinha aconchegante com a janela do quarto da Lua
      c.fillStyle = '#e8d6c0';
      c.fillRect(x - 110, y - 170, 220, 170);
      c.fillStyle = '#9a6a8a';
      c.beginPath(); c.moveTo(x - 135, y - 165); c.lineTo(x, y - 280); c.lineTo(x + 135, y - 165); c.closePath(); c.fill();
      c.fillStyle = '#7a4f6e'; c.fillRect(x + 50, y - 270, 26, 60);
      // fumacinha
      for (let i = 0; i < 4; i++) {
        c.fillStyle = 'rgba(240,235,255,' + (0.5 - i * 0.1) + ')';
        c.beginPath(); c.arc(x + 63 + Math.sin(t + i) * 8, y - 290 - i * 22 - (t * 10 % 22), 10 + i * 3, 0, TAU); c.fill();
      }
      Arte.halo(c, x, y - 95, 140, 'rgba(255,210,120,0.95)', 0.75 + Math.sin(t * 2) * 0.1);
      c.fillStyle = '#ffd98a'; arredondado(c, x - 40, y - 140, 80, 80, 40); c.fill();
      c.strokeStyle = '#7a4f6e'; c.lineWidth = 5;
      c.beginPath(); c.moveTo(x, y - 140); c.lineTo(x, y - 60); c.moveTo(x - 40, y - 100); c.lineTo(x + 40, y - 100); c.stroke();
      estrela(c, x - 20, y - 120, 7, '#fff8dc', 0);
    }
  };

  // ---------- Presentes ----------
  Arte.presente = function (c, tipo, x, y, t, s) {
    s = s || 1;
    c.save(); c.translate(x, y); c.scale(s, s);
    if (tipo === 'luzinha') {
      Arte.halo(c, 0, 0, 150, 'rgba(255,240,160,1)', 0.8);
      c.fillStyle = '#fff6c8'; c.beginPath(); c.arc(0, 0, 38, 0, TAU); c.fill();
      c.fillStyle = '#ffffff'; c.beginPath(); c.arc(-10, -10, 12, 0, TAU); c.fill();
    } else if (tipo === 'coroa') {
      Arte.halo(c, 0, 0, 150, 'rgba(255,210,230,1)', 0.6);
      c.strokeStyle = '#5d9b6d'; c.lineWidth = 10;
      c.beginPath(); c.ellipse(0, 0, 70, 26, 0, 0, TAU); c.stroke();
      const cores = ['#ffb3c7', '#fff1a8', '#c9b3ff', '#ffffff', '#ffc9a8'];
      for (let i = 0; i < 12; i++) {
        const a = i / 12 * TAU;
        const px = Math.cos(a) * 70, py = Math.sin(a) * 26;
        c.fillStyle = cores[i % 5];
        for (let k = 0; k < 5; k++) { const b = k / 5 * TAU + t; c.beginPath(); c.arc(px + Math.cos(b) * 9, py + Math.sin(b) * 9, 7, 0, TAU); c.fill(); }
        c.fillStyle = '#ffd36b'; c.beginPath(); c.arc(px, py, 5, 0, TAU); c.fill();
      }
    } else if (tipo === 'estrela') {
      Arte.halo(c, 0, 0, 170, 'rgba(255,225,120,1)', 0.85);
      estrela(c, 0, 0, 70, '#ffd65a', Math.sin(t) * 0.2);
      estrela(c, 0, 0, 44, '#fff3b8', Math.sin(t) * 0.2);
    } else if (tipo === 'abraco') {
      Arte.luaSorridente(c, 0, 0, 70, t);
    }
    c.restore();
  };

  // ---------- Coraçãozinho ----------
  Arte.coracao = function (c, x, y, r, cor) {
    c.fillStyle = cor || '#ff8fb1';
    c.beginPath();
    c.moveTo(x, y + r * 0.9);
    c.bezierCurveTo(x - r * 1.6, y - r * 0.2, x - r * 0.6, y - r * 1.3, x, y - r * 0.4);
    c.bezierCurveTo(x + r * 0.6, y - r * 1.3, x + r * 1.6, y - r * 0.2, x, y + r * 0.9);
    c.fill();
  };

  // ---------- Balão de pensamento com ícone ----------
  Arte.balao = function (c, x, y, icone, t, alfa) {
    c.save(); c.globalAlpha = alfa === undefined ? 1 : alfa;
    const b = Math.sin(t * 3) * 3;
    c.fillStyle = 'rgba(255,255,255,0.92)';
    c.beginPath(); c.arc(x, y + b, 26, 0, TAU); c.fill();
    c.beginPath(); circ(c, x - 12, y + 30 + b, 6); circ(c, x - 18, y + 42 + b, 3.5); c.fill();
    c.font = '28px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = '#333';
    c.fillText(icone, x, y + b + 1);
    c.restore();
  };

  window.Arte = Arte;
})();
