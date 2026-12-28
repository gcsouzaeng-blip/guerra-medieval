# Vale de Cinzas

Jogo 3D de guerra medieval em terceira pessoa, no navegador. Você monta um dragão negro, voa por um vale tomado pela névoa, queima as máquinas de cerco, duela no ar com um dragão vermelho, derruba a muralha do castelo bloco por bloco, pousa e luta a pé com a espada enquanto o dragão morde e varre com a cauda.

Tudo é código: não há modelos, texturas nem sons baixados. O dragão e os soldados são esculpidos por campos de distância (`ferramentas/`), as texturas nascem na placa de vídeo ao abrir a página e o som é sintetizado. A única dependência externa é o three.js 0.180, carregado da internet.

## Como jogar

1. Baixe o repositório (botão **Code**, depois **Download ZIP**) e extraia.
2. Abra `index.html` no Chrome, Edge ou Firefox, com internet ligada.
3. Escolha a hora da batalha, o aparelho, a dificuldade e a qualidade, e clique em **Montar o dragão**.

Para jogar por um link, ative o GitHub Pages em **Settings**, **Pages**, apontando para a pasta raiz do ramo que contém o jogo.

Requisitos: navegador com WebGL 2 e aceleração de hardware. Com placa de vídeo integrada ou celular, comece em **Baixa**. O jogo mede o tempo de quadro e reduz a resolução sozinho quando precisa.

### Objetivos

1. Destruir as seis catapultas.
2. Vencer o dragão vermelho, que desce das montanhas quando metade das catapultas cai, quando a muralha começa a ceder ou depois de quatro minutos.
3. Romper a muralha ou o portal do castelo.
4. Derrotar o senhor do castelo, que espera no pátio.

A dificuldade (**Escudeiro**, **Cavaleiro**, **Lenda**) muda o dano que você e o dragão recebem. O melhor tempo de cada uma fica guardado no navegador.

### Quem é quem

| | Seu exército | Inimigos |
|---|---|---|
| Cor | azul | vermelho |
| Escudo e estandarte | cruz clara | faixa preta na diagonal |
| Marca sobre o pelotão | círculo azul | triângulo vermelho |
| Mira ao apontar | vira um círculo azul | fica vermelha |

De perto a cor é de tecido gasto; de longe e à noite ela ganha força, para ler o campo do alto. O fogo do dragão fere os dois lados, então confira a mira antes de soprar.

### Controles no computador

| Situação | Tecla | Ação |
|---|---|---|
| Voo | Mouse | mira e direção |
| | W / S | bater asas / frear e pairar |
| | A / D | virar |
| | Espaço / Shift | subir / mergulhar |
| | Clique | cuspir fogo |
| | Botão direito | rajada de asas, arremessa soldados e destroços |
| | F | pousar |
| | C | câmera de ombro ou distante |
| Montado no chão | W A S D | andar |
| | Shift | investida, arrebenta muros |
| | Clique | mordida, agarra e arremessa |
| | Botão direito | cauda |
| | Q | garras no chão |
| | E | cuspir fogo |
| | Espaço / F | decolar / desmontar |
| A pé | W A S D / Shift | andar / correr |
| | Clique | espada, sequência de três golpes |
| | Botão direito | bloquear |
| | Espaço | rolar |
| | Q / E / R | ordenar ao dragão: morder, cauda, fogo |
| | F | montar, ou chamar o dragão se estiver longe |
| Sempre | T ou Tab | travar a mira no dragão vermelho, no senhor, em catapulta ou balista |
| | Esc / M / H | pausa / som / ajuda |

No celular, o dedo esquerdo guia, o dedo direito mira e os botões mudam conforme a situação.

Na pausa dá para ajustar a sensibilidade da mira, o volume e inverter o eixo vertical.

## Mecânica de voo

O voo troca altura por velocidade, sem velocidade fixa. O código está em `passoVoo`, em `js/jogo.js`.

- **Energia.** Mergulhar acelera, subir gasta. O arrasto cresce com o quadrado da velocidade, e a máxima fica perto de 220 km/h.
- **Fôlego.** Bater asas e subir consomem fôlego. Planar e mergulhar recuperam.
- **Curvas.** O dragão inclina o corpo ao virar. Quanto mais rápido, mais aberta a curva, e curva fechada freia.
- **Estol.** Abaixo de 40 km/h, sem bater asas, ele perde sustentação e afunda. Com S, abre as asas e paira.
- **Vento das asas.** Voando baixo, cada batida deita a grama, levanta poeira e derruba soldados.
- **Pouso.** O impacto afunda o solo, abre crateras e arremessa quem estiver embaixo. Pousar rápido demais machuca.
- **Asas feridas.** Rasgos reduzem empuxo e giro e fazem o dragão balançar. Elas se recuperam no chão.

## Duelo no ar

O comportamento do dragão vermelho está em `js/rival.js`.

- **Ronda e ataque.** Ele circula, avança cuspindo fogo e volta de frente quando a curva não fecha. Também vira o pescoço e sopra de lado.
- **Freada.** Perseguido de perto, abre as asas contra o vento para você passar à frente dele.
- **Fuga.** Depois de levar muito dano seguido, foge em zigue-zague antes de voltar.
- **No chão.** Se você pousar ou estiver a pé, ele passa rasante e incendeia tudo na linha do voo, inclusive soldados.
- **Como ferir.** Fogo contínuo tira mais vida. A trombada fere os dois, e fere mais o rival quanto mais rápido você vier. A rajada de asas interrompe o ataque.
- **Queda.** Vencido, cai girando em chamas, abre cratera, derruba árvores e muros e fica no campo até o fim da batalha.

## Sistema de dano

| Barra | O que tira | O que devolve |
|---|---|---|
| Dragão | flechas, lanças, virotes, pedras de catapulta, colisões | morder e abater inimigos, ou alguns segundos sem levar dano no chão |
| Asas | flechas e virotes que acertam a membrana | descanso no chão |
| Fogo | cada segundo de sopro | tempo sem soprar |
| Fôlego | bater asas, subir, rajada, investida | planar, mergulhar, andar |
| Cavaleiro | espadas, lanças, flechas, fogo, água gelada, queda | alguns segundos sem levar dano |

- **Por parte do corpo.** Flecha na asa rasga a membrana e tira pouca vida. Virote de balista na cabeça tira mais.
- **Escudo.** Bloquear de frente quase anula golpes comuns e reduz a 30% os do senhor do castelo. Pelas costas não protege.
- **Moral.** Soldados que veem companheiros morrer, ouvem o rugido ou são cercados pelo fogo fogem.
- **Marcas visíveis.** Sangue, ferimentos, lama e rasgos aparecem no dragão e na armadura conforme o dano.
- **Fogo.** Espalha-se pela grama seca conforme o vento, sobe em árvores e madeira, derrete o gelo do rio e enfraquece com chuva. O chão queimado fica preto e fosco até o fim da batalha.
- **Alvenaria.** Cada bloco do castelo tem resistência própria. Bloco sem apoio cai, vira entulho e serve de rampa para entrar.

## Onde está cada técnica

| Técnica | Como aparece | Arquivo |
|---|---|---|
| Displacement | terreno deformado por patas, pousos e explosões | `js/terreno.js` |
| Normal mapping | escamas, pedra, lama, metal amassado | `js/texturas.js`, `js/dragao.js` |
| Roughness | chuva alisa armadura e lama, queimado fica fosco | `js/materiais.js`, `js/terreno.js` |
| Ambient occlusion | frestas da muralha, dobras do corpo | `js/pos.js` |
| Soft shadows | sombras de borda suave do sol e da lua | `js/materiais.js`, `js/ceu.js` |
| Subsurface scattering | sol atravessando a membrana das asas | `js/dragao.js` |
| Volumetric fog | névoa rente ao vale, com feixes de luz e brilho do fogo | `js/pos.js` |
| Depth of field | exército distante desfocado, mais forte a pé | `js/pos.js` |
| Motion blur | asas e câmera em voo | `js/pos.js` |
| Bloom | fogo, brasas, sol e rédeas mágicas | `js/pos.js` |

Na qualidade **Baixa**, a oclusão de ambiente e a profundidade de campo ficam desligadas para o jogo caber em aparelhos modestos.

## Organização

| Pasta ou arquivo | Conteúdo |
|---|---|
| `index.html`, `estilo.css` | página, menu e interface |
| `js/jogo.js` | regras, voo, combate, câmeras e objetivos |
| `js/dragao.js`, `js/humano.js` | corpo, poses e materiais do dragão e das pessoas |
| `js/rival.js` | dragão vermelho e duelo no ar |
| `js/exercito.js`, `js/cerco.js` | soldados, catapultas e balistas |
| `js/castelo.js`, `js/fisica.js` | muralha destrutível e destroços |
| `js/natureza.js`, `js/terreno.js`, `js/ceu.js` | fogo, árvores, grama, solo e clima |
| `js/pos.js`, `js/particulas.js` | efeitos de imagem e partículas |
| `js/som.js` | som sintetizado |
| `dados/` | malhas já esculpidas |
| `ferramentas/` | escultor que gera `dados/` |

Para esculpir de novo: `cd ferramentas && npm install && node --max-old-space-size=9000 esculpir.mjs dragao` (ou `gente`).

## Limites conhecidos

- O jogo foi testado de forma automática, em navegador sem placa de vídeo. As regras rodam em cerca de 1 ms por quadro, mas a taxa de quadros em placas reais ainda não foi medida.
- É preciso internet ao abrir, para baixar o three.js e as fontes.
