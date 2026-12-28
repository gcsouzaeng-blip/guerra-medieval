# Vale de Cinzas

![Dragão negro em um campo de batalha ao entardecer, com o cavaleiro na sela](docs/imagens/capa.jpg)

Jogo 3D de guerra medieval em terceira pessoa que roda no navegador. Você monta um dragão negro, voa por um vale tomado pela névoa, queima as máquinas de cerco, duela no ar com um dragão vermelho, afunda a frota inimiga no fiorde, derruba a muralha do castelo bloco por bloco e termina a pé, com a espada na mão, enquanto o dragão luta ao seu lado.

Não há modelos, texturas nem sons baixados. O dragão e os soldados foram esculpidos por código, as texturas nascem na placa de vídeo quando a página abre e o som é sintetizado na hora. Os navios vêm do Mar de Ferro, outro jogo do mesmo autor, convertidos por uma ferramenta deste repositório. A única biblioteca usada é o three.js.

**Conteúdo**

- [Imagens](#imagens)
- [Como jogar](#como-jogar)
- [A batalha](#a-batalha)
- [Controles](#controles)
- [Mecânica de voo](#mecânica-de-voo)
- [Duelo no ar](#duelo-no-ar)
- [Combate no chão](#combate-no-chão)
- [Como as tropas pensam](#como-as-tropas-pensam)
- [Sistema de dano](#sistema-de-dano)
- [Mundo que reage](#mundo-que-reage)
- [Como o jogo é feito](#como-o-jogo-é-feito)
- [Mudar o jogo](#mudar-o-jogo)
- [Problemas comuns](#problemas-comuns)
- [Testes e limites](#testes-e-limites)

## Imagens

Todas saíram do próprio jogo, na qualidade alta.

| | |
|---|---|
| ![Dragão visto de trás em voo sobre a linha inimiga](docs/imagens/voo.jpg) Voo sobre a linha inimiga ao entardecer | ![Dragão cuspindo fogo à noite sobre soldados](docs/imagens/fogo.jpg) Fogo na noite de chuva, refletido no chão molhado |
| ![Dois dragões trocando fogo no ar](docs/imagens/duelo.jpg) Duelo com o dragão vermelho | ![Dragão atacando a muralha rompida do castelo](docs/imagens/castelo.jpg) Muralha rompida, com blocos caindo |
| ![Soldados azuis e vermelhos se chocando no campo](docs/imagens/tropas.jpg) Choque das duas linhas | ![Cavaleiro a pé enfrentando soldados com o dragão ao lado](docs/imagens/ape.jpg) Combate a pé com o dragão no flanco |
| ![Galeão de velas vermelhas navegando no fiorde, refletido na água](docs/imagens/fiorde.jpg) Galeão inimigo no fiorde, com reflexo na água | ![Navio em brasa à noite, com o fogo refletido no mar](docs/imagens/navio.jpg) Navio queimando até a linha d'água |
| ![Vila de casas de enxaimel à beira da baía, com navios ao fundo](docs/imagens/vila.jpg) Vila do porto, com traçado gerado a cada versão do mapa | ![Soldados vermelhos com escudos e piques erguidos](docs/imagens/escudos.jpg) Pelotão inimigo erguendo escudos e piques ao ver o dragão |
| ![Homens de armas azul e vermelho de elmo fechado e cota de armas, com um capitão de chapéu de latão](docs/imagens/homens-de-armas.jpg) Homens de armas dos dois lados e um capitão | ![Cavaleiro de armadura de placas com a espada erguida e o dragão ao fundo](docs/imagens/cavaleiro.jpg) O cavaleiro a pé, de aço polido e saiote azul |
| ![Fachada de casa à noite com janelas acesas mostrando o interior](docs/imagens/janela.jpg) Janelas com cômodo falso, sem geometria atrás do vidro | |
| ![Menu inicial com as opções da batalha](docs/imagens/menu.jpg) Menu | ![Jogo em um celular na horizontal com botões na tela](docs/imagens/celular.jpg) Celular, qualidade baixa |

## Como jogar

### No computador, baixando

1. Clique em **Code**, depois em **Download ZIP**, e extraia a pasta.
2. Abra `index.html` no Chrome, Edge ou Firefox, com a internet ligada.
3. Escolha a hora da batalha, o aparelho, a dificuldade e a qualidade.
4. Clique em **Montar o dragão**.

Não é preciso instalar nada nem abrir um servidor.

### Por um link

No repositório, abra **Settings**, depois **Pages**. Em **Branch**, escolha `main` e a pasta `/ (root)`, e salve. Em alguns minutos o jogo abre no endereço que a página mostrar. Com o link funcionando, dá para jogar também pelo celular.

### Requisitos

- Navegador com WebGL 2 e aceleração de hardware ligada.
- Internet ao abrir, para carregar o three.js e as fontes.
- Teclado e mouse, ou tela de toque.

| Qualidade | Indicada para | Soldados em campo | Sombra | Oclusão e desfoque | Limite de imagem |
|---|---|---|---|---|---|
| Baixa | celular e vídeo integrado | 170 | 1024 | não | 0,72 MP |
| Média | placa de entrada | 280 | 2048 | sim | 1,35 MP |
| Alta | placa dedicada | 420 | 4096 | sim | 2,6 MP |

O jogo mede o tempo de cada quadro e diminui a resolução sozinho quando a placa não acompanha. Para forçar uma qualidade, acrescente `?q=baixa`, `?q=media` ou `?q=alta` ao endereço.

## A batalha

### Objetivos

1. **Destruir as seis catapultas**, atrás da linha inimiga.
2. **Vencer o dragão vermelho.** Ele desce das montanhas quando restam três catapultas, quando a muralha começa a ceder ou depois de quatro minutos.
3. **Romper a muralha.** São necessários 26 blocos derrubados, em qualquer trecho dela ou no portal. Cada portão destruído vale por sete.
4. **Derrotar o senhor do castelo**, que espera no pátio.
5. **Afundar a frota inimiga.** Um galeão, um brigue e duas chalupas de velas vermelhas patrulham o fiorde, a leste do campo.

A ordem é livre, mas o cerco fica mais fácil sem as catapultas atirando.

### O mapa

| Lugar | Onde fica | O que há |
|---|---|---|
| Campo de batalha | centro do vale | as duas linhas, os arqueiros e as estacas |
| Castelo | norte | muralha, torres com balistas, pátio e o senhor do castelo |
| Acampamento inimigo | entre o campo e o castelo | tendas, carroças, catapultas e a reserva |
| Rio congelado | corta o vale de oeste a leste | gelo que derrete com o fogo |
| Vila do porto | leste, na margem da baía | casas de enxaimel, armazéns, cais, poço e uma guarnição inimiga |
| Fiorde | leste, depois da vila | a frota inimiga e dois navios seus |

O relevo das montanhas passa por uma erosão simulada quando a página abre, e o traçado da vila é sorteado por regras de encaixe. Os dois usam sementes fixas, então o mapa é o mesmo em toda partida.

### A frota

| Navio | Vida | Canhões por bordo | Comportamento |
|---|---|---|---|
| Galeão | 900 | 13 | lento, o que mais aguenta e o que mais demora a recarregar |
| Brigue | 520 | 7 | intermediário |
| Chalupa | 300 | 4 | rápida e frágil |

- **Bordadas.** Os navios atiram de través, um bordo por vez, contra o dragão, contra os navios do outro lado e, quando a linha de frente fica ao alcance, contra as tropas em terra. A bala fere o dragão, derruba soldados e abre crateras.
- **Fogo.** O sopro aquece o casco e as velas. O navio pega fogo, as velas queimam de baixo para cima, os mastros caem um a um e o casco afunda.
- **Seus navios.** Um brigue e uma chalupa de velas claras entram pelo canal e trocam tiros com a frota. As balas deles também ferem o dragão vermelho.
- **Sem pouso.** No fiorde o dragão voa rente à água, mas não pousa. Mastros e cascos são obstáculos de verdade.

### Horas e dificuldade

| Escolha | Opções | O que muda |
|---|---|---|
| Hora da batalha | Entardecer, Noite de chuva, Amanhecer | luz, névoa, reflexos e alcance do fogo |
| Dificuldade | Escudeiro, Cavaleiro, Lenda | dano que você e o dragão recebem: 50%, 100% ou 170% |

O melhor tempo de cada dificuldade fica guardado no navegador.

### Quem é quem

| | Seu exército | Inimigos |
|---|---|---|
| Cor | azul | vermelho |
| Escudo e estandarte | cruz clara | faixa preta na diagonal |
| Cota de armas | azul, com debrum dourado e cruz clara no peito | vermelha, com debrum preto e faixa preta no peito |
| Quem comanda | cavaleiro de aço, com capa azul | senhor do castelo, de armadura negra gravada a ouro e capa vermelha |
| Marca sobre o pelotão | círculo azul | triângulo vermelho |
| Mira ao apontar | vira um círculo azul | fica vermelha |
| Dragão | negro | vermelho |
| Navios | velas claras | velas vermelhas |

De perto a cor é de tecido gasto. De longe e à noite ela ganha força, para ler o campo do alto. As formas também são diferentes, para quem não distingue bem as cores.

O fogo do dragão fere os dois lados. Se a mira virar um círculo azul, há gente sua na frente.

Cada tipo de soldado tem o próprio equipamento, e dá para reconhecer o tipo pela silhueta:

- **Homem de armas.** Elmo fechado de topo chato, com cruz de latão, fendas para os olhos e respiros. Cota de malha nos braços e nas pernas, espaldeiras e grevas de placa, cota de armas até o joelho com a barra rasgada, cinto de tachas, espada e escudo.
- **Lanceiro.** Chapéu de ferro de aba larga, gibão acolchoado, pique e escudo.
- **Arqueiro.** Capuz, gibão de couro e arco longo.
- **Capitão.** O mesmo equipamento do pelotão, com o elmo e os ombros em latão.

### Comandar as tropas

Aponte para um lugar do campo e aperte **G**, ou toque em **Tropas** no celular. Uma trompa soa, e os pelotões azuis marcham até lá, com os arqueiros atrás. Apontando para o céu, eles se reúnem em você. A ordem também devolve a coragem de quem estava fugindo.

Se a muralha ainda estiver de pé, as tropas param diante dela e esperam a brecha.

Um pelotão que recebeu ordem sua obedece até o fim da batalha. Os outros decidem sozinhos, como descrito em [Como as tropas pensam](#como-as-tropas-pensam).

## Controles

### Computador

| Situação | Tecla | Ação |
|---|---|---|
| Voo | Mouse | mirar e guiar; para cima, sobe |
| | W / S | bater asas / frear e pairar |
| | A / D | virar |
| | Espaço / Shift | subir / mergulhar |
| | Clique | cuspir fogo |
| | Botão direito | rajada de asas, arremessa soldados e destroços |
| | F | pousar |
| | C | câmera de ombro ou distante |
| Montado no chão | W A S D | andar |
| | Espaço | decolar |
| | Shift | investida, arrebenta muros |
| | Clique | mordida, agarra e arremessa |
| | Botão direito | cauda |
| | Q | garras no chão |
| | E | cuspir fogo |
| | F | desmontar |
| A pé | W A S D / Shift | andar / correr |
| | Clique | espada, sequência de três golpes |
| | Botão direito | bloquear |
| | Espaço | rolar |
| | Q / E / R | ordenar ao dragão: morder, cauda, fogo |
| | F | montar, ou chamar o dragão se estiver longe |
| Sempre | T ou Tab | travar a mira no dragão vermelho, no senhor, em catapulta ou balista |
| | G | mandar as tropas |
| | Esc / M / H | pausa / som / ajuda |

Segurar **W** no chão também faz o dragão decolar: na primeira vez, sempre que o rival estiver no ar ou quando a mira aponta para cima. Com inimigos por perto ele continua andando, para você lutar.

### Celular

O lado esquerdo da tela guia, o lado direito mira, e os botões mudam conforme a situação. O aparelho na horizontal mostra mais do campo.

### Opções

Na pausa dá para ajustar a sensibilidade da mira, o volume e inverter o eixo vertical. As escolhas ficam guardadas.

## Mecânica de voo

O voo troca altura por velocidade. O código está em `passoVoo`, em `js/jogo.js`.

- **Energia.** Mergulhar acelera e subir gasta velocidade. O arrasto cresce com o quadrado da velocidade, e a máxima fica perto de 220 km/h.
- **Fôlego.** Subir com Espaço é o que mais cansa, bater asas na horizontal cansa pouco. Planar e mergulhar recuperam.
- **Curvas.** O dragão inclina o corpo ao virar. Quanto mais rápido, mais aberta a curva, e curva fechada freia.
- **Estol.** Abaixo de uns 40 km/h, sem bater asas, ele perde sustentação e afunda. Com S, abre as asas e paira.
- **Teto.** A altura máxima é a mesma para os dois dragões. Perto das montanhas a tempestade empurra você de volta ao vale.
- **Vento das asas.** Voando baixo, cada batida deita a grama, levanta poeira e derruba soldados.
- **Pouso.** O impacto afunda o solo, abre crateras e arremessa quem estiver embaixo. Rápido demais, machuca.
- **Asas feridas.** Rasgos tiram empuxo e giro e fazem o dragão balançar. Depois de quatro segundos sem levar dano, elas voltam até 70% no ar. O resto só se recupera no chão.

## Duelo no ar

O comportamento do dragão vermelho está em `js/rival.js`. Ele tem 300 pontos de vida, voa na altura em que você consegue alcançá-lo e não sai do vale. A marca dele na tela mostra a distância e avisa se está acima ou abaixo.

| Estado | O que ele faz | Como responder |
|---|---|---|
| Ronda | circula perto de você e às vezes sopra de lado | trave a mira com T e encurte a curva |
| Ataque | vem de frente cuspindo fogo | saia de lado, ou use a rajada de asas para interromper |
| Passagem | cruza por você e se afasta | é a melhor hora para seguir a cauda |
| Fuga | depois de muito dano seguido, foge em zigue-zague | mantenha distância de tiro, sem colar |
| Freada | perseguido de perto, abre as asas para você passar | freie com S e continue atrás |

- **Fogo contínuo** é o que mais fere.
- **Trombada** fere os dois, e fere mais o rival quanto mais rápido você vier.
- **Se você pousar ou estiver a pé**, ele passa rasante e incendeia a linha do voo, inclusive soldados.
- **Vencido**, cai girando em chamas, abre uma cratera, derruba o que houver embaixo e fica no campo até o fim da batalha.

## Combate no chão

**Montado.** O dragão morde, varre com a cauda, crava as garras e investe contra a muralha. A mordida agarra o soldado, sacode e arremessa.

**A pé.** O cavaleiro desce à frente do dragão. Três golpes de espada formam uma sequência, e o terceiro é o mais forte e joga o inimigo longe. O bloqueio só vale de frente. Rolar deixa você imune por um instante.

**O companheiro.** Com você a pé, o dragão luta sozinho pelo flanco, sem ficar entre a câmera e a sua espada. Q, E e R mandam morder, usar a cauda ou queimar o ponto da mira. F chama o dragão de volta.

**O senhor do castelo** tem 420 pontos de vida, apara parte dos golpes de espada e resiste ao fogo, que tira só 30% do normal. Os golpes dele atravessam parte do bloqueio, então role.

## Como as tropas pensam

Cada soldado decide por si duas ou três vezes por segundo, e cada pelotão decide em conjunto a cada meio segundo. O código está em `pensa` e `tatica`, em `js/exercito.js`.

| Situação | O que o pelotão faz |
|---|---|
| Dragão no ar vindo na direção dele | a infantaria ergue os escudos acima da cabeça, os lanceiros apontam os piques para o céu |
| Fogo caindo sobre a tropa | a formação se abre por alguns segundos, para a chama pegar menos gente |
| Pelotão adversário a menos de 70 m | carrega, com uma trompa; pelotões vizinhos entram pelos flancos |
| Dragão pousado por perto | o pelotão inteiro converge sobre ele |
| Infantaria inimiga chegando nos arqueiros | os arqueiros recuam e continuam atirando |
| Capitão morto | todos os soldados do pelotão perdem coragem de uma vez |

- **Escudo erguido** segura cerca de meio segundo de chama. Passada rápida não incendeia a primeira fila, sopro contínuo sim.
- **Piques erguidos** ferem o dragão que passa a menos de sete metros de altura sobre eles.
- **Rasante.** Quem está na linha do voo se joga para o lado. Os mais corajosos e os capitães ficam.
- **Salvas.** Os arqueiros de um pelotão atiram juntos, com meio segundo de espalhamento, e miram à frente do dragão conforme a velocidade dele.
- **Aparo.** Soldados com escudo aparam cerca de um terço dos golpes que vêm de frente.
- **Chão em chamas.** Soldados contornam a grama queimando em vez de atravessar.
- **Capitães.** Cada pelotão de infantaria tem um, mais alto, com elmo de latão e mais vida. Derrubá-lo é o jeito mais rápido de fazer o pelotão fugir.
- **Guarnição do porto.** Um pelotão inimigo guarda a entrada da vila e só sai dali se alguém chegar perto.

## Sistema de dano

| Barra | O que tira | O que devolve |
|---|---|---|
| Dragão | flechas, lanças, piques erguidos, virotes, pedras de catapulta, balas de canhão, fogo do rival, colisões | morder e abater inimigos, ou descansar no chão |
| Asas | flechas, virotes e fogo que acertam a membrana | tempo sem levar dano, no ar até 70% e no chão até o fim |
| Fogo | cada segundo de sopro | tempo sem soprar |
| Fôlego | subir, bater asas, rajada, investida | planar, mergulhar, andar |
| Cavaleiro | espadas, lanças, flechas, fogo, água gelada, queda | alguns segundos sem levar dano |

- **Por parte do corpo.** Golpe na asa rasga a membrana e tira pouca vida. Golpe na cabeça tira 30% a mais.
- **Escudo.** Bloquear de frente deixa passar 6% dos golpes comuns e 30% dos pesados. Pelas costas não protege.
- **Moral.** Soldados que veem companheiros morrer, perdem o capitão, ouvem o rugido ou são cercados pelo fogo fogem.
- **Marcas visíveis.** Sangue, feridas, lama e rasgos aparecem no dragão e na armadura conforme o dano.
- **Derrota.** A batalha acaba se o dragão ou o cavaleiro cair. Dá para voltar à colina e continuar a mesma batalha.

## Mundo que reage

- **Fogo.** Alastra-se pela grama seca conforme o vento, sobe em árvores e madeira e enfraquece com a chuva. O chão queimado fica preto e fosco até o fim da batalha.
- **Rio congelado.** O gelo aguenta as tropas, mas derrete com o fogo, e quem estiver em cima afunda.
- **Solo.** Patas, botas, pousos e explosões deixam marcas com relevo de verdade.
- **Alvenaria.** O castelo tem 3.962 blocos, cada um com resistência própria. Bloco sem apoio cai, vira entulho e serve de rampa.
- **Madeira.** Catapultas, balistas, tendas, carroças e telhados pegam fogo e desabam.
- **Vila.** Casas, armazéns, cais e poço queimam e viram tábuas soltas. As janelas se acendem à noite.
- **Navios.** Casco e velas aquecem, pegam fogo, perdem os mastros e afundam. Molhados pela chuva, demoram mais a acender.
- **Mar.** Reflete céu, montanhas e navios, mostra o fundo raso com a luz ondulando e marca a esteira de cada casco.
- **Clima.** A chuva vai e volta durante a batalha. Molha armaduras e escamas, faz poças e apaga o fogo mais cedo.
- **Destroços.** Pedras, tábuas, escudos, elmos e armas caem, quicam e param como corpos rígidos.

## Como o jogo é feito

Cerca de 1.950 linhas densas de JavaScript, sem compilador nem etapa de montagem. O navegador lê os arquivos na ordem em que aparecem em `index.html`.

### Caminho de um quadro

```mermaid
flowchart TD
  A[Entrada: teclado, mouse, toque] --> B[Câmera e mira]
  B --> C[Regras: voo, chão ou a pé]
  C --> D[Dragão, rival e senhor]
  D --> E[Exército e máquinas de cerco]
  E --> F[Castelo, destroços, fogo e partículas]
  F --> G[Sombras e marcas no solo]
  G --> R[Reflexo do mar, com a câmera espelhada]
  R --> H[Cena em HDR]
  H --> I[Oclusão, névoa, raios de sol, desfoque, rastro e brilho]
  I --> J[Tela e interface]
```

### Onde está cada técnica

| Técnica | Como aparece | Arquivo |
|---|---|---|
| Procedural noise | texturas, relevo, nuvens, ondas e veios de madeira saem de ruído gerado na hora | `js/texturas.js`, `js/base.js`, `js/terreno.js` |
| Displacement | solo deformado por patas, pousos e explosões; escamas com relevo real | `js/terreno.js`, `js/dragao.js` |
| Normal mapping | escamas, pedra, lama, metal amassado, tábuas do casco | `js/texturas.js`, `js/dragao.js` |
| Roughness map | chuva alisa armadura e lama, queimado fica fosco, casco molhado na linha d'água | `js/materiais.js`, `js/terreno.js` |
| Ambient occlusion | frestas da muralha, dobras do corpo | `js/pos.js` |
| Soft directional shadows | sombras de borda suave do sol e da lua, mais largas longe de quem as projeta | `js/materiais.js`, `js/ceu.js` |
| Subsurface scattering | sol atravessando a membrana das asas, as velas e os estandartes | `js/dragao.js`, `js/navios.js` |
| Planar reflection | o mar reflete navios, montanhas, céu e fogo, com uma segunda câmera espelhada | `js/agua.js` |
| Water caustics | luz ondulando no fundo raso e na parte submersa dos cascos | `js/agua.js`, `js/navios.js` |
| Fresnel rim light | contorno claro em dragões, soldados e navios contra a luz; água mais espelhada em ângulo raso | `js/materiais.js`, `js/agua.js` |
| Volumetric fog | névoa rente ao vale, com sombra do sol e brilho do fogo | `js/pos.js` |
| Emissive bloom | fogo, brasas, janelas acesas, lanternas dos navios e rédeas mágicas | `js/pos.js` |
| ACES filmic tone mapping | a imagem em HDR é comprimida pela curva ACES antes de ir para a tela | `js/pos.js` |
| Hydraulic erosion | 76 mil gotas simuladas cavam sulcos e depositam sedimento nas montanhas ao abrir a página | `js/terreno.js` |
| Geometric clipmaps | o terreno é desenhado em anéis, finos perto da câmera e grossos ao longe | `js/terreno.js` |
| Texture splatting | grama, lama, rocha, neve, praia e chão batido misturados por um mapa de pesos | `js/terreno.js` |
| Rayleigh scattering | azul do céu e vermelho do horizonte calculados pelo espalhamento de Rayleigh e de Mie | `js/ceu.js` |
| Image-based lighting | o céu vira mapa de ambiente a cada quatro segundos e ilumina metal, água e escamas | `js/ceu.js`, `js/materiais.js` |
| Crepuscular rays | feixes de sol cortados por montanhas, velas e asas | `js/pos.js` |
| Wingtip vortices | fitas de vapor nas pontas das asas em curvas fechadas e mergulhos | `js/efeitos.js` |
| Shock diamonds | anéis claros em sequência no núcleo do jato de fogo, junto à boca | `js/efeitos.js` |
| Wave function collapse | ruas, casas, praça e cais da vila são encaixados lote a lote por regras de vizinhança | `js/vila.js` |
| Interior mapping | cômodo com piso, teto, parede, móvel e vela atrás das janelas das casas e dos camarotes, sem geometria | `js/vila.js`, `js/cerco.js`, `js/navios.js` |
| Quaternion rotation | orientação do dragão, soldados arremessados, destroços e mastros caindo | `js/jogo.js`, `js/exercito.js`, `js/fisica.js` |
| Depth of field | exército distante desfocado, mais forte a pé | `js/pos.js` |
| Motion blur | asas e câmera em voo | `js/pos.js` |

### Decisões que seguram o desempenho

- **Soldados instanciados.** A pose de cada um é um vetor de 11 números, e a placa de vídeo dobra os membros. Cada soldado tem três versões de malha, escolhidas pela distância.
- **Grade espacial.** Cada soldado só consulta os vizinhos da própria célula, em vez de comparar com todos.
- **Terreno em anéis.** A malha é fina perto da câmera e grossa ao longe.
- **Física simples de propósito.** Os destroços param de ser calculados quando entram em repouso.
- **Resolução dinâmica.** Quando o quadro demora, a imagem diminui antes de o jogo engasgar.
- **Navios em três níveis.** Os triângulos de cada navio estão ordenados por importância. De longe, só o começo da lista é desenhado, e o cordame some.
- **Reflexo barato.** A imagem refletida tem metade ou 70% da resolução, não refaz as sombras e é pulada quando o mar está fora da vista. Na qualidade baixa, o mar reflete só o céu.
- **Erosão uma vez só.** A simulação de gotas roda ao abrir a página, em cerca de meio segundo.

### Arquivos

| Arquivo | Conteúdo |
|---|---|
| `index.html`, `estilo.css` | página, menu e interface |
| `js/inicio.js` | arranque, menu, opções e laço principal |
| `js/jogo.js` | regras: voo, combate, câmeras, dano e objetivos |
| `js/dragao.js` | corpo, materiais, asas e animação do dragão |
| `js/rival.js` | dragão vermelho e duelo |
| `js/humano.js` | cavaleiro, senhor do castelo, capas e armaduras |
| `js/exercito.js` | soldados, pelotões, tática, ordens e flechas |
| `js/cerco.js` | catapultas, balistas, tendas, estandartes, tochas e as construções da vila |
| `js/castelo.js`, `js/fisica.js` | muralha destrutível e destroços |
| `js/terreno.js`, `js/natureza.js` | solo, erosão, fiorde, fogo, gelo, grama e árvores |
| `js/vila.js` | traçado da vila e o trecho de shader das janelas com cômodo falso |
| `js/agua.js` | mar do fiorde: ondas, reflexo, cáusticas e espuma |
| `js/navios.js` | frota: navegação, bordadas, incêndio e naufrágio |
| `js/efeitos.js` | rastros das asas e núcleo do jato de fogo |
| `js/ceu.js` | hora do dia, vento, chuva e relâmpagos |
| `js/texturas.js`, `js/materiais.js` | texturas geradas na placa e base dos materiais |
| `js/pos.js`, `js/particulas.js` | efeitos de imagem e partículas |
| `js/som.js` | som sintetizado |
| `js/hud.js`, `js/entrada.js` | interface, teclado, mouse e toque |
| `js/base.js`, `js/qualidade.js` | matemática comum e níveis de qualidade |
| `dados/` | malhas já esculpidas e navios convertidos |
| `ferramentas/` | escultor e conversor de navios que geram `dados/` |
| `docs/imagens/` | imagens desta página |

### Esculpir de novo

As malhas nascem de campos de distância: formas simples somadas e suavizadas por fórmulas, depois convertidas em triângulos. O corpo do dragão tem 46 mil triângulos, mais 36 mil em chifres, garras e espinhos. O cavaleiro tem 19 mil. Cada tipo de soldado tem três níveis de detalhe, de 2,8 mil a menos de 200 triângulos.

Cada forma pode levar uma `marca`, gravada por vértice, que diz ao shader onde pintar o latão, o elmo fechado e a cota heráldica. A cruz e as fendas do elmo, o brasão, o debrum, o cinto e a filigrana da armadura negra são pintados em `js/humano.js`, nas coordenadas do corpo em repouso. Por isso a borda sai limpa mesmo com poucos triângulos, e trocar um brasão é mexer em uma função (`emblema`).

```
cd ferramentas
npm install
node --max-old-space-size=9000 esculpir.mjs dragao
node esculpir.mjs gente
```

Precisa de Node.js. O resultado substitui os arquivos de `dados/`.

### Trazer navios do Mar de Ferro

Os navios foram modelados no Mar de Ferro, outro jogo do mesmo autor. O conversor abre aquele jogo em um navegador sem janela, recolhe a geometria de cada navio, junta as peças por material, reduz os triângulos e grava `dados/navios.js`.

```
cd ferramentas
npm install
ERRO=.03 node navios.mjs <pasta do mar-de-ferro> galeao,brigue,chalupa
```

Precisa do Playwright instalado na máquina. `ERRO` é a tolerância da redução: quanto menor, mais triângulos. Hoje o galeão tem 38 mil, o brigue 23 mil e a chalupa 15 mil.

## Mudar o jogo

| Para mudar | Onde |
|---|---|
| Número de soldados, sombras e resolução | `QUALIDADES`, em `js/qualidade.js` |
| Cores dos dois exércitos | `COR_LADO`, em `js/base.js` |
| Altura máxima de voo | `TETO`, em `js/base.js` |
| Empuxo, arrasto e fôlego | `passoVoo`, em `js/jogo.js` |
| Vida e agressividade do dragão vermelho | início e `R.passo`, em `js/rival.js` |
| Dano por dificuldade | `DIF`, em `js/inicio.js` |
| Tamanho e posição dos pelotões | `X.monta`, em `js/exercito.js` |
| Distância de carga, alerta e salvas | `tatica`, em `js/exercito.js` |
| Brasões, debrum, cinto e filigrana | `emblema` e `HUMANO_FS`, em `js/humano.js` |
| Equipamento dos soldados e do cavaleiro | `camadas`, em `ferramentas/gente.mjs`, e esculpir de novo |
| Navios de cada lado e suas rotas | `N.monta`, em `js/navios.js` |
| Vida, velocidade e fogo de cada tipo de navio | `FICHA`, em `js/navios.js` |
| Lugar e tamanho da baía | `BAIA`, em `js/terreno.js` |
| Lugar da vila, tamanho do lote e peso de cada peça | `VILA` e `novo(...)`, em `js/vila.js` |
| Força da erosão | `T.erosao`, em `js/terreno.js` |
| Lugar do castelo e da colina inicial | `CASTELO` e `MIRANTE`, em `js/terreno.js` |

Salve o arquivo e recarregue a página. Com `?dbg` no endereço, erros de shader aparecem no console do navegador.

## Problemas comuns

| Sintoma | O que fazer |
|---|---|
| "Este navegador não liberou o WebGL 2" | ligue a aceleração de hardware nas configurações do navegador |
| Jogo lento | escolha **Baixa** no menu, ou abra com `?q=baixa` |
| A página fica na tela de carregamento | confira a internet: o three.js vem de fora |
| O mouse não gira a câmera | clique na tela do jogo; se o navegador negar a captura, leve o mouse até a borda |
| Sem som | clique na tela uma vez, ou aperte M |
| O dragão não sai do chão | segure Espaço, ou corra com W |

## Testes e limites

O que foi testado, de forma automática, em navegador sem placa de vídeo:

- partidas com comandos aleatórios, sem erros;
- fluxo completo: vitória, nova batalha, derrota e retorno;
- duelos com o dragão vermelho nas três dificuldades, com duração entre 45 e 100 segundos;
- abertura direta do arquivo, sem servidor;
- telas de computador e de celular, em pé e na horizontal;
- as três qualidades, incluindo a baixa, que desliga o reflexo do mar e os raios de sol;
- fiorde, frota, vila e tática das tropas conferidos por fotos tiradas do próprio jogo.

Limites conhecidos:

- A taxa de quadros em placas de vídeo reais ainda não foi medida. As regras custam cerca de 1 ms por quadro, e o resto depende da placa. O reflexo do mar desenha a cena uma segunda vez quando a água está à vista.
- É um jogo de navegador com arte gerada por código. As técnicas da tabela acima são as mesmas de jogos grandes, mas em versões enxutas, e o resultado não tem a quantidade de arte feita à mão de uma produção de estúdio.
- O mapa é um só, maior que o da primeira versão. Não há fases separadas.
- Não há partida em rede nem gravação no meio da batalha.
- Controle de videogame ainda não é aceito.

## Créditos

- [three.js](https://threejs.org) 0.180, licença MIT.
- [meshoptimizer](https://github.com/zeux/meshoptimizer), licença MIT, usado só pelo escultor em `ferramentas/`.
- Fontes [Grenze](https://fonts.google.com/specimen/Grenze) e [Grenze Gotisch](https://fonts.google.com/specimen/Grenze+Gotisch), do Google Fonts.
- Os navios vêm do Mar de Ferro, jogo do mesmo autor.
- As demais malhas, as texturas, os sons e o código foram feitos para este projeto. A aparência das armaduras e dos dragões segue imagens de referência escolhidas pelo autor, usadas só como guia de estilo.
