// Lua e o Jardim dos Sonhos — som e música (tudo gerado com Web Audio, sem arquivos)
(function () {
  const A = {};
  let ctx = null, mestre, musicaGain, sfxGain, eco;
  let mudo = localStorage.getItem('luaJardim.mudo') === '1';
  let musicaAtual = null, proximoTempo = 0, passo = 0, timer = null;

  // Escalas pentatônicas maiores (sem notas "tristes"), em semitons
  const PENTA = [0, 2, 4, 7, 9];
  const TEMAS = {
    titulo:     { raiz: 60, bpm: 66, acordes: [0, 5, 3, 4], brilho: 0.9 },
    mapa:       { raiz: 62, bpm: 72, acordes: [0, 3, 5, 4], brilho: 0.8 },
    aurora:     { raiz: 65, bpm: 84, acordes: [0, 4, 5, 3], brilho: 1.0 },
    crepusculo: { raiz: 62, bpm: 76, acordes: [0, 5, 3, 4], brilho: 0.85 },
    noite:      { raiz: 57, bpm: 64, acordes: [0, 3, 0, 4], brilho: 0.6 },
    ceu:        { raiz: 67, bpm: 70, acordes: [0, 5, 3, 4], brilho: 0.9 },
    final:      { raiz: 60, bpm: 60, acordes: [0, 5, 3, 4], brilho: 1.0 },
  };
  // graus da escala maior (para acordes)
  const MAIOR = [0, 2, 4, 5, 7, 9, 11];

  const hz = m => 440 * Math.pow(2, (m - 69) / 12);

  A.iniciar = function () {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    mestre = ctx.createGain(); mestre.gain.value = mudo ? 0 : 0.8; mestre.connect(ctx.destination);
    musicaGain = ctx.createGain(); musicaGain.gain.value = 0.45; musicaGain.connect(mestre);
    sfxGain = ctx.createGain(); sfxGain.gain.value = 0.7; sfxGain.connect(mestre);
    // eco suave (delay com realimentação) para dar um ar de caixinha de música
    eco = ctx.createDelay(1.0); eco.delayTime.value = 0.36;
    const fb = ctx.createGain(); fb.gain.value = 0.38;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2200;
    const ecoOut = ctx.createGain(); ecoOut.gain.value = 0.5;
    eco.connect(lp); lp.connect(fb); fb.connect(eco); lp.connect(ecoOut); ecoOut.connect(mestre);
    timer = setInterval(agendar, 40);
  };

  A.mudo = () => mudo;
  A.alternarMudo = function () {
    mudo = !mudo;
    localStorage.setItem('luaJardim.mudo', mudo ? '1' : '0');
    if (mestre) mestre.gain.setTargetAtTime(mudo ? 0 : 0.8, ctx.currentTime, 0.05);
  };

  function sino(freq, t, dur, vol, destino, tipo) {
    const o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain();
    o.type = tipo || 'sine'; o.frequency.value = freq;
    o2.type = 'sine'; o2.frequency.value = freq * 2.01;
    const g2 = ctx.createGain(); g2.gain.value = 0.18;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); o2.connect(g2); g2.connect(g);
    g.connect(destino); g.connect(eco);
    o.start(t); o2.start(t); o.stop(t + dur + 0.05); o2.stop(t + dur + 0.05);
  }

  function pad(freq, t, dur, vol) {
    const g = ctx.createGain(), f = ctx.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = 900;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + dur * 0.35);
    g.gain.linearRampToValueAtTime(0.0001, t + dur);
    [-6, 6].forEach(d => {
      const o = ctx.createOscillator(); o.type = 'triangle';
      o.frequency.value = freq; o.detune.value = d;
      o.connect(f); o.start(t); o.stop(t + dur + 0.1);
    });
    f.connect(g); g.connect(musicaGain);
  }

  // Sequenciador gerativo: cada fase tem seu tom e andamento.
  function agendar() {
    if (!ctx || !musicaAtual) return;
    const tema = TEMAS[musicaAtual];
    const colcheia = 60 / tema.bpm / 2;
    while (proximoTempo < ctx.currentTime + 0.2) {
      const t = proximoTempo;
      const compasso = Math.floor(passo / 8);
      const grau = tema.acordes[compasso % tema.acordes.length];
      const raizAcorde = tema.raiz + MAIOR[grau % 7];
      const posNoCompasso = passo % 8;
      if (posNoCompasso === 0) {
        // acorde de fundo + baixo
        pad(hz(raizAcorde - 12), t, colcheia * 8.4, 0.05);
        pad(hz(raizAcorde - 12 + 7), t, colcheia * 8.4, 0.035);
        sino(hz(raizAcorde - 24), t, colcheia * 7, 0.12, musicaGain, 'sine');
      }
      // melodia de caixinha de música (pentatônica: sempre soa bonito)
      const chance = posNoCompasso % 2 === 0 ? 0.75 : 0.3 * tema.brilho;
      if (Math.random() < chance) {
        const oit = Math.random() < 0.3 ? 12 : 0;
        const nota = tema.raiz + PENTA[(Math.floor(Math.random() * 5) + grau) % 5] + oit;
        sino(hz(nota), t, 1.6, 0.09 * tema.brilho, musicaGain, 'triangle');
      }
      proximoTempo += colcheia;
      passo++;
    }
  }

  A.musica = function (nome) {
    if (musicaAtual === nome) return;
    musicaAtual = nome;
    passo = 0;
    if (ctx) proximoTempo = ctx.currentTime + 0.1;
  };

  // ---------- efeitos sonoros ----------
  function arpejo(notas, intervalo, vol, dur) {
    if (!ctx) return;
    const t = ctx.currentTime;
    notas.forEach((n, i) => sino(hz(n), t + i * intervalo, dur || 0.9, vol, sfxGain, 'sine'));
  }
  function varredura(f0, f1, dur, vol, tipo) {
    if (!ctx) return;
    const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = tipo || 'sine';
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(sfxGain); o.start(t); o.stop(t + dur + 0.02);
  }

  A.sfx = function (nome) {
    if (!ctx || mudo) return;
    switch (nome) {
      case 'pulo': varredura(330, 660, 0.18, 0.12, 'triangle'); break;
      case 'flutua': arpejo([96, 100], 0.05, 0.025, 0.5); break;
      case 'pousar': varredura(220, 140, 0.08, 0.06, 'sine'); break;
      case 'coletar': arpejo([84, 88, 91, 96], 0.07, 0.11, 0.8); break;
      case 'florir': arpejo([72, 76, 79, 84, 88], 0.08, 0.1, 1.2); break;
      case 'acordar': arpejo([67, 72, 76, 79], 0.12, 0.1, 1.0); break;
      case 'lanterna': arpejo([64, 71, 76, 83], 0.06, 0.1, 1.5); break;
      case 'estrela': arpejo([88, 91, 96, 100], 0.05, 0.09, 1.0); break;
      case 'volta': arpejo([79, 76, 72, 76, 84], 0.07, 0.07, 0.7); break;
      case 'checkpoint': arpejo([79, 84], 0.09, 0.07, 0.8); break;
      case 'trava': arpejo([67, 64], 0.12, 0.06, 0.6); break;
      case 'menu': arpejo([79], 0, 0.08, 0.5); break;
      case 'confirma': arpejo([72, 79, 84], 0.06, 0.1, 0.8); break;
      case 'presente': arpejo([72, 76, 79, 84, 79, 84, 88, 91, 96], 0.11, 0.1, 1.6); break;
      case 'aparece': arpejo([76, 81, 83, 88], 0.09, 0.08, 1.0); break;
    }
  };

  window.Som = A;
})();
