// OS ESGOTOS DAS CIDADES (dez/2026, pedido do CAIO: "acessíveis por uns bueiros
// escondidos", "um pouquiiinho difíceis de achar"). O de PEWTER foi PROJETADO POR
// ELE em dev/esgoto.html: a planta é cópia de dev/captures/esgoto_pewter.log (mudou
// lá, copiar de novo). Cada esgoto é separado: não vira atalho entre as cidades.
// Letras em src/core/esgotoarte.js; a água subindo em src/systems/enchente.js; o
// jogo (água, ar, tampa do bueiro) em src/systems/esgoto.js.
import { montarGeos } from "./braglitch.js";

const PLANTAS = {
  // o do CAIO
  esgoto_pewter: [
    "#########################################",
    "#########################################",
    "#########################################",
    "#########################################",
    "#########################################",
    "#########################################",
    "##.W......W....##########################",
    "##.W......W....##########################",
    "##.W######W..o,##########################",
    "##.W......W..,,...........###############",
    "##.W......W...............###############",
    "##.#####################EE###############",
    "##.##################.............#######",
    "##.##################...,,...,....#######",
    "##.##################.....,,,.,...#######",
    "#......,,###T########...........E.#######",
    "#......,,.,,~.....###.######,,,...#######",
    "#.l.o.....,,~..q....WB.B,,,..,,,..#######",
    "#.........,,E.......WW*W..WWW.,,..#######",
    "#######.....~.......WBBB..W*W..,..#######",
    "#######.....~.......W.B...WWW..,..#######",
    "############WEWWEWWEW####################",
    "############WEWWEWWEW####################",
    "############WEWWEWWEW####################",
    "############WEWWEWWEW####################",
    "############WEWWEWWEW####################",
    "############W.WW.WW.W####################",
    "############W.WW.WW.W####################",
    "#########################################",
    "#########################################",
    "#########################################",
    "#########################################",
  ],
  esgoto_viridian: [
    "##########################",
    "####l####T######l#########",
    "#........~.......###...###",
    "#..,,,...~...,,..###.*.###",
    "#..,,,...=...,,,.EE....###",
    "#........=...,,,.EE..,,###",
    "#.B......~.......###.,,###",
    "#.BB.....~....o..#########",
    "####..####~~~~~~~~~~~~####",
    "###l..l##~~~~~~~~~~~~~####",
    "#........==.......########",
    "#..q.....==....,,.########",
    "#........~~...,,,,########",
    "#.....o..~~....,,.########",
    "##########################",
  ],
  // o do CAIO (32 canos!): dev/captures/esgoto_cerulean.log
  esgoto_cerulean: [
    "##############################",
    "######TTTTTTTTTTTTTTTTT#######",
    "######.................#######",
    "######.................#######",
    "######.................#######",
    "######.................#######",
    "######.................#######",
    "######.................#######",
    "######..q..............#######",
    "######.~~~~~~~~~~~~~~~.#######",
    "######.TTTTTTTTTTTTTTT.#######",
    "######.................#######",
    "######.................#######",
    "######.~..,,,,.........#######",
    "######.................#######",
    "######....@............#######",
    "######.................#######",
    "######............~~~~~#######",
    "######............~~~~~#######",
    "######............~~~~~#######",
    "##############################",
    "##############################",
  ],
  esgoto_vermilion: [
    "############################",
    "###l####T######l######T##l##",
    "#......#..........#........#",
    "#.q....B..B.BB.B..B..,,,,..#",
    "#......#..B....B..#..,,,,..#",
    "#......#..BBBB.B..#........#",
    "###..###.......B..###EE#####",
    "#......#..B.BBBB..#..EE....#",
    "#..,,..=..B.......=......*.#",
    "#..,,..=..B.,,,,..=..,,....#",
    "#......#..B.,,,,..#..,,....#",
    "##WW####..BBBB.B..##########",
    "##WW####.......B..l#########",
    "#....*.#####################",
    "############################",
  ],
  esgoto_lavender: [
    "###########################",
    "####T#######l########T#####",
    "#.........................#",
    "#..,,.................,,..#",
    "#..,,...EEEEETEEEE....,,..#",
    "#.......E........E........#",
    "#.......E..,,,,..E........#",
    "#..o....E..EEEE..E....o...#",
    "#.......E..E*.E..E........#",
    "#..,,...E..E..E..E....,,..#",
    "#..,,...E..EEEE..E....,,..#",
    "#.......E..,,,,..E........#",
    "#.......E........E........#",
    "#.......EEEEEEEEEE........#",
    "#............q............#",
    "#.........................#",
    "###########################",
  ],
  esgoto_celadon: [
    "##############################",
    "###T##T##T##l###T##T##T###l###",
    "#..~..~..~..#...~..~..~..#...#",
    "#..~..~..~..#...~..~..~..E.*.#",
    "#..=..=..=..=...=..=..=..E...#",
    "#..~..~..~..#...~..~..~..#...#",
    "#..~~~~~~~..#...~~~~~~~..#####",
    "#...........#.,,,........#####",
    "#.,,,...,,..#.,,,...,,,..l####",
    "#.,,,...,,..=.......,,,...####",
    "#...........=.............####",
    "####WW##########..############",
    "####WW####l#####..##l#########",
    "#........#..............######",
    "#..*.....#...,,....q....######",
    "#........#...,,.........######",
    "##############################",
  ],
  esgoto_fuchsia: [
    "#############################",
    "##l####T#######l#####T####l##",
    "#....#...#.........#...#....#",
    "#.q..#...#.#######.#...#.,,.#",
    "#....#...#.#.....#.#...#.,,.#",
    "#..,,E...#.#.#.*.#.W...E....#",
    "#..,,E...#.#.#####.W...E....#",
    "#....#...#.#.......#...#....#",
    "##.###.###.#########.####.###",
    "#......#..............#.....#",
    "#.,,.#.#.,,,.#####.,,.#.,,,.#",
    "#.,,.#...,,,.#...#.,,...,,,.#",
    "#....#.......#.*.#..........#",
    "#....#########...#####EE#####",
    "#............#EEE#...#EE..###",
    "#..,,,.......#...W...#....###",
    "#..,,,...........W........###",
    "#............#...#...#....###",
    "#############################",
  ],
  esgoto_saffron: [
    "################################",
    "###l#####T######l####T######l###",
    "#......#.~........#..~...#.....#",
    "#..,,..#.~..,,,...#..~...#..*..#",
    "#..,,..=.=..,,,...=..=...W.....#",
    "#......#.~........#..~...W.....#",
    "###==####~~~~~~~~~~~~~~~~#######",
    "###==###l~~~~~~~~~~~~~~~~~~~l###",
    "#......#..==......#..==...#....#",
    "#......#..==.,,...#..==...E..*.#",
    "#..q...=..~~.,,...=..~~.,,E....#",
    "#......=..~~......=..~~.,,#..,,#",
    "#......#..~~......#..~~...#..,,#",
    "###WW#####~~#######EE~~#########",
    "###WW###l#~~###l###EE~~#########",
    "#.......#.==......#..==........#",
    "#..*....#.==..,,..W..==...,,...#",
    "#.......#.~~..,,..W..~~...,,...#",
    "#.......#.~~......#..~~........#",
    "################################",
  ],
  esgoto_cinnabar: [
    "##########################",
    "###T#####l#######T####l###",
    "#.....EEEE..,,..#....E...#",
    "#.....EEEE..,,..#....E.*.#",
    "#..,,.EEEE......E....E...#",
    "#..,,.####..o...E..,,#...#",
    "#.....####......#..,,#####",
    "#EEE######EEEE###....#####",
    "#EEE#l####EEEE##l#WW######",
    "#........#.........W...###",
    "#..q..o..=...,,....W.*.###",
    "#........=...,,....#...###",
    "#..,,,...#.........#######",
    "#..,,,...####EE###########",
    "#............EE..*.#######",
    "##########################",
  ],
};

/** O CENTRO DA TERRA (ideia do CAIO: "quando ele afunda o chão debaixo dele quebra
 *  fazendo uma cratera até o centro da terra"). Cai-se pela cratera do esgoto de
 *  CERULEAN; o jato d'água (q) leva de volta. L lava, N o NÚCLEO, # rocha,
 *  , o chão de ossos (onde vivem os FÓSSEIS) */
const CENTRO = [
  "######################",
  "######################",
  "###LLL..,,,,,,..LLL###",
  "##LL....LLLLLL....LL##",
  "##L....LLNNNNLL....L##",
  "##.,,..LNNNNNNL..,,.##",
  "##.,,,.LNNNNNNL.,,,.##",
  "##.,,..LNNNNNNL..,,.##",
  "##L....LLNNNNLL....L##",
  "##LL....LLLLLL....LL##",
  "##L..,,,.....,,....L##",
  "##....q.............##",
  "##LL..............LL##",
  "###LLLL........LLLL###",
  "######################",
];
export const CRATERA = {
  mapa: "esgoto_cerulean", x: 10, y: 15, lado: 2, pessoa: "nao_sabe_nadar", flag: "crateraCerulean", destino: "centro_da_terra", chegada: { x: 10, y: 11 },
  km: 6371, espera: 2,       // quantos segundos ele aguenta afundado até o chão quebrar
  quebrou: ["CRAAAAACK!!! O CHÃO EMBAIXO DELE QUEBROU!", "ABRIU UMA CRATERA ATÉ O CENTRO DA TERRA! A ÁGUA ESTÁ ESCOANDO TODA PRA LÁ!", "E UM AERODACTYL SAIU VOANDO DE LÁ DE DENTRO!!!", "(LÁ DO FUNDO) ...EU TAMBÉM NÃO SEI VOAAAAAAR..."],
};

/** sorteio dos selvagens: [espécies comuns], nível, e a rara com a chance em % */
const bichos = (comuns, min, max, rara, pct) => [
  ...comuns.map((id) => ({ id, min, max, w: (100 - pct) / comuns.length })), { id: rara, min: min + 1, max: max + 1, w: pct },
];

/** por cidade: onde fica a tampa (x, y), quem mora embaixo e os itens (na ordem em
 *  que os * aparecem na planta). Os bichos de PEWTER foi o CAIO que escolheu. */
export const BUEIROS = {
  viridian: { esgoto: "esgoto_viridian", x: 8, y: 5, nome: "VIRIDIAN", selvagens: bichos(["rattata", "zubat", "wooper", "poliwag"], 3, 6, "ditto", 1),
    itens: [["super poção", 1]] },
  pewter_city: { esgoto: "esgoto_pewter", x: 4, y: 2, nome: "PEWTER", selvagens: bichos(["rattata", "emolga", "pachirisu", "tandemaus", "patrat"], 5, 9, "pikachu", 0.3),
    itens: [["doce raro", 1], ["super poção", 2]] },
  cerulean_city: { esgoto: "esgoto_cerulean", x: 7, y: 33, nome: "CERULEAN", selvagens: bichos(["psyduck", "marill", "shellos", "krabby", "lotad"], 10, 14, "feebas", 2),
    itens: [],
    // a pessoa que o CAIO pôs: "um gordo que diz que não sabe nadar" (uma fala por nível da água)
    pessoas: [{ id: "nao_sabe_nadar", sprite: "gordo", dir: "up", falasDaAgua: [
      ["OI! EU VIM VER O ESGOTO...", "SÓ TEM UM PROBLEMA: EU NÃO SEI NADAR!"],
      ["OPA, MOLHOU MEU SAPATO!", "EU JÁ FALEI QUE NÃO SEI NADAR?"],
      ["A ÁGUA TÁ NA MINHA CANELA! EU NÃO SEI NADAR!"],
      ["TÁ NA CINTURA! NA CINTURA!!!", "EU NÃO SEI NADAAAAR!"],
      ["GLUB! NÃO SEI... GLUB... NADAR! GLUB!"],
    ] }] },
  vermilion_city: { esgoto: "esgoto_vermilion", x: 40, y: 7, nome: "VERMILION", selvagens: bichos(["voltorb", "magnemite", "tynamo", "grimer"], 14, 18, "toxel", 3),
    itens: [["super poção", 3], ["doce raro", 1]] },
  lavender_town: { esgoto: "esgoto_lavender", x: 12, y: 3, nome: "LAVENDER", selvagens: bichos(["gastly", "misdreavus", "shuppet", "zubat"], 18, 22, "litwick", 5),
    itens: [["doce raro", 2]] },
  celadon_city: { esgoto: "esgoto_celadon", x: 55, y: 20, nome: "CELADON", selvagens: bichos(["grimer", "koffing", "trubbish", "gulpin"], 20, 24, "muk", 3),
    itens: [["hiper poção", 1], ["doce raro", 1]] },
  fuchsia_city: { esgoto: "esgoto_fuchsia", x: 2, y: 5, nome: "FUCHSIA", selvagens: bichos(["ekans", "croagunk", "stunky", "koffing"], 26, 30, "weezing", 3),
    itens: [["ultra ball", 3], ["doce raro", 1]] },
  saffron_city: { esgoto: "esgoto_saffron", x: 26, y: 10, nome: "SAFFRON", selvagens: bichos(["abra", "meowth", "trubbish", "murkrow", "varoom"], 28, 32, "porygon", 1),
    itens: [["hiper poção", 2], ["ultra ball", 3], ["doce raro", 1]] },
  cinnabar_island: { esgoto: "esgoto_cinnabar", x: 12, y: 2, nome: "CINNABAR", selvagens: bichos(["slugma", "numel", "salandit", "houndour"], 34, 38, "magcargo", 3),
    itens: [["doce raro", 1], ["hiper poção", 3], ["pepita grande", 1]] },
};
export const BUEIRO_TEXTO = {
  achou: "TEM UMA TAMPA DE BUEIRO AQUI, MEIO ESCONDIDA! SAI UMA FUMACINHA DELA...", abrir: "ABRIR A TAMPA?", sim: ["ABRIR", "NÃO"],
  abriu: "CRRRREC... A TAMPA ABRIU! UMA ESCADA DESCE PRO ESGOTO.", emCima: "TEM UMA TAMPA DE BUEIRO EMBAIXO DE VOCÊ! SAIA DE CIMA PRA ABRIR.",
};
export const flagDoBueiro = (cidade) => `bueiro_${cidade}`;

/** onde está uma letra na planta, na ordem de leitura */
const onde = (id, letra) => PLANTAS[id].flatMap((l, y) => [...l].flatMap((c, x) => (c === letra ? [{ x, y }] : [])));

/** monta os esgotos e liga cada um na tampa da cidade dele (a porta da cidade só
 *  existe com a tampa aberta: `warpAt` no overworld) */
export function montarEsgotos(kanto) {
  if (!kanto) return {};
  const out = montarGeos(kanto, { plantas: PLANTAS, interiores: {}, cidadePadrao: "pewter_city", marca: {},
                                  temas: Object.fromEntries(Object.keys(PLANTAS).map((id) => [id, "esgoto"])) });
  Object.assign(out, montarGeos(kanto, { plantas: { [CRATERA.destino]: CENTRO }, interiores: {}, cidadePadrao: "cerulean_city", marca: {}, temas: { [CRATERA.destino]: "centro" } }));
  const centro = out[CRATERA.destino];
  centro.tags = CENTRO.join("").replace(/[LN#]/g, "1").replace(/,/g, "2").replace(/[^12]/g, "0");
  centro.warps = centro.warps.map((w) => ({ ...w, to: CRATERA.mapa, toWarp: 0 }));       // o jato te põe na escada do esgoto
  for (const [cidade, b] of Object.entries(BUEIROS)) {
    const geo = kanto[cidade];
    if (!geo || !out[b.esgoto]) continue;
    if (!geo.warps.some((w) => w.bueiro)) geo.warps.push({ x: b.x, y: b.y, to: b.esgoto, toWarp: 0, bueiro: true });
    const i = geo.warps.findIndex((w) => w.bueiro);
    out[b.esgoto].warps = out[b.esgoto].warps.map((w) => ({ ...w, to: cidade, toWarp: i }));
  }
  return out;
}

export const CONTEUDO_ESGOTOS = Object.fromEntries(Object.entries(BUEIROS).map(([cidade, b]) => {
  const q = onde(b.esgoto, "q")[0];
  return [b.esgoto, {
    name: `ESGOTO DE ${b.nome}`, music: "bragChapada", interior: true, comSelvagens: true, esgoto: cidade, encounters: b.selvagens,
    spawn: { x: q.x + 1, y: q.y, dir: "down" }, signs: {}, lockedWarps: {},
    npcs: onde(b.esgoto, "*").map(({ x, y }, i) => ({ id: `${b.esgoto}_item_${i}`, x, y, sprite: "ball", gift: { item: b.itens[i][0], qty: b.itens[i][1] } }))
      .concat(onde(b.esgoto, "@").map(({ x, y }, i) => ({ ...b.pessoas?.[i], x, y })).filter((n) => n.id)),
  }];
}));
/** O CARA MAIS PESADO DO MUNDO (src/systems/pancudo.js): a história é do CAIO */
export const PANCUDO = {
  centro: CRATERA.destino, furo: { x: 12, y: 11 }, flag: "furoCentro",
  saida: { mapa: "sao_lucario", x: 16, y: 13 }, largada: { x: 17, y: 13 },
  trechos: [{ mapa: "sao_lucario", sai: "up" }, { mapa: "rota_br101", sai: "right" }, { mapa: "floripa", ate: { x: 18, y: 13 } }],
  voltou: "pancudoVoltou",   // caiu de novo: está no centro da Terra outra vez
  passo: 3.6,                // segundos por tile: 1 m a cada 3,6 s = 1 km/h
  premio: "sobras",
  // o KABOOM (src/systems/kaboom.js): 5 s depois do conserto ele volta voando
  kaboom: {
    mapa: "floripa", veio: "povo0", flag: "pancudoBoom", espera: 5, telhado: { mapa: "pallet", x: 14.5, y: 10 },
    fim: ["PREFEITO: OBRIGADO, MACHAMP! EU SÓ VIM VER O BURACO... E VIREI A TAMPA DELE!", "EU VOLTEEEEI! LÁ EMBAIXO TAVA MUITO QUENTE!", "UÉ... TINHA UM VÉIO AQUI. CADÊ ELE?"], fimSemVeio: ["PREFEITO: OBRIGADO, MACHAMP! EU SÓ VIM VER O BURACO... E VIREI A TAMPA DELE!", "EU VOLTEEEEI! LÁ EMBAIXO TAVA MUITO QUENTE!"],
    depois: ["O CENTRO DA TERRA ME CUSPIU DE VOLTA! ACHO QUE EU ERA PESADO DEMAIS PRA ELE.", "VOCÊ VIU UM VÉIO POR AÍ? ELE TAVA BEM AQUI..."],
    veioFala: ["SOCORRO! EU TAVA EM FLORIPACHIRISU, CAIU UM HOMEM DO CÉU...", "...E EU VIM PARAR NO TELHADO DO CARVALHO! ALGUÉM TEM UMA ESCADA?"],
  },
  falas: {
    centro: ["MINHA PANÇA TÁ AQUI, MAS A ÁGUA NÃO!", "OPA... O CHÃO TÁ FAZENDO UM BARULHO ESTRANHO..."],
    saiu: ["POP! VOCÊS SAÍRAM DO OUTRO LADO DO MUNDO: BRAGLITCH!", "O BURACO SE FECHOU. (PRA VOLTAR PRA KANTO, TEM O BARCO DO PÍER.)", "E O HOMEM JÁ SAIU CORRENDO... A 1 KM POR HORA!"],
    saiuDeNovo: ["POP! VOCÊ SAIU DO OUTRO LADO DO MUNDO DE NOVO: BRAGLITCH!"],
    correndo: ["PUF... PUF... TÔ CORRENDO A 1 KM POR HORA!", "PARECE QUE EU TÔ CARREGANDO UM SNORLAX NAS COSTAS!", "VOU ATÉ FLORIPACHIRISU ME REGISTRAR COMO O CARA MAIS PESADO DO MUNDO!"],
    caiuDeNovo: ["POP! A PANÇA DESENTALOU E ELE CAIU ATÉ O CENTRO DA TERRA... DE NOVO!", "(LÁ DE BAIXO) EU SÓ PESO 999 BILHÕES DE QUIIIIIIIIIIIIIILOOOOOOOOOOOOOOS!"],
    buraco: ["UM BURACO DO TAMANHO EXATO DE UMA PANÇA. VAI ATÉ O CENTRO DA TERRA!"],
    noCentroDeNovo: ["OI DE NOVO! ENTALEI, MAS PASSEI!", "EU SÓ PESO 999 BILHÕES DE QUIIIIIIIIIIIIIILOOOOOOOOOOOOOOS!"],
    machop: ["MACHOP! MACHOP! (ELES ESTÃO CONSERTANDO O CHÃO QUE RACHOU.)"],
    aviso: "ALGUÉM CHEGOU EM FLORIPACHIRISU!",
    chegou: ["CHEGUEI!!! PUF... PUF... PUF...", "ESTÁ REGISTRADO: EU SOU O CARA MAIS PESADO DO MUNDO! OLHA A MEDALHA!", "VOCÊ ESTÁ COMIGO DESDE O ESGOTO. PEGA AS MINHAS SOBRAS!"],
    premio: "VOCÊ GANHOU SOBRAS!",
    depois: ["O CARA MAIS PESADO DO MUNDO SOU EU!", "AGORA SÓ FALTA APRENDER A NADAR."],
  },
};
CONTEUDO_ESGOTOS[CRATERA.destino] = {
  name: "CENTRO DA TERRA", music: "bragChapada", interior: true, comSelvagens: true, signs: {}, lockedWarps: {}, spawn: { ...CRATERA.chegada, dir: "down" },
  // "lá vai ter vários pokémons fósseis" (o CAIO); o AERODACTYL é o raro
  encounters: bichos(["omanyte", "kabuto", "lileep", "anorith", "cranidos", "shieldon", "tirtouga", "archen", "tyrunt", "amaura"], 25, 32, "aerodactyl", 5),
  npcs: [{ id: "caiu_no_centro", x: 12, y: 11, dir: "left", sprite: "gordo",
           panca: true, someComFlag: "furoCentro", lines: PANCUDO.falas.centro },
         { id: "voltou_pro_centro", x: 8, y: 11, dir: "right", sprite: "gordo", comFlag: PANCUDO.voltou, someComFlag: PANCUDO.kaboom.flag, lines: PANCUDO.falas.noCentroDeNovo }],
};
/** o VÉIO no telhado do laboratório (PALLET): fala-se com ele por trás ou pela frente do
 *  prédio, longe da porta. Quem desenha ele é src/systems/kaboom.js. */
export const VEIO_NO_TELHADO = [{ y: 10, w: 6 }, { y: 13, w: 3 }].map(({ y, w }, i) => (
  { id: `veio_telhado_${i}`, x: 13, y, area: { w, h: 1 }, dir: "down", sprite: "velho", invisivel: true, comFlag: PANCUDO.kaboom.flag, lines: PANCUDO.kaboom.veioFala }));
