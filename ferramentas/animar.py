#!/usr/bin/env python3
"""Gera as animações dos personagens a partir das artes recortadas.

Cada personagem recebe "pontos de controle" (pés, joelhos, mãos, asas, cauda...).
Para cada quadro, os pontos se movem e a imagem é deformada por partes
(transformação afim por triângulos), criando quadros de animação.

Uso:  python3 ferramentas/animar.py
Saída: jogo/img/anim/<personagem>.png (folha de quadros) + jogo/js/anim.js (dados)
Requer: pillow, numpy, scikit-image, scipy
"""
import json, math, os
import numpy as np
from PIL import Image
from skimage.transform import PiecewiseAffineTransform, warp

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMG = os.path.join(RAIZ, 'jogo', 'img')
SAIDA = os.path.join(IMG, 'anim')
os.makedirs(SAIDA, exist_ok=True)

TAU = math.pi * 2
sin, cos = math.sin, math.cos
pos = lambda v: max(0.0, v)


def deformar(img, pts, movs, pad):
    """img RGBA float (H,W,4) já com margem; pts Nx2 (x,y); movs Nx2 deslocamentos."""
    h, w = img.shape[:2]
    borda = []
    for i in range(7):
        t = i / 6
        borda += [(t * (w - 1), 0), (t * (w - 1), h - 1), (0, t * (h - 1)), (w - 1, t * (h - 1))]
    src = np.array(list(pts) + borda, float)
    dst = np.array([(p[0] + m[0], p[1] + m[1]) for p, m in zip(pts, movs)] + borda, float)
    # mapeia saída -> entrada
    if hasattr(PiecewiseAffineTransform, 'from_estimate'):
        t = PiecewiseAffineTransform.from_estimate(dst, src)
    else:
        t = PiecewiseAffineTransform(); t.estimate(dst, src)
    pre = img.copy()
    pre[..., :3] *= pre[..., 3:4]  # pré-multiplica alfa para bordas limpas
    out = warp(pre, t, output_shape=(h, w), order=1, mode='constant', cval=0)
    a = out[..., 3:4]
    out[..., :3] = np.where(a > 1e-4, out[..., :3] / np.maximum(a, 1e-4), 0)
    return out


def gerar(nome, arquivo, escala, pad, pontos, anims):
    im = Image.open(os.path.join(IMG, arquivo)).convert('RGBA')
    W0, H0 = im.size
    base = Image.new('RGBA', (W0 + 2 * pad, H0 + 2 * pad), (0, 0, 0, 0))
    base.paste(im, (pad, pad))
    arr = np.asarray(base).astype(float) / 255
    nomes = [p[0] for p in pontos]
    pts = [(p[1] + pad, p[2] + pad) for p in pontos]
    fw, fh = round(base.width * escala), round(base.height * escala)
    meta = {'arquivo': 'anim/' + nome + '.png', 'w': fw, 'h': fh, 'origW': W0, 'origH': H0,
            'pad': pad * escala, 'escala': escala, 'anims': {}}
    quadros = []
    for an, (n, fn) in anims.items():
        meta['anims'][an] = {'ini': len(quadros), 'n': n}
        for k in range(n):
            f = TAU * k / n
            movs = [fn(nm, f) or (0, 0) for nm in nomes]
            q = deformar(arr, pts, movs, pad)
            qi = Image.fromarray((np.clip(q, 0, 1) * 255).astype(np.uint8), 'RGBA')
            quadros.append(qi.resize((fw, fh), Image.LANCZOS))
    folha = Image.new('RGBA', (fw * len(quadros), fh), (0, 0, 0, 0))
    for i, q in enumerate(quadros):
        folha.paste(q, (i * fw, 0))
    folha.save(os.path.join(SAIDA, nome + '.png'), optimize=True)
    print(nome, len(quadros), 'quadros', folha.size)
    return meta


def respirar(topo, meio, forca=1.0, balanco=0.0):
    """animação genérica: a parte de cima sobe e desce, a base fica parada."""
    def fn(n, f):
        s = sin(f)
        if n in topo: return (balanco * s, -3.5 * forca * s)
        if n in meio: return (balanco * 0.5 * s, -1.7 * forca * s)
        return None
    return fn


META = {}

# ------------------------------------------------------------------ Lua
P_LUA = [
    ('cabeca', 85, 90), ('cabelo', 110, 22), ('cabeloD', 205, 160), ('cabeloE', 20, 150),
    ('maoE', 25, 45), ('cotoveloE', 35, 115), ('ombroE', 50, 160),
    ('maoD', 195, 70), ('cotoveloD', 180, 130), ('ombroD', 150, 165),
    ('peito', 100, 190), ('barriga', 100, 235), ('quadrilE', 65, 268), ('quadrilD', 140, 268), ('virilha', 102, 292),
    ('joelhoE', 75, 320), ('peE', 66, 360), ('joelhoD', 150, 320), ('peD', 160, 360),
    ('chaoE', 30, 372), ('chaoD', 215, 372),
]

def lua_andar(n, f):
    s, c = sin(f), cos(f)
    sobe = -4 * abs(c)
    d = {
        'peE': (20 * s, -18 * pos(c)), 'joelhoE': (11 * s, -11 * pos(c) + sobe * 0.5),
        'peD': (-20 * s, -18 * pos(-c)), 'joelhoD': (-11 * s, -11 * pos(-c) + sobe * 0.5),
        'virilha': (0, sobe * 0.6), 'quadrilE': (0, sobe * 0.7), 'quadrilD': (0, sobe * 0.7),
        'barriga': (0, sobe), 'peito': (2 * s, sobe),
        'cabeca': (4 * s, sobe - 1), 'cabelo': (5 * s, sobe), 'cabeloD': (-6 * s, sobe + 2 * c), 'cabeloE': (-4 * s, sobe),
        'maoE': (8 * s, sobe + 6 * c), 'cotoveloE': (4 * s, sobe + 3 * c), 'ombroE': (0, sobe),
        'maoD': (8 * s, sobe - 6 * c), 'cotoveloD': (4 * s, sobe - 3 * c), 'ombroD': (0, sobe),
    }
    return d.get(n)

def lua_parada(n, f):
    s = sin(f)
    d = {
        'peito': (0, -2 * s), 'barriga': (0, -1 * s),
        'cabeca': (2.5 * s, -2.5 * s), 'cabelo': (3 * s, -2.5 * s), 'cabeloD': (-3 * s, -1.5 * s), 'cabeloE': (2 * s, -1.5 * s),
        'maoE': (-5 * s, -3 * cos(f)), 'cotoveloE': (-2.5 * s, -1.5 * s), 'ombroE': (0, -1.5 * s),
        'maoD': (5 * s, -3 * cos(f)), 'cotoveloD': (2.5 * s, -1.5 * s), 'ombroD': (0, -1.5 * s),
    }
    return d.get(n)

def lua_pulo(n, f):
    d = {
        'peE': (8, -26), 'joelhoE': (2, -16), 'peD': (-8, -26), 'joelhoD': (-2, -16), 'virilha': (0, -6),
        'maoE': (-6, -10), 'cotoveloE': (-3, -6), 'maoD': (6, -10), 'cotoveloD': (3, -6),
        'cabelo': (0, 4), 'cabeloD': (4, 8), 'cabeloE': (-4, 8), 'chaoE': (0, 0),
    }
    return d.get(n)

def lua_flutua(n, f):
    s, c = sin(f), cos(f)
    d = {
        'peE': (6 * s, -6 + 3 * c), 'joelhoE': (3 * s, -3), 'peD': (-6 * s, -6 - 3 * c), 'joelhoD': (-3 * s, -3),
        'maoE': (-10 - 6 * c, 10 * s), 'cotoveloE': (-5 - 3 * c, 5 * s),
        'maoD': (10 + 6 * c, 10 * s), 'cotoveloD': (5 + 3 * c, 5 * s),
        'cabelo': (2 * s, -6), 'cabeloD': (6, -10 + 3 * s), 'cabeloE': (-6, -10 - 3 * s), 'cabeca': (2 * s, 0),
    }
    return d.get(n)

def lua_cai(n, f):
    d = {
        'peE': (-6, 4), 'peD': (6, 4), 'maoE': (-14, 14), 'cotoveloE': (-6, 6), 'maoD': (14, 14), 'cotoveloD': (6, 6),
        'cabelo': (0, -8), 'cabeloD': (6, -12), 'cabeloE': (-6, -12),
    }
    return d.get(n)

META['lua'] = gerar('lua', 'lua_pe.png', 0.7, 30, P_LUA, {
    'parada': (8, lua_parada), 'anda': (8, lua_andar), 'pulo': (1, lua_pulo), 'flutua': (6, lua_flutua), 'cai': (1, lua_cai)})

# Lua apontando (magia): o braço que aponta balança, a cabeça acompanha
P_APONTA = [('dedo', 25, 8), ('mao', 40, 40), ('cotovelo', 60, 110), ('cabeca', 120, 110), ('cabelo', 140, 40),
            ('corpo', 120, 200), ('joelho', 110, 270), ('pe', 170, 285), ('base', 60, 295), ('cabeloD', 205, 140)]
def aponta(n, f):
    s = sin(f)
    d = {'dedo': (6 * s, -6 * abs(s)), 'mao': (5 * s, -4 * abs(s)), 'cotovelo': (2 * s, -1),
         'cabeca': (1.5 * s, -2 * abs(s)), 'cabelo': (2 * s, -2 * abs(s)), 'cabeloD': (-2 * s, 0)}
    return d.get(n)
META['lua_aponta'] = gerar('lua_aponta', 'lua_aponta.png', 0.7, 24, P_APONTA, {'aponta': (6, aponta)})

# Lua dormindo e abraçando a lua (final)
META['lua_dorme'] = gerar('lua_dorme', 'lua_dorme.png', 0.7, 16,
    [('topo', 150, 40), ('costas', 230, 70), ('cabeca', 110, 90), ('meio', 160, 120), ('base', 150, 190), ('baseE', 20, 185), ('baseD', 290, 185)],
    {'dorme': (8, respirar(['topo', 'costas'], ['cabeca', 'meio'], 1.0))})
META['lua_abraco'] = gerar('lua_abraco', 'lua_abraco.png', 0.8, 20,
    [('cabelo', 130, 20), ('cabeloD', 240, 140), ('cabeca', 130, 110), ('lua', 70, 200), ('corpo', 170, 230), ('base', 130, 345), ('baseE', 30, 345), ('baseD', 240, 345)],
    {'abraco': (10, lambda n, f: {'cabelo': (3 * sin(f), -3 * sin(f)), 'cabeloD': (-3 * sin(f), -2 * sin(f)), 'cabeca': (2.5 * sin(f), -3 * sin(f)),
                                  'lua': (0, -2.5 * sin(f)), 'corpo': (0, -1.5 * sin(f))}.get(n))})

# ------------------------------------------------------------------ Faísca
P_FAISCA = [
    ('antE', 38, 20), ('antD', 145, 18), ('cabeca', 85, 70), ('maoE', 8, 82), ('maoD', 180, 85),
    ('asaRaiz', 160, 110), ('asaPonta', 216, 150), ('asaBaixo', 180, 192), ('asaMeio', 195, 165),
    ('corpo', 90, 150), ('barriga', 90, 185), ('peE', 75, 212), ('peD', 148, 202), ('lado', 30, 150),
]
def faisca_voa(n, f):
    s, c = sin(f), cos(f)
    d = {
        'asaPonta': (-6 * abs(s), -34 * s), 'asaMeio': (-3 * abs(s), -20 * s), 'asaBaixo': (-2, -16 * s),
        'antE': (-5 * c, 3 * s), 'antD': (5 * c, 3 * s),
        'maoE': (-3 * c, -9 * s), 'maoD': (3 * c, -9 * s),
        'peE': (3 * s, 3 * c), 'peD': (-3 * s, 3 * c), 'barriga': (0, 1.5 * c),
    }
    return d.get(n)
META['faisca'] = gerar('faisca', 'faisca_voa.png', 0.75, 30, P_FAISCA, {'voa': (6, faisca_voa)})

# ------------------------------------------------------------------ Mosgo
P_MOSGO = [
    ('casco', 170, 30), ('cascoT', 60, 110), ('cascoF', 250, 60), ('meio', 170, 150), ('corpo', 250, 210),
    ('cabeca', 305, 100), ('nariz', 365, 115), ('queixo', 300, 175),
    ('maoBengala', 350, 215), ('bengala', 345, 305), ('peT', 80, 296), ('peM', 190, 298), ('peF', 270, 300),
    ('cauda', 18, 245), ('chaoE', 5, 312), ('chaoD', 375, 312),
]
def mosgo_anda(n, f):
    s, c = sin(f), cos(f)
    d = {
        'peT': (11 * s, -9 * pos(c)), 'peM': (-11 * s, -9 * pos(-c)), 'peF': (11 * s, -9 * pos(c)),
        'bengala': (12 * s, -7 * pos(-c)), 'maoBengala': (7 * s, -3 * pos(-c)),
        'cabeca': (3 * c, -4 * abs(s)), 'nariz': (3 * c, -4 * abs(s) + 2 * s), 'queixo': (2 * c, -3 * abs(s)),
        'casco': (2 * s, -4 * abs(c)), 'cascoT': (2 * s, -3 * abs(c)), 'cascoF': (2 * s, -3 * abs(c)),
        'cauda': (4 * s, 2 * c), 'corpo': (0, -2 * abs(c)), 'meio': (0, -2 * abs(c)),
    }
    return d.get(n)
META['mosgo'] = gerar('mosgo', 'mosgo_anda.png', 0.8, 26, P_MOSGO, {'anda': (8, mosgo_anda)})

META['mosgo_feliz'] = gerar('mosgo_feliz', 'mosgo_feliz.png', 0.8, 20,
    [('casco', 170, 20), ('cascoT', 50, 120), ('cabeca', 290, 70), ('boca', 320, 110), ('meio', 170, 150), ('corpo', 250, 200),
     ('baseE', 20, 285), ('baseD', 360, 285), ('peF', 280, 280), ('peT', 90, 280)],
    {'feliz': (6, lambda n, f: {'cabeca': (2 * sin(f), -7 * abs(sin(f))), 'boca': (2 * sin(f), -5 * abs(sin(f))),
                                'casco': (0, -3 * abs(sin(f))), 'cascoT': (0, -2 * abs(sin(f))), 'corpo': (0, -2 * abs(sin(f)))}.get(n))})

META['mosgo_dorme'] = gerar('mosgo_dorme', 'mosgo_dorme.png', 0.8, 20,
    [('casco', 200, 25), ('cascoT', 60, 120), ('cascoF', 320, 120), ('meio', 200, 160), ('cabeca', 290, 220),
     ('baseE', 20, 290), ('baseD', 390, 290), ('base', 200, 290)],
    {'dorme': (8, respirar(['casco', 'cascoT', 'cascoF'], ['meio'], 1.6))})

# ------------------------------------------------------------------ Triluz
P_TRILUZ_C = [
    ('orelhaE', 25, 12), ('orelhaD', 100, 22), ('cabeca', 42, 70), ('focinho', 5, 75),
    ('pataF', 14, 138), ('peito', 60, 110), ('barriga', 110, 115), ('pataT', 132, 142), ('coxa', 150, 105),
    ('dorso', 120, 80), ('caudaMeio', 225, 85), ('caudaPonta', 292, 108), ('caudaBaixo', 230, 125),
]
def triluz_corre(n, f):
    s, c = sin(f), cos(f)
    d = {
        'pataF': (-12 * c, -9 * pos(s)), 'pataT': (13 * c, -9 * pos(-s)), 'coxa': (4 * c, -2 * s),
        'peito': (-2 * c, -3 * s), 'cabeca': (0, -5 * s), 'focinho': (0, -5 * s),
        'orelhaE': (3 * c, -5 * s), 'orelhaD': (4 * c, -5 * s), 'dorso': (0, -4 * s), 'barriga': (0, -3 * s),
        'caudaMeio': (0, -8 * c), 'caudaPonta': (-3, -14 * c), 'caudaBaixo': (0, -6 * c),
    }
    return d.get(n)
META['triluz'] = gerar('triluz', 'triluz_corre.png', 0.8, 26, P_TRILUZ_C, {'corre': (6, triluz_corre)})

P_TRILUZ_S = [
    ('orelhaE', 62, 6), ('orelhaD', 150, 28), ('cabeca', 85, 90), ('focinho', 40, 105), ('peito', 90, 160),
    ('corpo', 140, 175), ('cauda', 205, 190), ('caudaPonta', 210, 215), ('baseE', 40, 225), ('baseD', 150, 225), ('costas', 180, 140),
]
def triluz_senta(n, f):
    s = sin(f)
    d = {
        'cauda': (9 * s, -5 * abs(s)), 'caudaPonta': (12 * s, -3 * abs(s)),
        'cabeca': (2.5 * sin(f / 1), -1.5 * abs(s)), 'focinho': (2.5 * s, -1.5 * abs(s)),
        'orelhaE': (3 * s, -2 * abs(s)), 'orelhaD': (4 * s, -1 * abs(s) + 2 * pos(sin(2 * f))),
        'peito': (0, -1.5 * s),
    }
    return d.get(n)
META['triluz_senta'] = gerar('triluz_senta', 'triluz_senta.png', 0.85, 24, P_TRILUZ_S, {'senta': (8, triluz_senta)})

META['triluz_dorme'] = gerar('triluz_dorme', 'triluz_dorme.png', 0.85, 16,
    [('orelha', 80, 10), ('costas', 170, 40), ('cauda', 250, 120), ('cabeca', 70, 100), ('meio', 150, 110),
     ('baseE', 20, 175), ('baseD', 270, 175), ('base', 150, 178)],
    {'dorme': (8, respirar(['orelha', 'costas'], ['cabeca', 'meio', 'cauda'], 1.3))})

# ------------------------------------------------------------------ Sementinhas
for nome in ['semente_folha', 'semente_pedra', 'semente_tronco']:
    im = Image.open(os.path.join(IMG, nome + '.png'))
    w, h = im.size
    cx = {'semente_folha': 0.36, 'semente_pedra': 0.25, 'semente_tronco': 0.45}[nome]
    topo = {'semente_folha': 0.25, 'semente_pedra': 0.22, 'semente_tronco': 0.1}[nome]
    pts = [('broto', w * cx, h * topo), ('cabeca', w * cx, h * (topo + 0.25)), ('rosto', w * cx, h * (topo + 0.42)),
           ('ladoE', w * (cx - 0.18), h * (topo + 0.45)), ('ladoD', w * (cx + 0.18), h * (topo + 0.45)),
           ('base', w * 0.5, h * 0.95), ('baseE', w * 0.05, h * 0.95), ('baseD', w * 0.95, h * 0.95), ('folha', w * 0.85, h * 0.4)]
    def sem(n, f, w=w):
        s = sin(f)
        d = {'broto': (5 * s, -6 * abs(s)), 'cabeca': (2 * s, -6 * abs(s)), 'rosto': (1 * s, -3 * abs(s)),
             'ladoE': (-1.5 * abs(s), -1), 'ladoD': (1.5 * abs(s), -1), 'folha': (0, -2 * s)}
        return d.get(n)
    META[nome] = gerar(nome, nome + '.png', 0.8, 16, pts, {'pula': (8, sem)})

with open(os.path.join(RAIZ, 'jogo', 'js', 'anim.js'), 'w') as f:
    f.write('// Gerado por ferramentas/animar.py — não editar à mão\nwindow.ANIM = ' + json.dumps(META, indent=1) + ';\n')
print('ok')
