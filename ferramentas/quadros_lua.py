#!/usr/bin/env python3
"""Recorta a folha da Lua andando (assets/sprites/Lua/Lua andando.png) em quadros
alinhados, com fundo transparente, e gera jogo/img/lua_quadros.png + jogo/js/quadros.js.
Uso: python3 ferramentas/quadros_lua.py   (precisa de pillow, numpy, scipy)
"""
import json
import os

import numpy as np
from PIL import Image
from scipy import ndimage as ndi

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FOLHAS = {
    # nome: (arquivo, número de quadros)
    'lua_anda': ('assets/sprites/Lua/Lua andando.png', 8),
    'lua_parada': ('assets/sprites/Lua/Lua parada.png', 4),
}
ALTURA = 300  # altura de cada quadro no jogo (pixels da imagem)


def tirar_fundo(rgb):
    """Fundo branco -> transparente (só o branco ligado à borda e buraquinhos brancos)."""
    a = rgb.astype(float)
    branco = a.min(-1)
    perto = branco > 228
    lab, n = ndi.label(perto)
    borda = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    fundo = np.isin(lab, list(borda))
    # buraquinhos brancos fechados (entre os cachos), bem brancos
    tam = ndi.sum(np.ones_like(lab), lab, index=np.arange(n + 1))
    buraco = (branco > 240) & ~fundo & (tam[lab] > 12)
    fundo |= buraco
    # borda suave: transição de 1-2 px
    dist = ndi.distance_transform_edt(~fundo)
    alfa = np.clip(dist / 1.6, 0, 1)
    # tira o halo branco da borda (desmistura do branco)
    k = alfa[..., None]
    cor = np.where(k > 0.05, (a - 255 * (1 - k)) / np.maximum(k, 0.05), a)
    return np.dstack([np.clip(cor, 0, 255), alfa * 255]).astype(np.uint8)


def separar(rgba, n):
    col = (rgba[..., 3] > 30).sum(0)
    tem = col > 2
    segs, i, w = [], 0, len(col)
    while i < w:
        if tem[i]:
            j = i
            while j < w and tem[j]:
                j += 1
            segs.append([i, j])
            i = j
        else:
            i += 1
    # junta pedacinhos até ter n quadros
    while len(segs) > n:
        gaps = [segs[k + 1][0] - segs[k][1] for k in range(len(segs) - 1)]
        k = int(np.argmin(gaps))
        segs[k] = [segs[k][0], segs[k + 1][1]]
        del segs[k + 1]
    return segs


def main():
    meta = {}
    for nome, (arq, n) in FOLHAS.items():
        im = Image.open(os.path.join(RAIZ, arq))
        if im.mode == 'RGBA' and np.array(im)[..., 3].min() < 10:
            # a arte já vem com fundo transparente: só firma a transparência
            rgba = np.array(im).copy()
            a = rgba[..., 3].astype(float)
            rgba[..., 3] = np.clip((a - 12) / (235 - 12) * 255, 0, 255).astype(np.uint8)
        else:
            rgba = tirar_fundo(np.array(im.convert('RGB')))
        quadros = []
        for x0, x1 in separar(rgba, n):
            q = rgba[:, x0:x1]
            lab, m = ndi.label(q[..., 3] > 20)
            if m > 1:  # só o maior pedaço (tira sujeirinhas)
                tam = ndi.sum(np.ones_like(lab), lab, index=np.arange(1, m + 1))
                q = q.copy()
                manter = np.isin(lab, 1 + np.nonzero(tam > tam.max() * 0.02)[0])
                q[..., 3] = np.where(manter, q[..., 3], 0)
            ys, xs = np.nonzero(q[..., 3] > 20)
            y0, y1 = ys.min(), ys.max() + 1
            # âncora horizontal: centro da cabeça (parte de cima), assim a cabeça não pula
            topo = ys < y0 + (y1 - y0) * 0.35
            cx = xs[topo].mean()
            quadros.append((q, x0, y0, y1, cx))
        alt = max(y1 - y0 for _, _, y0, y1, _ in quadros)
        base = max(y1 for _, _, _, y1, _ in quadros)
        esq = max(cx - (q[..., 3] > 20).any(0).argmax() for q, _, _, _, cx in quadros)
        dir_ = max(np.nonzero((q[..., 3] > 20).any(0))[0].max() - cx for q, _, _, _, cx in quadros)
        topo = min(y0 for _, _, y0, _, _ in quadros)
        W, H = int(esq + dir_ + 8), int(base - topo + 4)
        s = ALTURA / H
        fw, fh = int(round(W * s)), ALTURA
        folha = Image.new('RGBA', (fw * len(quadros), fh))
        for i, (q, x0, y0, y1, cx) in enumerate(quadros):
            tela = Image.new('RGBA', (W, H))
            tela.alpha_composite(Image.fromarray(q), (int(round(esq + 4 - cx)), int(-topo)))
            folha.alpha_composite(tela.resize((fw, fh), Image.LANCZOS), (i * fw, 0))
        destino = os.path.join(RAIZ, 'jogo', 'img', nome + '.png')
        folha.save(destino, optimize=True)
        # pés: linha de base (com 4px de folga embaixo) e x da cabeça
        meta[nome] = {'n': len(quadros), 'w': fw, 'h': fh, 'pesY': round((base - topo) * s, 1), 'cx': round((esq + 4) * s, 1)}
        print(nome, len(quadros), 'quadros', fw, 'x', fh)
    with open(os.path.join(RAIZ, 'jogo', 'js', 'quadros.js'), 'w', encoding='utf-8') as f:
        f.write('// Gerado por ferramentas/quadros_lua.py — quadros desenhados da Lua\n')
        f.write('window.QUADROS = ' + json.dumps(meta) + ';\n')


if __name__ == '__main__':
    main()
