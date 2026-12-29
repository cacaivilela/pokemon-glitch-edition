// Configuração do jogo (hot-swap: salvar aqui recarrega sem reiniciar a partida).
export const CONFIG = {
  // Modo "Glitch Edition": tela corrompida, corrupção no save, MISSINGNO. na grama.
  // Desligado — o jogo roda 100% limpo, sem nenhum efeito que pareça bug.
  glitchMode: false,

  // O MUNDO APODRECE COM A HISTÓRIA (src/systems/mundocorrompe.js): a cada insígnia
  // de Kanto, mais pedaços do mapa corrompidos, soluços na tela e letras trocando
  // nas falas, até o finale quebrar tudo. Vale mesmo com o glitchMode desligado.
  mundoCorrompe: true,

  // Velocidade das animações de batalha (1 = normal, 0 desliga)
  battleAnim: 1,

  // SUSTOS. Ligado, a GLITCH RAID assusta: a tela corrompe cada vez mais
  // conforme você chega perto de um rasgo e dá solavancos sozinha, o rasgo abre
  // com um estouro de ruído, o chefe cresce sacudindo a tela e a casca racha num
  // clarão. Desligado, TUDO ISSO CONTINUA ACONTECENDO — só que sem os efeitos
  // que fazem pular da cadeira: o rasgo abre com um sino curto, a tela não
  // corrompe, o chefe cresce liso e a casca racha com o som normal de pancada.
  //
  // Nada de mecânica muda com esta chave. O rasgo abre na mesma frequência, nos
  // mesmos pontos fracos, o chefe tem o mesmo escudo e o mesmo bug. É só o
  // barulho e o tremor.
  sustos: false,

  // DIA E NOITE (src/systems/ciclo.js). A fase troca a cada `cicloMinutos`, e os
  // últimos `viradaMinutos` dela são a virada: de dia começa a escurecer, de
  // noite começa a amanhecer. `noiteMax` é o quanto o céu escurece na noite
  // fechada — em 0 o ciclo continua acontecendo, mas ninguém vê.
  cicloMinutos: 15,
  viradaMinutos: 5,
  noiteMax: 0.58,
  cavernaEscura: 0.82,     // caverna é escura o dia inteiro; a lanterna abre o buraco

  // SELVAGENS À VISTA. Antes de existir isto, o mato era um lugar vazio que às
  // vezes cuspia uma batalha: o bicho não estava lá, ele ACONTECIA.
  //
  // O ENCONTRO INVISÍVEL POR PASSO NÃO EXISTE MAIS EM LUGAR NENHUM — nem em
  // Kanto, nem dentro da fenda. Batalha selvagem começa ENCOSTANDO num bicho
  // que está na tela: você nele, ou um bravo em você. A antiga `encounterRate`
  // saiu daqui junto; quem manda na frequência agora é `nascer`.
  selvagens: {
    quantos: 5,          // quantos ficam à vista de cada vez
    perto: 12,           // eles vivem neste raio de tiles em volta de você
    passo: 1.2,          // segundos entre um passinho e outro de cada um
    nascer: 2.0,         // segundos entre uma tentativa de nascer e outra
    some: 20,            // longe demais ou parado tempo demais, ele vai embora
    // BRAVOS: os que vêm PRA CIMA de você. QUEM ATACA É DECIDIDO PELA ESPÉCIE,
    // e a lista está em src/data/bravos.js — era um sorteio de 30% em cima de
    // todos, e aí o mesmo pidgey atacava num dia e fugia no outro: a rota não
    // ganhava reputação nenhuma e não dava pra aprender nada andando por ela.
    persegue: 5,         // de quantos tiles um bravo enxerga você
    pressa: 0.55,        // o passo do bravo, em fração do passo normal
    // ARISCOS: batem e correm. Eles fogem de você o tempo todo, mas se você
    // encurralar um — chegar do lado dele — ele te dá um choque e dispara. É o
    // PIKACHU e companhia: não vêm te procurar, mas também não são de apanhar
    // calados. A lista está junto com a dos bravos, em src/data/bravos.js.
    fuga: 0.45,          // o passo do arisco fugindo, em fração do passo normal
    disparada: 4,        // segundos correndo depois de te dar o choque
    // O BOTE, como nos LEGENDS: o bravo que te alcança NÃO abre batalha. Ele
    // bate ali mesmo, no mapa, e pula pra trás. Abrir batalha ao encostar
    // tirava do jogador a única coisa que ele ganhou quando os bichos ficaram
    // visíveis: decidir. Do jeito novo, tomar pancada é a consequência de não
    // ter corrido, e lutar continua sendo escolha sua — é você que encosta.
    // O DANO É EM VOCÊ, e não na sua equipe. Bater no Pokémon do lado fazia dele
    // um escudo — e ele é o seu companheiro, não a sua armadura. Agora quem
    // apanha por não ter corrido é quem não correu.
    vidaMax: 24,         // a sua vida
    dano: 4,             // quanto uma pancada tira de você
    // Quanto a vida volta POR SEGUNDO, andando fora de perigo. A 0,6 são 40
    // segundos pra encher do zero: tempo de atravessar uma rota. Estava em 3,6
    // por engano (o nome dizia "por passo" e a conta multiplicava por 60), e aí
    // ela enchia em dez segundos — o que é o mesmo que não ter vida nenhuma.
    curaPorSegundo: 0.6,
    recuo: 3,            // tiles que ele salta pra trás depois do bote
    respiro: 2.2,        // segundos de carência antes de você poder tomar outra
  },

  // OS ALFA. Um em `alfaOdds` selvagens nasce ALFA, como nos LEGENDS: maior
  // que o normal (o sprite cresce e ganha um contorno vermelho), `alfaNiveis`
  // níveis acima da tabela do lugar, atributos `alfaForca` vezes mais fortes,
  // e SEMPRE bravo — alfa não foge de gente, alfa vem. Derrubar um dá mais
  // experiência (`alfaXp`) e derruba um item do chão dele (`alfaDrops`).
  // Capturado, ele continua alfa: o tamanho, a força e a marca vão junto.
  alfaOdds: 1 / 45,
  alfaNiveis: [6, 12],
  alfaForca: 1.2,
  alfaXp: 1.6,
  alfaDrops: [
    { item: "doce raro", qty: [1, 2], w: 10 },
    { item: "ultra ball", qty: [1, 3], w: 8 },
    { item: "great ball", qty: [2, 4], w: 8 },
    { item: "poção", qty: [2, 4], w: 12 },
  ],

  // AS HORDAS, como em X/Y: um em `hordaOdds` selvagens comuns que você
  // encosta vem com mais da mesma espécie — a horda inteira tem de 3 a 5
  // (`hordaTamanho`), os outros `hordaNiveis` abaixo dele — e a luta é 1 contra
  // todos (src/scenes/grupobattle.js, `horda`). Alfa, shiny, bravo e glitch
  // nunca vêm em horda: esses já são o encontro.
  hordaOdds: 1 / 12,
  // OS SOLTOS (src/systems/soltos.js): a chance de, no mato do lugar onde você
  // soltou um Pokémon, quem nascer ser ELE de volta
  soltoChance: 0.2,
  hordaTamanho: [3, 5],
  hordaNiveis: [1, 4],

  // Shiny solto pela grama de Kanto: 1 em 1024 selvagens vem com a cor trocada.
  // (dentro da fenda a regra é outra: 1 a cada SHINY_EVERY vistos, em extra.js)
  shinyOdds: 1 / 1024,
  // LUMINOSO: a cor mais rara do jogo, 1 em 9999. Ele é sorteado ANTES do
  // shiny e ganha dele — um Pokémon é comum, shiny OU luminoso, nunca dois. Um
  // shiny aparece de vez em quando; um luminoso é a história que o dono conta
  // pros outros, então ele não pode ser "shiny com um extra": ele acende.
  luminosoOdds: 1 / 9999,
  // ...mas só depois desta missão (AS CORES TRAVADAS, src/data/missoes.js):
  // antes dela nenhum bicho nasce shiny. Tirar a linha libera desde o começo.
  shinyMissao: "cores-travadas",

  // OS SPINDAS RAROS: o TODO BRANCO (nenhuma mancha) e o TODO VERMELHO (o corpo
  // inteiro da cor das manchas). Nos jogos de verdade nenhum dos dois existe —
  // aqui, cada Spinda que nasce tem esta chance de ser um deles. Eles são
  // marcados pelo valor de personalidade (o `seed`): é um desses dois números
  // que o desenho reconhece (src/core/assets.js, `spinda`).
  spindaRaros: {
    branco: { chance: 1 / 64, seed: 0x0b4a4c0 },
    vermelho: { chance: 1 / 64, seed: 0xe0e0e0e },
    // o DOS UNOWN (as manchas são as 28 letras, src/data/spinda-unown.js) não
    // nasce no mato: é o prêmio da ARQUEÓLOGA de CARUARU (missão "spinda-unown")
    unown: { chance: 0, seed: 0x0dd0d0d0 },
  },

  // Fragmentos de portal glitch espalhados pelo mundo
  fragmentChance: 0.3,     // chance de aparecer um ao entrar num mapa
  fragmentSeconds: 180,    // 3 minutos dentro da dimensão antes dela fechar

  // Fuga: multiplica a chance da fórmula clássica (1 = original).
  // Em 4, fugir de selvagem é bem mais fácil — chefes continuam sem saída.
  fleeBoost: 4,

  // XP dividido: vencer um Pokémon dá experiência pra equipe inteira,
  // não só pra quem estava lutando.
  shareXp: true,
};
