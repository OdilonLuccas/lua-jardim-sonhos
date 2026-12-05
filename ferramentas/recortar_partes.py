#!/usr/bin/env python3
"""Recorta os personagens em partes (como um boneco articulado de papel).

Cada personagem parte de uma arte recortada em jogo/img/ e é dividido em
pedaços (braços, pernas, asas, cauda...) usando polígonos. Cada pedaço tem um
ponto de giro (a "junta"). O jogo (jogo/js/bonecos.js) gira e move esses
pedaços suavemente, a cada quadro — por isso nada treme.

Uso:  python3 ferramentas/recortar_partes.py
Precisa de: pillow, numpy, opencv-python-headless
Gera: jogo/img/partes/*.png e jogo/js/partes.js
"""
import json
import os

import cv2
import numpy as np
from PIL import Image, ImageDraw

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMG = os.path.join(RAIZ, 'jogo', 'img')
SAIDA = os.path.join(IMG, 'partes')

# ---------------------------------------------------------------------------
# Descrição dos bonecos (coordenadas em pixels da imagem de origem)
#   partes: nome -> {poli: polígono, giro: junta, pai: parte-mãe,
#                    z: ordem de desenho, encher: [(poligono, cor)]}
#   A parte 'corpo' é o que sobra da imagem depois de tirar as outras.
# ---------------------------------------------------------------------------
BONECOS = {
    'lua': {
        'arte': 'lua_pe.png',
        # tira a sombra do chão debaixo dos pés (só fica a pele dos pés)
        'limpar_chao': 352,
        'corpo_ate': 268,
        'partes': {
            'pernaE': {'poli': [(36, 252), (104, 256), (104, 292), (101, 330), (106, 352), (108, 375), (40, 375), (46, 345), (42, 300)],
                       'giro': (72, 262), 'z': -2, 'corte_corpo': 262},
            'pernaD': {'poli': [(96, 256), (142, 246), (162, 290), (180, 330), (184, 375), (136, 375), (136, 350), (112, 345), (103, 318), (100, 292)],
                       'giro': (116, 262), 'z': -1, 'corte_corpo': 262},
            'bracoE': {'poli': [(2, 28), (42, 26), (44, 70), (44, 110), (46, 140), (60, 160), (64, 174), (44, 186), (24, 176), (10, 142), (2, 100)],
                       'giro': (46, 166), 'z': 2, 'sem_cabelo': True},
            'bracoD': {'poli': [(166, 44), (214, 50), (214, 100), (194, 126), (164, 150), (144, 176), (116, 180), (110, 156), (124, 134), (148, 110), (168, 88)],
                       'giro': (124, 166), 'z': 1, 'sem_cabelo': True},
        },
        # cabelo que estava escondido atrás dos braços
        'encher': [
            [(126, 30), (205, 28), (232, 64), (238, 126), (226, 182), (176, 196), (146, 176), (136, 150), (134, 110)],
            # entre o pescoço e o cabelo (sempre enche)
            ([(124, 92), (150, 80), (160, 120), (146, 150), (122, 138)], True),
        ],
        # ombros (onde antes saíam os braços levantados): tecido do pijama
        'tecido': [
            [(104, 150), (122, 134), (144, 146), (152, 172), (128, 184), (106, 176)],
            [(36, 152), (56, 144), (66, 172), (48, 186), (34, 178)],
        ],
        # restinhos de cachos que ficavam em volta do braço esquerdo
        'apagar': [[(0, 88), (40, 88), (40, 210), (0, 210)]],
    },
    'faisca': {
        'arte': 'faisca_voa.png',
        'partes': {
            'asa': {'poli': [(156, 98), (210, 96), (222, 150), (205, 180), (172, 194), (152, 170)], 'giro': (160, 118), 'z': -1,
                    'tirar': [(164, 90), (222, 90), (222, 200), (164, 200)], 'espelho': ('asaT', (58, 118), -2)},
            'bracoE': {'poli': [(0, 66), (40, 64), (46, 102), (14, 106), (0, 94)], 'giro': (42, 92), 'z': 1,
                       'tirar': [(0, 60), (36, 60), (36, 108), (0, 108)]},
            'bracoD': {'poli': [(146, 72), (184, 70), (186, 100), (150, 104)], 'giro': (150, 94), 'z': 1,
                       'tirar': [(156, 66), (190, 66), (190, 100), (156, 100)]},
            'antenas': {'poli': [(20, 0), (165, 0), (165, 40), (20, 40)], 'giro': (100, 46), 'z': 1},
        },
    },
    'triluz': {
        'arte': 'triluz_corre.png',
        'sem_azul': True,
        'partes': {
            'pataF': {'poli': [(0, 112), (48, 104), (66, 118), (56, 140), (24, 152), (0, 152)], 'giro': (52, 112), 'z': -1,
                      'tirar': [(0, 122), (70, 122), (70, 152), (0, 152)]},
            'pataT': {'poli': [(138, 112), (206, 110), (206, 148), (150, 150)], 'giro': (172, 112), 'z': -1,
                      'tirar': [(130, 124), (210, 124), (210, 152), (130, 152)]},
            'cauda': {'poli': [(192, 36), (300, 36), (300, 150), (192, 140)], 'giro': (200, 96), 'z': -2,
                      'tirar': [(215, 30), (300, 30), (300, 152), (215, 152)]},
        },
    },
    'triluz_s': {
        'arte': 'triluz_senta.png',
        'partes': {
            'cabeca': {'poli': [(20, 0), (172, 0), (172, 135), (130, 152), (60, 152), (22, 135)], 'giro': (95, 150), 'z': 1,
                       'tirar': [(0, 0), (220, 0), (220, 128), (0, 128)]},
        },
    },
    'mosgo': {
        'arte': 'mosgo_anda.png',
        'limpar_chao_claro': 288,
        'partes': {
            'pernaT': {'poli': [(50, 252), (130, 252), (132, 317), (48, 317)], 'giro': (90, 260), 'z': -1,
                       'tirar': [(48, 272), (132, 272), (132, 317), (48, 317)]},
            'pernaM': {'poli': [(146, 256), (205, 256), (205, 314), (146, 314)], 'giro': (178, 262), 'z': -2,
                       'tirar': [(146, 272), (205, 272), (205, 317), (146, 317)]},
            'pernaF': {'poli': [(205, 228), (302, 228), (304, 317), (205, 317)], 'giro': (250, 240), 'z': -1,
                       'tirar': [(205, 272), (304, 272), (304, 317), (205, 317)]},
            'cabeca': {'poli': [(248, 40), (380, 40), (380, 176), (310, 184), (262, 182), (244, 120)], 'giro': (272, 165), 'z': 1,
                       'tirar': [(262, 36), (380, 36), (380, 186), (262, 186)]},
        },
    },
}


def mascara_poli(tam, poli):
    m = Image.new('L', tam, 0)
    ImageDraw.Draw(m).polygon(poli, fill=255)
    return np.array(m) > 0


def salvar_parte(rgba, nome, sel):
    a = rgba.copy()
    a[..., 3] = np.where(sel, a[..., 3], 0)
    ys, xs = np.nonzero(a[..., 3] > 4)
    x0, y0, x1, y1 = xs.min(), ys.min(), xs.max() + 1, ys.max() + 1
    Image.fromarray(a[y0:y1, x0:x1]).save(os.path.join(SAIDA, nome + '.png'), optimize=True)
    return int(x0), int(y0)


def sem_pedacinhos(alfa, minimo=40):
    """Tira pontinhos soltos (restos de recorte)."""
    n, lab, st, _ = cv2.connectedComponentsWithStats((alfa > 8).astype(np.uint8), 8)
    ok = np.zeros(n, bool)
    ok[1:] = st[1:, cv2.CC_STAT_AREA] >= minimo
    return np.where(ok[lab], alfa, 0)


def luminancia(rgb):
    return rgb[..., 0] * 0.3 + rgb[..., 1] * 0.55 + rgb[..., 2] * 0.15


def textura_cabelo(corpo, area, livre, tecido=False):
    """Preenche 'area' copiando cachos (ou tecido) de verdade de perto (de regiões 'livre')."""
    h, w = area.shape
    lum = luminancia(corpo[..., :3].astype(float))
    if tecido:
        escuro = livre & (lum > 85) & (corpo[..., 2].astype(int) - corpo[..., 0] > 10) & (corpo[..., 3] > 250)
    else:
        escuro = livre & (lum < 68) & (corpo[..., 3] > 200)
    ys, xs = np.nonzero(area)
    desloc = [(dx, dy) for r in range(8, 90, 4) for dx, dy in ((r, 0), (-r, 0), (0, r), (0, -r), (r, r), (-r, r), (r, -r), (-r, -r))]
    for y, x in zip(ys, xs):
        for dx, dy in desloc:
            # usa o mesmo deslocamento em blocos de 6px, para os cachos continuarem inteiros
            bx, by = x - x % 6, y - y % 6
            dx2, dy2 = dx + (bx * 7 + by * 3) % 5, dy
            sx, sy = x + dx2, y + dy2
            if 0 <= sx < w and 0 <= sy < h and escuro[sy, sx]:
                corpo[y, x, :3] = corpo[sy, sx, :3]
                corpo[y, x, 3] = 255
                break


def processar(nome, cfg):
    src = np.array(Image.open(os.path.join(IMG, cfg['arte'])).convert('RGBA'))
    h, w = src.shape[:2]
    if 'limpar_chao' in cfg:
        y0 = cfg['limpar_chao']
        r, g, b = [src[y0:, :, i].astype(int) for i in range(3)]
        pele = (r - b > 28) & (r > 120)
        src[y0:, :, 3] = np.where(pele, src[y0:, :, 3], 0)
    if 'limpar_chao_claro' in cfg:
        # sombra clarinha do chão (cinza/bege, sem cor)
        y0 = cfg['limpar_chao_claro']
        rgb = src[y0:, :, :3].astype(int)
        sat = rgb.max(-1) - rgb.min(-1)
        chao = (luminancia(rgb.astype(float)) > 145) & (sat < 90)
        src[y0:, :, 3] = np.where(chao, 0, src[y0:, :, 3])
    if cfg.get('sem_azul'):
        rgb = src[..., :3].astype(int)
        src[..., 3] = np.where(rgb[..., 2] > rgb[..., 0] + 6, 0, src[..., 3])
    src[..., 3] = sem_pedacinhos(src[..., 3])
    meta = {'w': w, 'h': h, 'partes': {}}
    tira = np.zeros((h, w), bool)
    lum = luminancia(src[..., :3].astype(float))
    for pn, p in cfg['partes'].items():
        m = mascara_poli((w, h), p['poli']) & (src[..., 3] > 0)
        if p.get('sem_cabelo'):
            # o cabelo que fica atrás do braço continua na cabeça
            claro = m & (lum > 78)
            claro = cv2.morphologyEx(claro.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
            n, lab, st, _ = cv2.connectedComponentsWithStats(claro, 8)
            maior = 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA]))
            claro = (lab == maior).astype(np.uint8)
            claro = cv2.morphologyEx(claro, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
            m = m & cv2.dilate(claro, np.ones((5, 5), np.uint8)).astype(bool)
        parte = src.copy()
        parte[..., 3] = sem_pedacinhos(np.where(m, parte[..., 3], 0))
        x0, y0 = salvar_parte(parte, nome + '_' + pn, parte[..., 3] > 0)
        meta['partes'][pn] = {'x': x0, 'y': y0, 'gx': p['giro'][0], 'gy': p['giro'][1], 'z': p['z']}
        if 'espelho' in p:
            nome2, (gx2, gy2), z2 = p['espelho']
            im = Image.open(os.path.join(SAIDA, nome + '_' + pn + '.png'))
            im.transpose(Image.FLIP_LEFT_RIGHT).save(os.path.join(SAIDA, nome + '_' + nome2 + '.png'), optimize=True)
            cg = p['giro'][0] - x0
            meta['partes'][nome2] = {'x': gx2 - (im.width - cg), 'y': y0 + (gy2 - p['giro'][1]), 'gx': gx2, 'gy': gy2, 'z': z2}
        if 'corte_corpo' in p:
            m = m & (np.arange(h)[:, None] >= p['corte_corpo'])
        if 'tirar' in p:
            m = m & mascara_poli((w, h), p['tirar'])
        tira |= m
    corpo = src.copy()
    corpo[..., 3] = np.where(tira, 0, corpo[..., 3])
    # o cabelo escondido atrás dos braços: fecha o contorno do cabelo e enche com cachos copiados
    cab = (corpo[..., 3] > 0) & (lum < 95)
    fechado = cv2.morphologyEx(cab.astype(np.uint8), cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (41, 41))).astype(bool)
    for poli in cfg.get('encher', []):
        forcar = isinstance(poli, tuple)
        if forcar:
            poli = poli[0]
        area = mascara_poli((w, h), poli) & (tira | forcar) & (fechado | forcar) & (corpo[..., 3] < 230)
        textura_cabelo(corpo, area, ~tira)
    for poli in cfg.get('tecido', []):
        area = mascara_poli((w, h), poli)
        textura_cabelo(corpo, area, ~area & ~tira, tecido=True)
    for poli in cfg.get('apagar', []):
        corpo[mascara_poli((w, h), poli), 3] = 0
    if 'corpo_ate' in cfg:
        corpo[cfg['corpo_ate']:, :, 3] = 0
    corpo[..., 3] = sem_pedacinhos(corpo[..., 3], 80)
    x0, y0 = salvar_parte(corpo, nome + '_corpo', np.ones((h, w), bool))
    meta['partes']['corpo'] = {'x': x0, 'y': y0, 'gx': 0, 'gy': 0, 'z': 0}
    return meta


def main():
    os.makedirs(SAIDA, exist_ok=True)
    tudo = {nome: processar(nome, cfg) for nome, cfg in BONECOS.items()}
    with open(os.path.join(RAIZ, 'jogo', 'js', 'partes.js'), 'w', encoding='utf-8') as f:
        f.write('// Gerado por ferramentas/recortar_partes.py — partes dos bonecos articulados\n')
        f.write('window.PARTES = ' + json.dumps(tudo, ensure_ascii=False) + ';\n')
    print('ok:', ', '.join(f'{n} ({len(m["partes"])} partes)' for n, m in tudo.items()))


if __name__ == '__main__':
    main()
