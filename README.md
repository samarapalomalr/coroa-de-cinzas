# A Coroa de Cinzas

Um RPG de fantasia clássica em pixel art que roda direto no navegador. Feito do zero em JavaScript puro, sem engine, sem framework e sem nenhuma imagem baixada: todos os sprites, cenários, efeitos e músicas são gerados por código.

**Jogar:** https://coroacinza.vercel.app

![Tela de título do jogo](assets/og.png)

## A história

Há muitos invernos, o Cristal da Aurora protegia o vale de Brumavale. Até a noite em que o Rei Lich Morthal o roubou para a sua coroa de cinzas. Você é Aria, aprendiz de cavaleira: atravesse a Floresta Sussurrante, vença o Lobo Sombrio que guarda a chave da cripta e enfrente Morthal na Cripta das Cinzas.

## O que tem no jogo

- 3 mapas (aldeia, floresta e cripta escura iluminada por tochas), com NPCs, placas, baús e saídas que dependem do progresso
- Batalhas por turnos: atacar, magias, itens, defender e fugir; golpes críticos, fraquezas elementais e chefes que ficam furiosos com metade da vida
- 7 inimigos e 2 chefes, 4 magias aprendidas por nível, loja e curandeira que recupera e salva o jogo
- Salvamento automático no navegador (localStorage)
- Música e efeitos 8-bit sintetizados em tempo real com Web Audio
- Controles de teclado e botões na tela para celular

## Controles

| Tecla | Ação |
| --- | --- |
| Setas ou WASD | andar e escolher |
| Z, Enter ou Espaço | confirmar e conversar |
| X ou Esc | voltar e abrir o menu |
| C | menu |
| M | liga e desliga o som |

No celular aparecem um direcional e os botões A, B e MENU.

## Como foi feito

| Parte | Arquivo |
| --- | --- |
| Pixel art escrita como texto com paleta, convertida em sprites | `tools/art.py` → `js/art.js` |
| Mapas em texto, conferidos e convertidos | `tools/maps.py` → `js/mapdata.js` |
| Números do jogo (herói, inimigos, magias, itens, curva de XP) | `js/data.js` |
| Regras de batalha puras, sem desenho, com sorteio reproduzível | `js/battle.js`, `js/rng.js` |
| Cena de batalha (menus, animações, números de dano) | `js/battlescene.js` |
| Mundo, menus, loja, transições e finais | `js/main.js`, `js/ui.js` |
| Desenho de tiles, sprites e caixas de texto | `js/render.js` |
| Som 8-bit | `js/audio.js` |

A tela interna tem 320×180 pixels e é ampliada sem suavização, como num console antigo.

### Testes e balanceamento

```bash
node --test tests/*.test.mjs   # regras de batalha + mapas (saídas, baús e NPCs alcançáveis)
node tools/balance.mjs         # simula centenas de partidas
```

O teste de mapas faz uma busca em largura a partir de cada entrada e confere se todo baú, NPC, chefe e saída é alcançável. O simulador joga com uma estratégia simples e mostra a chance de vencer cada chefe por nível: o Lobo Sombrio fica em torno de 86% no nível 4, e Morthal exige o nível 6, quando se aprende a Luz da Aurora.

## Rodar localmente

Não precisa instalar nada. Como o jogo usa módulos ES, ele precisa de um servidor local:

```bash
python3 -m http.server 8000
# abra http://localhost:8000
```

Para regenerar a arte ou os mapas depois de editar: `python3 tools/art.py` e `python3 tools/maps.py`.

## Créditos

Código, pixel art, mapas e músicas: Samara Paloma.
Fontes [Pixelify Sans](https://github.com/eifetx/Pixelify-Sans) e [VT323](https://github.com/phoikoi/VT323), sob a SIL Open Font License (licenças em `assets/fonts/`).
