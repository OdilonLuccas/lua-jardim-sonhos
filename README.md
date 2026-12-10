# 🌙 Lua e o Jardim dos Sonhos

<div align="center">

![Status](https://img.shields.io/badge/status-completo-brightgreen?style=for-the-badge)
![Engine](https://img.shields.io/badge/engine-HTML5%20Canvas-blue?style=for-the-badge)
![Plataforma](https://img.shields.io/badge/plataforma-navegador%20%7C%20tablet%20%7C%20celular-purple?style=for-the-badge)
![Licença](https://img.shields.io/badge/licença-pessoal-pink?style=for-the-badge)

*Um presente feito com amor para o meu amor* 💛

</div>

<p align="center">
  <img src="assets/sprites/capas_git/capa2.png" alt="Personagens de Lua e o Jardim dos Sonhos" width="650">
</p>

---

## 🎮 Como jogar

<p align="center"><a href="https://odilonluccas.github.io/lua-jardim-sonhos/"><img src="https://img.shields.io/badge/▶_Jogar_agora-no_navegador-ff69b4?style=for-the-badge"/></a></p>

**Não precisa instalar nada.** O jogo roda direto no navegador (Chrome, Edge, Safari, Firefox), no computador, tablet ou celular.

- **Jeito mais fácil:** baixe o projeto (botão verde **Code → Download ZIP**), descompacte e abra o arquivo **`index.html`** com dois cliques.
- **Pelo link (computador, tablet ou celular):** [odilonluccas.github.io/lua-jardim-sonhos](https://odilonluccas.github.io/lua-jardim-sonhos/)

O progresso (fases liberadas e sementinhas) fica salvo automaticamente no navegador.

| Ação | Teclado | Toque (tablet/celular) | Controle |
|---|---|---|---|
| 🚶‍♀️ Andar | Setas ← → (ou A / D) | Botões ◀ ▶ | Analógico / direcional |
| 🌸 Pular e **flutuar** (segure!) | Espaço (ou ↑ / W) | Botão ⬆ | Botão A |
| ✨ Magia: acordar amigos, regar flores, acender lanternas | Z (ou X / E / Enter) | Botão ✨ | Botão X / B |
| ⏸ Pausa | Esc / P | Botão ⏸ | Start |

Sem game over, sem inimigos, sem pressa: se a Lua cair na água ou num buraco, ela volta brilhando para o último dente-de-leão. Se ficar parada sem saber o que fazer, a **Faísca voa até o próximo objetivo** para mostrar o caminho.

---

## 🌸 Sobre o Jogo

**Lua e o Jardim dos Sonhos** é um jogo de plataforma 2D com foco em emoção, descoberta e atmosfera acolhedora. Ele conta a história de **Lua**, uma menininha que adormece e acorda em um jardim mágico cheio de criaturas gentis, flores que brilham e segredos escondidos.

> *Ela precisa encontrar o caminho de volta para casa — mas pelo caminho descobre que cada criatura do jardim guarda um presente especial para ela.*

---

## 👥 Personagens

| Personagem | Descrição |
|---|---|
| 🌙 **Lua** | Menininha de cabelos encaracolados, pijama estrelado — a protagonista |
| ✨ **Faísca** | Vaga-lume gordinho e sempre sorridente — companheiro fiel que mostra o caminho |
| 🐢 **Mosgo** | Tartaruga velha coberta de flores — leva a Lua nas costas pelo rio |
| 🦊 **Triluz** | Raposa pequena feita de luz dourada — guia até as lanternas da floresta |
| 🌱 **As Sementinhas** | Bolinhas com carinhas escondidas pelas fases — 12 para encontrar |

<p align="center">
  <img src="assets/sprites/capas_git/personagens-rostos-2.png.png" alt="Rostos dos personagens" width="650">
</p>

---

## 🗺️ Fases

```
Fase 1 — O Jardim que Desperta     🌸  Acorde a Faísca e regue as 5 flores (algumas crescem e viram degraus!)
Fase 2 — O Rio de Estrelas         🌊  Pule pelas pedras e vitórias-régias e acorde o Mosgo para atravessar o rio
Fase 3 — A Floresta dos Sussurros  🌲  Siga a Triluz e acenda as 4 lanternas que fazem cogumelos brilhantes aparecerem
Fase 4 — O Lar que Brilha          🏠  Suba pelas nuvens, junte as 5 estrelinhas e forme a ponte até a janela de casa
```

Ao fim de cada fase a Lua ganha um presente (uma luzinha, uma coroa de flores, uma estrela dourada) — e eles aparecem nela nas fases seguintes. No final, todos os amigos se reúnem para dizer boa noite. 🌙

---

## 🎨 Direção Artística

- **Personagens:** recortados das folhas de arte originais (pasta `assets/sprites/`) e animados: a **Lua** usa a folha desenhada dela caminhando (`assets/sprites/Lua/Lua andando.png`, 8 quadros), de olhos abertos, andando, pulando e flutuando; a Faísca, o Mosgo e a Triluz são **bonecos articulados** (asas, patas, cabeça e cauda giram nas juntas, de forma suave): a Faísca bate as asas e acena; o Mosgo dá passos de tartaruga e balança a cabeça; a Triluz galopa olhando para onde vai e inclina a cabeça sentada; as Sementinhas dão pulinhos de alegria
- **Cenários:** chão com textura pintada, grama, arbustos floridos, samambaias, lavandas, margaridas, cogumelos, taboas e sininhos brilhantes que balançam com o vento (e quando a Lua passa)
- **Paleta:** Lavanda · Pêssego · Dourado suave · Verde menta
- **Música:** caixinha de música gerada na hora (escala pentatônica — sempre suave), uma para cada fase
- **Mapa:** o *Caminho da Estrela D'Alva* é usado como mapa das fases

---

## 📁 Estrutura do Projeto

```
lua-jardim-sonhos/
├── index.html                      # Abra este arquivo para jogar
├── jogo/
│   ├── js/
│   │   ├── jogo.js                 # Motor: física, personagens, cenas, controles
│   │   ├── natureza.js             # Terra, grama e plantas que balançam
│   │   ├── bonecos.js              # Bonecos articulados e as poses de cada personagem
│   │   ├── partes.js               # Onde fica cada parte e cada junta (gerado)
│   │   ├── quadros.js              # Quadros desenhados da Lua andando (gerado)
│   │   ├── fases.js                # Desenho das 4 fases (fácil de editar!)
│   │   ├── arte.js                 # Cenários, flores, sementinhas, lanternas...
│   │   └── audio.js                # Música e efeitos sonoros
│   └── img/                        # Personagens recortados, capa, mapa e partes/ (pedaços dos bonecos)
├── ferramentas/recortar_partes.py  # Corta os personagens em partes (braços, pernas, asas...)
├── ferramentas/quadros_lua.py      # Recorta e alinha os quadros da Lua andando
├── assets/sprites/                 # Artes originais
└── Lua e o Jardim dos Sonhos.json  # Projeto antigo do GDevelop (rascunho inicial)
```

Para trocar ou melhorar os quadros da Lua, substitua `assets/sprites/Lua/Lua andando.png` (quadros lado a lado, fundo transparente) e rode `python3 ferramentas/quadros_lua.py`. Os outros personagens são cortados em partes por `ferramentas/recortar_partes.py` (precisa de Python com `pillow`, `numpy` e `opencv-python-headless`): cada parte tem um polígono e uma junta. Os movimentos ficam em `jogo/js/bonecos.js`, cada pose é só uma lista de ângulos (por exemplo, `asa` da Faísca ou `cauda` da Triluz), fácil de ajustar. Se mudar os recortes, rode `python3 ferramentas/recortar_partes.py`.

Quer mudar alguma coisa? Em `jogo/js/fases.js` cada fase é uma lista simples de chão, plataformas, flores e sementinhas com posições `x, y`. A frase final do jogo fica em `jogo/js/jogo.js` (procure por "Feito com todo amor").

---

## 📋 Progresso

- [x] Conceito e design do jogo
- [x] Definição de personagens e história
- [x] Movimento da Lua (andar, pular, flutuar)
- [x] Puzzle das flores — Fase 1
- [x] Fases 2, 3 e 4
- [x] Arte dos personagens no jogo, com animações
- [x] Cenários com plantas, flores e grama animadas
- [x] Trilha sonora e efeitos
- [x] Controles de toque para tablet/celular e suporte a controle
- [x] Final com todos os amigos

---

## 💛 Por que esse jogo existe

Este jogo não é um produto comercial. É um presente — criado por um pai para sua filha pequena. Cada detalhe foi pensado para ser mágico, seguro e emocionante para uma criança que ainda está descobrindo o mundo.

*Se você chegou até aqui, obrigado por ler. Que a Lua ilumine seu caminho também.* 🌙

---

<div align="center">

Feito com 💛 por [Odilon](https://github.com/OdilonLuccas) · Aracaju, Brasil

</div>

<!-- portfolio-links -->
---

### 🔗 Faz parte do meu portfólio
Trilha **Projeto pessoal** em [odilonluccas.github.io](https://odilonluccas.github.io/#p-lua), onde mostro como meus projetos se conectam.

[Portfólio](https://odilonluccas.github.io) · [LinkedIn](https://www.linkedin.com/in/odilonluccas) · [GitHub](https://github.com/OdilonLuccas)
