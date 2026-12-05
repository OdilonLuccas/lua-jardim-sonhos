# Pedidos para o ChatGPT gerar as imagens do jogo

## Como usar

1. Abra **uma conversa nova** no ChatGPT para cada personagem. Assim ele não mistura os personagens.
2. **Anexe as imagens de referência** antes de colar o pedido:
   - **Lua:** `assets/sprites/Lua/Lua andando.png` (o jeito dela) e `assets/sprites/Lua/A Lua.png` (o rosto e o pijama).
   - **Faísca, Mosgo, Triluz e Sementinhas:** a folha de cada um em `assets/sprites/<nome>/`.
3. Cole primeiro o **bloco BASE** e depois **um pedido por vez**. Peça uma folha por mensagem.
4. Se algum quadro sair diferente (outra roupa, outro rosto, outro tamanho), responda:
   *"Refaça mantendo exatamente a mesma personagem da referência, mesmo tamanho em todos os quadros."*
5. Baixe cada imagem em **PNG** e me mande com o nome sugerido em cada pedido. Eu recorto, alinho e coloco no jogo.

---

## BASE (cole no começo de cada conversa)

```text
Vou te pedir folhas de sprites para um jogo 2D infantil de plataforma (vista lateral).
Regras para TODAS as imagens:
- Mesmo personagem da referência anexa: mesmo rosto, cabelo, roupa, cores e proporções. Não invente roupa nem acessório novo.
- Estilo: ilustração infantil delicada, aquarela suave com contorno fino, igual à referência.
- Vista de LADO (perfil), olhando para a DIREITA, olhos ABERTOS (a não ser que eu peça dormindo).
- Os quadros ficam lado a lado em UMA linha, com espaço vazio entre eles, sem se encostar.
- O personagem tem o MESMO TAMANHO em todos os quadros, com os pés na mesma linha de chão.
- Nada cortado: cabeça, cabelo, mãos e pés inteiros dentro de cada quadro.
- Fundo 100% transparente (PNG). Sem chão, sem sombra, sem cenário, sem texto, sem números, sem molduras.
- Imagem horizontal, 1536 x 1024.
Responda só com a imagem.
```

---

## LUA (a menina)

Na referência, a Lua de pé ocupa a mesma altura que na folha `Lua andando.png`.

### 1. Lua parada (respirando e piscando): `lua_parada.png`
```text
Folha com 4 quadros da Lua PARADA, de lado olhando para a direita, braços relaxados ao lado do corpo:
1) de pé normal; 2) inspira (ombros sobem um pouquinho); 3) igual ao 1; 4) piscando os olhos (olhos fechadinhos sorrindo).
Movimento bem sutil, quase igual entre os quadros.
```

### 2. Lua pulando: `lua_pulo.png`
```text
Folha com 6 quadros da Lua PULANDO, de lado olhando para a direita:
1) agachada, joelhos dobrados, pronta para pular;
2) impulso, esticando o corpo, braços indo para cima;
3) no ar subindo, braços para cima, uma perna dobrada à frente, cabelo indo para baixo;
4) no topo do pulo, joelhos dobrados, braços abertos, sorrindo;
5) caindo, braços abertos para os lados, pernas esticadas para baixo, cabelo subindo;
6) aterrissando, joelhos dobrados, braços à frente para equilibrar.
```

### 3. Lua flutuando (segurando o botão de pulo): `lua_flutua.png`
```text
Folha com 4 quadros da Lua FLUTUANDO devagar no ar, de lado olhando para a direita, feliz:
braços abertos para os lados balançando como asas (para cima, meio, para baixo, meio),
pernas juntas e soltas, pés apontando para baixo, cabelo e pijama esvoaçando levemente,
com pequenas estrelinhas douradas em volta.
```

### 4. Lua usando a magia (regar flor, acordar amigos, acender lanterna): `lua_magia.png`
```text
Folha com 6 quadros da Lua usando uma MAGIA de luz, de lado olhando para a direita:
1) de pé, olhando para frente;
2) levanta o braço da frente, mão aberta apontando para frente e um pouco para cima;
3) uma bolinha de luz dourada aparece na palma da mão;
4) a luz cresce e solta brilhos/estrelinhas para frente;
5) a luz vai embora em brilhos, ela sorri;
6) abaixa o braço, feliz.
```

### 5. Lua comemorando (pegou sementinha ou presente): `lua_comemora.png`
```text
Folha com 4 quadros da Lua COMEMORANDO, de lado olhando para a direita (pode virar um pouco o rosto para quem está olhando):
1) pulinho com os dois braços para cima e olhos fechadinhos de alegria;
2) no ar, braços para cima, pés juntos;
3) descendo, mãos juntas perto do rosto;
4) de pé, mãos no peito, sorriso grande.
```

### 6. Lua acordando (começo da fase 1): `lua_acorda.png`
```text
Folha com 6 quadros da Lua ACORDANDO, de lado olhando para a direita:
1) deitada de lado dormindo encolhida;
2) sentada, esfregando um olho com a mão;
3) sentada, bocejando, braços se esticando;
4) se levantando, apoiada em um joelho;
5) de pé se espreguiçando, braços para cima, olhos fechados;
6) de pé, braços abaixados, olhos abertos, sorrindo.
```

### 7. Lua empurrando ou se abaixando (opcional): `lua_abaixa.png`
```text
Folha com 4 quadros da Lua se ABAIXANDO para olhar uma sementinha no chão, de lado olhando para a direita:
1) de pé; 2) dobrando os joelhos; 3) agachada com a mão estendida para o chão; 4) agachada sorrindo, mão aberta.
```

---

## FAÍSCA (vaga-lume)

### 8. Faísca voando: `faisca_voa.png`
```text
Folha com 6 quadros do vaga-lume FAÍSCA da referência VOANDO, de lado olhando para a direita:
as asas transparentes batendo (bem para cima, meio, bem para baixo, meio, para cima, meio),
bracinhos acenando, antenas balançando de leve, barriga brilhando amarela.
```

### 9. Faísca dormindo e acordando: `faisca_dorme.png`
```text
Folha com 4 quadros da FAÍSCA:
1) dormindo encolhida, olhos fechados, asas dobradas, brilho fraco;
2) abrindo os olhos, bocejando;
3) espreguiçando os bracinhos, asas abrindo;
4) acordada, feliz, brilho forte, começando a voar.
```

---

## MOSGO (tartaruga)

### 10. Mosgo andando: `mosgo_anda.png`
```text
Folha com 8 quadros da tartaruga MOSGO da referência ANDANDO devagar, de lado olhando para a direita,
com as flores no casco, os óculos e a bengala:
ciclo de caminhada completo de tartaruga, as patas levantando uma de cada vez,
a bengala indo para frente junto com a pata da frente, cabeça balançando de leve.
```

### 11. Mosgo dormindo, acordando e rindo: `mosgo_acorda.png`
```text
Folha com 6 quadros do MOSGO:
1) dormindo com a cabeça encolhida no casco; 2) a cabeça saindo, olhos fechados;
3) abre os olhos, ajeita os óculos; 4) boceja; 5) sorri grande; 6) ri de olhos fechados, feliz.
```

### 12. Mosgo nadando com a Lua nas costas (rio da fase 2): `mosgo_nada.png`
```text
Folha com 6 quadros do MOSGO NADANDO, de lado olhando para a direita, com a LUA (da outra referência)
sentada em cima do casco segurando nas flores, os dois sorrindo:
patas remando como nadadeiras, cabeça para fora d'água. Não desenhe a água, só os personagens.
```

---

## TRILUZ (raposinha de luz)

### 13. Triluz correndo: `triluz_corre.png`
```text
Folha com 6 quadros da raposinha de luz TRILUZ da referência CORRENDO, de lado olhando para a DIREITA:
galope completo (patas da frente esticadas para frente, depois juntas embaixo do corpo,
patas de trás empurrando), rabo grande e brilhante balançando, orelhas para trás.
```

### 14. Triluz sentada esperando: `triluz_senta.png`
```text
Folha com 4 quadros da TRILUZ SENTADA de lado olhando para a direita, esperando a Lua:
abanando o rabo (para um lado, meio, para o outro, meio), inclinando a cabeça,
um quadro com as orelhas em pé bem atentas.
```

### 15. Triluz dormindo e acordando: `triluz_acorda.png`
```text
Folha com 4 quadros da TRILUZ: 1) dormindo enrolada no próprio rabo; 2) levantando a cabeça;
3) espreguiçando (patas da frente esticadas, bumbum para cima); 4) sentada acordada e feliz.
```

---

## SEMENTINHAS

### 16. Sementinhas pulando: `sementes.png`
```text
Usando as 3 sementinhas da referência (a da folha, a de pedra e a de tronco), faça uma folha com 3 LINHAS, uma para cada sementinha,
cada linha com 4 quadros: 1) parada sorrindo; 2) amassadinha se preparando; 3) no ar pulando de alegria; 4) caindo esticada.
Mesmo tamanho em todos os quadros.
```

---

## PLANTAS (interação com a magia da Lua)

### 17. Flor desabrochando: `flor_abre.png`
```text
No mesmo estilo de aquarela infantil, folha com 6 quadros de uma FLOR MÁGICA (pétalas lilás com o miolo amarelo e uma carinha fofa):
1) botão fechado dormindo, caule curvado; 2) o caule se endireita; 3) o botão começa a abrir com brilhos;
4) pétalas meio abertas; 5) flor aberta, a carinha acorda e sorri; 6) flor aberta balançando, feliz.
Mesma base do caule na mesma posição em todos os quadros.
```

### 18. Lanterna acendendo: `lanterna.png`
```text
No mesmo estilo, folha com 4 quadros de uma LANTERNA de floresta pendurada num poste de madeira:
1) apagada; 2) faísca dentro; 3) acendendo; 4) acesa com luz dourada quente e brilhos.
```

---

## O que mandar primeiro

Se for fazer aos poucos, esta é a ordem que mais melhora o jogo:
1. **Lua:** pulo, magia, parada e flutuando (pedidos 2, 4, 1 e 3).
2. **Triluz e Mosgo:** correndo e andando (pedidos 13 e 10).
3. **Faísca:** voando (pedido 8).
4. **O resto**, quando quiser.
