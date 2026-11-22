// O PROJETO FUSÃO DA EQUIPE ROCKET — ideia do CAIO (14/nov/2026), tipo a
// LUSAMINE com o NIHILEGO: a ROCKET quer FUNDIR PESSOAS COM POKÉMON.
//
// Acontece ANTES da LIGA, no ESCONDERIJO ROCKET (embaixo do cassino de
// CELADON). Em cada andar um CAPANGA já entrou na máquina e virou meio
// pokémon; no B4F o GIOVANNI se funde com o MEWTWO. Luta EM TURNOS: o capanga
// não "envia" ninguém — ele mesmo é o pokémon. Ganhou, a fusão se desfaz.
// Escolhas dele: capangas + GIOVANNI com MEWTWO, turnos, antes da Liga.
//
// DESENHOS (o jogo lê direto de dev/captures/<id>.png, que é onde o
// dev/pixelart.html?nome=<id> salva):
//   GIOVANNI-MEWTWO → do CAIO
//   os 6 CAPANGAS (ZUBAT, KOFFING, EKANS, GRIMER, MEOWTH, RATTATA) → meus, pixel por pixel em cima do
//     sprite do bicho: python3 tools/capangas/desenhos.py (pedido dele)
// Sem arquivo, aparece a arte provisória (placeholder).
//
// Depois do GIOVANNI: o MEWTWO foge (vai morar na GRUTA DE CERULEAN), o
// GIOVANNI some do esconderijo e continua líder de VIRIDIAN — o fim da
// ROCKET de vez é na FÁBRICA (src/data/fabrica.js), depois da Liga.

const ESPECIE = (id, dex, name, types, [hp, atk, def, spa, spd, spe], learnset, dexText, placeholder) => ({
  id, dex, name, types, base: { hp, atk, def, spa, spd, spe }, bst: hp + atk + def + spa + spd + spe,
  foreign: true, catchRate: 0, xpYield: 200, learnset, dexText, placeholder,
  // o desenho que o CAIO salva no dev/pixelart.html entra direto no jogo
  spriteUrl: `dev/captures/${id}.png`,
  fusaoRocket: true,
});

export const FUSOES_ROCKET = {
  giovannimewtwo: ESPECIE("giovannimewtwo", 1160, "GIOVANNI-MEWTWO", ["PSÍQUICO", "TERRA"], [116, 120, 95, 150, 95, 124],
    [[1, "confusao"], [1, "encarar"], [1, "magnitude"], [10, "psiquico"], [20, "escavar"], [28, "barreira"],
     [34, "cortepsiquico"], [40, "terremoto"], [46, "pulsosombrio"], [50, "psicorruptura"]],
    "O CHEFE DA EQUIPE ROCKET DENTRO DO MEWTWO. A CABEÇA PENSA COMO O GIOVANNI, O PODER É DO MEWTWO. O MEWTWO NÃO QUERIA. DÁ PRA VER NOS OLHOS.",
    { shape: "lagarto", tint: "#9a70c8" }),
  capangazubat: ESPECIE("capangazubat", 1161, "CAPANGA-ZUBAT", ["VENENO", "VOADOR"], [70, 72, 60, 50, 60, 95],
    [[1, "mordida"], [1, "picadadeveneno"], [1, "ataquedeasa"], [20, "poderdeacido"], [26, "cortedear"],
     [32, "caudavenenosa"], [38, "lodo"], [44, "laminadear"]],
    "UM CAPANGA COM ASAS DE MORCEGO NAS COSTAS E SEM OLHO NENHUM. AINDA USA O BONÉ. NÃO ENXERGA NADA: SE GUIA GRITANDO \"ROCKET!\" E ESPERANDO O ECO.",
    { shape: "roedor", tint: "#6a78c0" }),
  capangakoffing: ESPECIE("capangakoffing", 1162, "CAPANGA-KOFFING", ["VENENO"], [80, 70, 95, 70, 60, 50],
    [[1, "investida"], [1, "picadadeveneno"], [1, "toxico"], [20, "poderdeacido"], [28, "armaduraacida"],
     [34, "jatovenenoso"], [40, "arroto"], [46, "ondadelodo"]],
    "A BARRIGA DO CAPANGA VIROU UMA BOLA DE GÁS ROXA, CHEIA DE CRATERA. FLUTUA SEM QUERER E SOLTA FUMAÇA QUANDO RI. NINGUÉM QUER FICAR PERTO.",
    { shape: "tartaruga", tint: "#8a6aa0" }),
  capangaekans: ESPECIE("capangaekans", 1163, "CAPANGA-EKANS", ["VENENO"], [70, 85, 65, 55, 65, 80],
    [[1, "mordida"], [1, "picadadeveneno"], [1, "encarar"], [20, "presavenenosa"], [26, "sprayacido"],
     [32, "triturar"], [38, "jatovenenoso"], [44, "tirodeimundicie"]],
    "AS PERNAS DO CAPANGA VIRARAM UM RABO DE COBRA ROXO. ANDA SE ARRASTANDO E SIBILANDO O LEMA DA EQUIPE ROCKET: \"PREPARE-SSSSE...\"",
    { shape: "lagarto", tint: "#9a5ab0" }),
  capangagrimer: ESPECIE("capangagrimer", 1164, "CAPANGA-GRIMER", ["VENENO"], [95, 80, 60, 60, 80, 40],
    [[1, "tapadelama"], [1, "picadadeveneno"], [1, "endurecer"], [20, "lodo"], [26, "bombadelama"],
     [32, "bombadelodo"], [38, "arroto"], [44, "tirodegosma"]],
    "UM CAPANGA DERRETENDO EM LODO ROXO. SÓ O BONÉ E O \"R\" DA CAMISA AINDA BOIAM NA GOSMA. ONDE ELE PASSA, O CHÃO DO ESCONDERIJO FICA GRUDENTO.",
    { shape: "tartaruga", tint: "#7a5a8a" }),
  capangameowth: ESPECIE("capangameowth", 1165, "CAPANGA-MEOWTH", ["NORMAL"], [70, 80, 60, 50, 60, 100],
    [[1, "arranhao"], [1, "mordida"], [1, "encarar"], [20, "ladrao"], [26, "fachada"],
     [32, "golpebaixo"], [38, "talhonoturno"], [44, "jogosujo"]],
    "UM CAPANGA COM BIGODE DE GATO E A MOEDA DO MEOWTH GRUDADA NO BONÉ. QUIS SER O \"MEOWTH QUE FALA\" DA EQUIPE ROCKET. NÃO APRENDEU A FALAR: SÓ MIA.",
    { shape: "roedor", tint: "#e8d080" }),
  capangarattata: ESPECIE("capangarattata", 1166, "CAPANGA-RATTATA", ["NORMAL"], [60, 85, 55, 40, 55, 105],
    [[1, "investida"], [1, "ataquerapido"], [1, "rabodeabano"], [20, "mordida"], [26, "fachada"],
     [32, "triturar"], [38, "golpebaixo"], [44, "debaterse"]],
    "O CAPANGA MAIS BAIXINHO DA EQUIPE ROCKET VIROU RATO. RÓI OS CABOS DO ESCONDERIJO E A LUZ CAI TODA HORA. O CHEFE NÃO SABE QUE É ELE.",
    { shape: "roedor", tint: "#a070b8" }),
  // a fusão que NÃO deu certo (ideia do CAIO): o SNORLAX nem entrou na máquina,
  // o capanga só ficou supergordo
  capangasnorlax: ESPECIE("capangasnorlax", 1167, "CAPANGA-SNORLAX", ["NORMAL"], [160, 95, 70, 40, 100, 20],
    [[1, "tapa"], [1, "encarar"], [1, "cabecada"], [20, "pancada"], [26, "pisotear"],
     [32, "golpedecorpo"], [38, "prensacorporal"], [44, "martelopesado"], [50, "gigaimpacto"]],
    "A FUSÃO QUE NÃO DEU CERTO. O SNORLAX DORMIU NA PORTA DA MÁQUINA E NÃO ENTROU, MAS A MÁQUINA LIGOU MESMO ASSIM. O CAPANGA SAIU GORDO, COM FOME E COM SONO. A CAMISA NÃO FECHA MAIS.",
    { shape: "tartaruga", tint: "#6a6a80" }),

  // O POVO DE KANTO (pedido do CAIO, 15/nov/2026 — a ENFERMEIRA JOY com a JYNX é dele):
  // a ROCKET testou a máquina em quem mora em CELADON, em cima do esconderijo.
  // Desenhos meus, pixel por pixel: tools/povo/desenhos.py (batalha) e tools/povo/andar.py (mapa)
  enfermeirajynx: ESPECIE("enfermeirajynx", 1168, "ENFERMEIRA-JYNX", ["GELO", "PSÍQUICO"], [105, 50, 45, 105, 95, 90],
    [[1, "tapa"], [1, "beijodrenante"], [1, "confusao"], [20, "ventogelado"], [26, "beijodefada"],
     [32, "psiquico"], [38, "raiodegelo"], [44, "nevasca"]],
    "A ENFERMEIRA DO CENTRO POKÉMON DE CELADON COM A CARA E A VOZ DE UMA JYNX. AINDA QUER CUIDAR DOS POKÉMON... MAS AGORA CURA COM UM BEIJO GELADO. NINGUÉM QUER.",
    { shape: "lagarto", tint: "#f0a0c8" }),
  policialgrowlithe: ESPECIE("policialgrowlithe", 1169, "POLICIAL-GROWLITHE", ["FOGO"], [75, 95, 60, 65, 60, 95],
    [[1, "mordida"], [1, "encarar"], [1, "brasa"], [20, "mordidadefogo"], [26, "rodadefogo"],
     [32, "presadefogo"], [38, "lancachamas"], [44, "investidaflamejante"]],
    "UM POLICIAL COM ORELHA E RABO DE GROWLITHE. FAREJA BANDIDO DE LONGE, MAS LATE PRA TODO MUNDO, ATÉ PRA QUEM NÃO FEZ NADA. A ROCKET ACHOU ENGRAÇADO.",
    { shape: "roedor", tint: "#f09848" }),
  pescadormagikarp: ESPECIE("pescadormagikarp", 1170, "PESCADOR-MAGIKARP", ["ÁGUA"], [60, 40, 75, 35, 55, 90],
    [[1, "investida"], [1, "debaterse"], [1, "pistoladagua"], [20, "bolhas"], [26, "jatodagua"],
     [32, "pulsodagua"], [38, "cachoeira"], [44, "hidrobomba"]],
    "O PESCADOR PASSOU A VIDA PESCANDO MAGIKARP, E AGORA É UM. FICA PULANDO NA BEIRA DO LAGO DE CELADON. SE NINGUÉM PEGAR ELE NO ANZOL, ELE FICA OFENDIDO.",
    { shape: "lagarto", tint: "#f07040" }),
  montanhistageodude: ESPECIE("montanhistageodude", 1171, "MONTANHISTA-GEODUDE", ["PEDRA", "TERRA"], [80, 95, 115, 35, 45, 30],
    [[1, "investida"], [1, "endurecer"], [1, "jogarpedra"], [20, "magnitude"], [26, "tumbadepedra"],
     [32, "deslizamento"], [38, "terremoto"], [44, "explosao"]],
    "O MONTANHISTA QUE SUBIA TODA MONTANHA VIROU PEDRA. A BARBA CONTINUA. AGORA ELE ESCALA OS OUTROS: SE DEITAR NO CHÃO, ELE SOBE EM VOCÊ.",
    { shape: "tartaruga", tint: "#a8a08c" }),
  velhoslowpoke: ESPECIE("velhoslowpoke", 1172, "VELHO-SLOWPOKE", ["ÁGUA", "PSÍQUICO"], [110, 60, 70, 75, 70, 15],
    [[1, "investida"], [1, "confusao"], [1, "pistoladagua"], [20, "cabecada"], [26, "pulsodagua"],
     [32, "cabecadazen"], [38, "psiquico"], [44, "agualamacenta"]],
    "O VELHINHO JÁ ERA DEVAGAR. FUNDIDO COM UM SLOWPOKE, LEVA TRÊS DIAS PRA PERCEBER QUE FOI FUNDIDO. AINDA NÃO PERCEBEU.",
    { shape: "tartaruga", tint: "#f08ca0" }),
};

// quem luta, onde fica, e o que diz. `fusao` = a espécie que o capanga virou;
// `pokemon` = o bicho que sai voando quando a fusão desfaz.
export const PROJETO_FUSAO = {
  capangas: [
    { mapa: "rocket_hideout_b1f", x: 13, y: 9, dir: "down", fusao: "capangazubat", pokemon: "ZUBAT", nivel: 28,
      fala: ["...ROCKET! ...ROCKET! (ELE ESTÁ ESCUTANDO O ECO.)", "TE ACHEI, PIRRALHO! EU NÃO TENHO POKÉMON... EU SOU O POKÉMON!"],
      entra: "O CAPANGA ABRIU AS ASAS DE ZUBAT!",
      desfaz: ["A FUSÃO DO CAPANGA SE DESFEZ!", "O ZUBAT SAIU VOANDO PRA LONGE DELE.", "CAPANGA: MINHAS ASAS... O CHEFE DISSE QUE ERA PRA SEMPRE!"] },
    { mapa: "rocket_hideout_b2f", x: 16, y: 6, dir: "left", fusao: "capangakoffing", pokemon: "KOFFING", nivel: 30,
      fala: ["CAPANGA: COF, COF! O PROJETO FUSÃO DEU CERTO! OLHA A MINHA BARRIGA!", "CAPANGA: O CHEFE DISSE: PRIMEIRO OS CAPANGAS, DEPOIS... TODO MUNDO DE KANTO!"],
      entra: "O CAPANGA ENCHEU A BARRIGA DE GÁS DE KOFFING!",
      desfaz: ["A FUSÃO DO CAPANGA SE DESFEZ!", "O KOFFING SAIU FLUTUANDO, ALIVIADO.", "CAPANGA: ...EU ESTOU COM FOME. FAZ TRÊS DIAS QUE EU SÓ COMIA FUMAÇA."] },
    { mapa: "rocket_hideout_b3f", x: 8, y: 9, dir: "right", fusao: "capangaekans", pokemon: "EKANS", nivel: 32,
      fala: ["CAPANGA: PREPARE-SSSSE PARA ENCRENCA...", "CAPANGA: NO ANDAR DE BAIXO O CHEFE ESSSSTÁ ENTRANDO NA MÁQUINA GRANDE. COM O MEWTWO!"],
      entra: "O CAPANGA SE ENROLOU NO RABO DE EKANS!",
      desfaz: ["A FUSÃO DO CAPANGA SE DESFEZ!", "O EKANS SE ARRASTOU PRA FORA E SUMIU NUM BURACO.", "CAPANGA: TENHO PERNAS DE NOVO! ...CADÊ MEU SAPATO?"] },
    { mapa: "rocket_hideout_b4f", x: 8, y: 15, dir: "right", fusao: "capangagrimer", pokemon: "GRIMER", nivel: 34,
      fala: ["CAPANGA: BLUB... NINGUÉM PASSA! O CHEFE ESTÁ NO MEIO DA FUSÃO!", "CAPANGA: SE O MEWTWO E O CHEFE VIRAREM UM SÓ... NINGUÉM PARA A EQUIPE ROCKET!"],
      entra: "O CAPANGA DERRETEU NO LODO DE GRIMER!",
      desfaz: ["A FUSÃO DO CAPANGA SE DESFEZ!", "O GRIMER ESCORREU PRO RALO.", "CAPANGA: ARGH... TÔ TODO GRUDENTO AINDA."] },
    { mapa: "rocket_hideout_b1f", x: 5, y: 17, dir: "right", fusao: "capangarattata", pokemon: "RATTATA", nivel: 27,
      fala: ["CAPANGA: QUIIIC! QUEM DEIXOU ESSE PIRRALHO ENTRAR?!", "CAPANGA: EU FUI O PRIMEIRO A ENTRAR NA MÁQUINA. ERA PRA EU FICAR FORTE... FIQUEI COM DENTE GRANDE."],
      entra: "O CAPANGA RANGEU OS DENTES DE RATTATA!",
      desfaz: ["A FUSÃO DO CAPANGA SE DESFEZ!", "O RATTATA CORREU PRO BURACO DA PAREDE.", "CAPANGA: ...ROER CABO ERA GOSTOSO. NÃO CONTA PRA NINGUÉM."] },
    { mapa: "rocket_hideout_b2f", x: 20, y: 15, dir: "left", fusao: "capangameowth", pokemon: "MEOWTH", nivel: 31,
      fala: ["CAPANGA: MIAU! ISSO MESMO! AGORA EU SOU O MEOWTH DA EQUIPE ROCKET!", "CAPANGA: FALAR EU AINDA NÃO SEI... MIAU... MAS PAGAR DÍVIDA COM MOEDA EU JÁ CONSIGO!"],
      entra: "O CAPANGA PUXOU AS GARRAS DE MEOWTH!",
      desfaz: ["A FUSÃO DO CAPANGA SE DESFEZ!", "O MEOWTH PULOU FORA E LEVOU A MOEDA JUNTO.", "CAPANGA: EI! A MOEDA ERA MINHA! ...NÃO, ERA DELE MESMO."] },
    { mapa: "rocket_hideout_b3f", x: 13, y: 21, dir: "down", fusao: "capangasnorlax", pokemon: "SNORLAX", nivel: 33,
      fala: ["CAPANGA: ZZZ... ZZZ... HÃ?! QUEM TÁ AÍ?", "CAPANGA: EU ENTREI NA MÁQUINA PRA FICAR FORTE IGUAL UM SNORLAX...",
        "CAPANGA: MAS O SNORLAX DORMIU NA PORTA E NÃO ENTROU. EU SÓ FIQUEI GORDO! E COM FOME!", "CAPANGA: SAI DA FRENTE, QUE EU VOU SENTAR EM VOCÊ!"],
      entra: ["O CAPANGA TENTOU LEVANTAR...", "...DEMOROU UM POUCO...", "O CAPANGA-SNORLAX LEVANTOU! O CHÃO TREMEU!"],
      desfaz: ["O CAPANGA CAIU SENTADO. O CHÃO TREMEU DE NOVO.", "...A FUSÃO NÃO DESFEZ. NÃO TINHA FUSÃO PRA DESFAZER!",
        "O SNORLAX DE VERDADE CONTINUA DORMINDO LÁ NA PORTA DA MÁQUINA.", "CAPANGA: TUDO BEM... EU NEM QUERIA LUTAR. TEM ALGUM LANCHE AÍ?"] },
  ],
  // O POVO DE KANTO fundido, nas ruas de CELADON. `pessoa` = o boneco de volta
  povo: [
    { mapa: "celadon_city", x: 47, y: 13, dir: "down", fusao: "enfermeirajynx", pessoa: "enfermeira", nome: "ENFERMEIRA JOY", nivel: 30,
      fala: ["(OS OLHOS DA ENFERMEIRA ESTÃO GIRANDO...)", "ENFERMEIRA: ...BEM-VINDO... AO CENTRO... POKÉMON...",
        "ENFERMEIRA: ...A EQUIPE ROCKET... MANDA... BATALHAR... MUAH..."],
      entra: ["A ENFERMEIRA JOY ESTÁ FUNDIDA COM UMA JYNX!", "ELA ESTÁ HIPNOTIZADA PELA EQUIPE ROCKET!", "ELA MANDOU UM BEIJO GELADO!"],
      desfaz: ["A FUSÃO SE DESFEZ! A JYNX SAIU DANÇANDO.", "A HIPNOSE QUEBROU! A ENFERMEIRA PISCOU OS OLHOS.",
        "ENFERMEIRA: ...ONDE EU ESTOU? UNS HOMENS DE PRETO ME LEVARAM PRA UMA MÁQUINA... E UM HYPNO BALANÇOU UM PÊNDULO...", "ENFERMEIRA: MINHA CARA VOLTOU! OBRIGADA! VOU VOLTAR PRO CENTRO."],
      depois: ["ENFERMEIRA: OBRIGADA POR ME SOLTAR DA JYNX! AGORA EU CURO DO JEITO CERTO, COM A MÁQUINA."] },
    { mapa: "celadon_city", x: 20, y: 13, dir: "down", fusao: "policialgrowlithe", pessoa: "policial", nome: "POLICIAL", nivel: 30,
      fala: ["(OS OLHOS DO POLICIAL ESTÃO GIRANDO...)", "POLICIAL: ...AU... AU... TREINADOR... DETECTADO...",
        "POLICIAL: ...ORDEM DA EQUIPE ROCKET... PRENDER... BATALHAR... AU!"],
      entra: ["O POLICIAL ESTÁ FUNDIDO COM UM GROWLITHE!", "ELE ESTÁ HIPNOTIZADO PELA EQUIPE ROCKET!", "ELE BALANÇOU O RABO E LATIU!"],
      desfaz: ["A FUSÃO SE DESFEZ! O GROWLITHE PULOU NO COLO DELE.", "A HIPNOSE QUEBROU! O POLICIAL BALANÇOU A CABEÇA.",
        "POLICIAL: EU TAVA INVESTIGANDO O CASSINO E ME PEGARAM! ME HIPNOTIZARAM COM UM HYPNO!", "POLICIAL: O ESCONDERIJO DELES É EMBAIXO DO CASSINO. E ESSE GROWLITHE AGORA É MEU PARCEIRO. DE VERDADE."],
      depois: ["POLICIAL: O GROWLITHE AGORA É MEU PARCEIRO! A GENTE VAI PEGAR ESSES ROCKETS."] },
    { mapa: "celadon_city", x: 26, y: 24, dir: "up", fusao: "pescadormagikarp", pessoa: "pescador", nome: "PESCADOR", nivel: 28,
      fala: ["(OS OLHOS DO PESCADOR ESTÃO GIRANDO...)", "PESCADOR: ...SPLASH... SPLASH...",
        "PESCADOR: ...A EQUIPE ROCKET... DISSE... BATALHAR... SPLASH..."],
      entra: ["O PESCADOR ESTÁ FUNDIDO COM UM MAGIKARP!", "ELE ESTÁ HIPNOTIZADO PELA EQUIPE ROCKET!", "ELE PULOU, PULOU... E NÃO ACONTECEU NADA."],
      desfaz: ["A FUSÃO SE DESFEZ! O MAGIKARP CAIU NO LAGO.", "A HIPNOSE QUEBROU! O PESCADOR ACORDOU.",
        "PESCADOR: UFA! EU SÓ LEMBRO DE UM PÊNDULO BALANÇANDO... E DEPOIS VIREI PEIXE!", "PESCADOR: AGORA EU SEI COMO O PEIXE SE SENTE. ...VOU PESCAR MESMO ASSIM."],
      depois: ["PESCADOR: OBRIGADO! UM DIA ESSE MAGIKARP VIRA UM GYARADOS. EU VOU ESTAR AQUI PRA VER."] },
    { mapa: "celadon_city", x: 8, y: 35, dir: "right", fusao: "montanhistageodude", pessoa: "montanhista", nome: "MONTANHISTA", nivel: 32,
      fala: ["(OS OLHOS DO MONTANHISTA ESTÃO GIRANDO...)", "MONTANHISTA: ...OOOH... PEDRA... PEDRA...",
        "MONTANHISTA: ...A EQUIPE ROCKET... MANDA... ESMAGAR... BATALHAR..."],
      entra: ["O MONTANHISTA ESTÁ FUNDIDO COM UM GEODUDE!", "ELE ESTÁ HIPNOTIZADO PELA EQUIPE ROCKET!", "ELE FLEXIONOU OS BRAÇOS DE PEDRA!"],
      desfaz: ["A FUSÃO SE DESFEZ! O GEODUDE ROLOU PRA LONGE.", "A HIPNOSE QUEBROU! O MONTANHISTA ESFREGOU OS OLHOS.",
        "MONTANHISTA: OOOH! EU TAVA PEDRA, CRIANÇA? E OBEDECENDO A ROCKET?!", "MONTANHISTA: MINHA BARBA CONTINUA AQUI. QUE ALÍVIO. VOU DESCANSAR NO MONTE DA LUA."],
      depois: ["MONTANHISTA: OBRIGADO, CRIANÇA! PEDRA É BOM PRA ESCALAR, NÃO PRA SER."] },
    { mapa: "celadon_city", x: 52, y: 31, dir: "left", fusao: "velhoslowpoke", pessoa: "velho", nome: "VELHINHO", nivel: 29,
      // ele fala DEVAGAR (pedido do CAIO): um ponto a mais em cada fala, de 1 até 13
      fala: ["(OS OLHOS DO VELHINHO ESTÃO GIRANDO... DEVAGAR.)",
        ...Array.from({ length: 13 }, (_, n) => "VELHINHO: " + ".".repeat(n + 1)),
        "VELHINHO: ...ROCKET... MANDOU... BA...TA...LHAR..."],
      entra: ["O VELHINHO ESTÁ FUNDIDO COM UM SLOWPOKE!", "ELE ESTÁ HIPNOTIZADO PELA EQUIPE ROCKET!", "...ELE AINDA NÃO PERCEBEU."],
      desfaz: ["A FUSÃO SE DESFEZ! O SLOWPOKE FOI EMBORA... BEM DEVAGAR.", "A HIPNOSE QUEBROU! ...EU ACHO.", "VELHINHO: ...",
        "VELHINHO: ...OPA! EU TAVA FUNDIDO?! E HIPNOTIZADO?! QUANDO FOI ISSO?"],
      depois: ["VELHINHO: AQUELE SLOWPOKE AINDA ESTÁ SAINDO DA CIDADE. JÁ FAZ UMA HORA."] },
  ],
  // o GIOVANNI no quartinho de cima do B4F (onde ele fica no FIRERED)
  chefe: {
    mapa: "rocket_hideout_b4f", x: 4, y: 3, dir: "down",
    fala: ["GIOVANNI: ENTÃO VOCÊ PASSOU PELOS MEUS CAPANGAS. NÃO IMPORTA.",
      "GIOVANNI: PEGAMOS O POKÉMON MAIS FORTE DO MUNDO NA MANSÃO DE CINNABAR. O MEWTWO.",
      "GIOVANNI: UM POKÉMON NÃO OBEDECE DIREITO. MAS SE EU FOR O POKÉMON... ELE OBEDECE A MIM POR DENTRO.",
      "GIOVANNI: ESSE É O PROJETO FUSÃO. E AGORA... VOCÊ VAI VER!"],
    nome: "CHEFE GIOVANNI",
    time: [["rhyhorn", 32], ["kangaskhan", 34], ["giovannimewtwo", 42]],
    entra: ["GIOVANNI ENTROU NA MÁQUINA DE FUSÃO...", "O MEWTWO GRITOU! A LUZ ROXA ENCHEU O ESCONDERIJO!", "O GIOVANNI E O MEWTWO VIRARAM UM SÓ: GIOVANNI-MEWTWO!"],
    desfaz: ["A MÁQUINA DE FUSÃO EXPLODIU!", "O GIOVANNI CAIU SENTADO NO CHÃO. A FUSÃO SE DESFEZ!",
      "O MEWTWO OLHOU PRO GIOVANNI... E FUGIU VOANDO PELO TETO!",
      "GIOVANNI: NÃO! MEU MEWTWO! ...ELE FOI PRO NORTE. PRA CERULEAN.",
      "GIOVANNI: VOCÊ ESTRAGOU O PROJETO FUSÃO, PIRRALHO. MAS A EQUIPE ROCKET NÃO ACABOU.",
      "GIOVANNI: A GENTE SE VÊ. ...E NÃO CONTA PRA NINGUÉM EM VIRIDIAN."],
    flag: "projetoFusaoDesfeito",
  },
  // o CIENTISTA da ROCKET que fez a máquina (no B4F, ao lado do chefe): explica o plano
  cientista: {
    mapa: "rocket_hideout_b4f", x: 2, y: 3, dir: "right",
    fala: ["CIENTISTA: O PROJETO FUSÃO! EU QUE FIZ A MÁQUINA!",
      "CIENTISTA: A IDEIA VEIO DE UMA MULHER DE ALOLA. ELA SE JUNTOU COM UM BICHO DE OUTRO MUNDO... UM TAL DE NIHILEGO.",
      "CIENTISTA: A GENTE COPIOU. PESSOA ENTRA DE UM LADO, POKÉMON DO OUTRO... E SAI UMA COISA SÓ.",
      "CIENTISTA: O PLANO DO CHEFE: CAPANGA FUNDIDO NÃO PRECISA DE POKÉBOLA. E DEPOIS, FUNDIR O POVO DE KANTO TODO!",
      "CIENTISTA: O POVO A GENTE HIPNOTIZA COM O PÊNDULO DO HYPNO. AÍ ELES LUTAM PRA EQUIPE ROCKET SEM RECLAMAR!"],
    depois: ["CIENTISTA: A MÁQUINA EXPLODIU... ANOS DE TRABALHO!", "CIENTISTA: ...TÁ BOM, TALVEZ FUNDIR GENTE NÃO FOSSE UMA IDEIA TÃO BOA."],
  },
};

/** põe os capangas fundidos, o GIOVANNI e o CIENTISTA no ESCONDERIJO.
 *  Só ANTES da LIGA (antes da ROCKET acabar); depois do GIOVANNI, os
 *  capangas ficam lá derrotados e o chefe some. */
export function porProjetoFusao(db) {
  const P = PROJETO_FUSAO;
  // AS SAÍDAS DO ESCONDERIJO vieram sem destino do FIRERED (lá o destino é
  // "dinâmico") e diziam "A PORTA ESTÁ TRANCADA" — quem entrava ficava preso.
  // A escada do B1F volta pro CASSINO, e o ELEVADOR sempre sobe pro B1F.
  const K = db.KANTO || {};
  const cassino = (K.celadon_city_game_corner?.warps || []).findIndex((w) => w.to === "rocket_hideout_b1f");
  for (const w of K.rocket_hideout_b1f?.warps || [])
    if (!w.to && cassino >= 0) Object.assign(w, { to: "celadon_city_game_corner", toWarp: cassino });
  const elevadorB1 = (K.rocket_hideout_b1f?.warps || []).findIndex((w) => w.to === "rocket_hideout_elevator");
  for (const w of K.rocket_hideout_elevator?.warps || [])
    if (!w.to && elevadorB1 >= 0) Object.assign(w, { to: "rocket_hideout_b1f", toWarp: elevadorB1 });
  const rocketAinda = (st) => !st.flags?.rocketDesfeita && !st.flags?.kantoCampeao;
  // tira os de antes (o hot-swap monta de novo) e depois só acrescenta
  for (const k of new Set([...P.capangas.map((c) => c.mapa), P.chefe.mapa]))
    if (db.MAPS?.[k]) db.MAPS[k].npcs = (db.MAPS[k].npcs || []).filter((n) => !String(n.id).startsWith("fusao_"));
  const tira = (m) => m.npcs || [];
  for (const [i, c] of P.capangas.entries()) {
    const m = db.MAPS?.[c.mapa];
    if (!m) continue;
    m.npcs = [...tira(m), {
      // no mapa ele anda FUNDIDO (tools/capangas/andar.py); vencido, volta a ser o
      // capanga de sempre — menos o SNORLAX, que continua gordo (pedido do CAIO)
      id: `fusao_capanga${i}`, x: c.x, y: c.y, dir: c.dir, sprite: c.fusao, mostrar: rocketAinda,
      spriteFundido: c.fusao, spriteDerrotado: c.fusao === "capangasnorlax" ? c.fusao : "rocket",
      lines: c.fala, afterLines: c.desfaz.slice(-1),
      trainer: { name: `CAPANGA-${c.pokemon}`, prize: 2500, sight: 4, sprite: "rocket",   // o retrato da batalha
        fusaoRocket: true, party: [{ id: c.fusao, lvl: c.nivel, entra: [].concat(c.entra) }], desfaz: c.desfaz },
    }];
  }
  // O POVO DE CELADON: sem retrato na batalha (quem luta é a própria pessoa
  // fundida); vencido, volta pro boneco de sempre e agradece
  const mapasPovo = new Set(P.povo.map((p) => p.mapa));
  for (const k of mapasPovo) if (db.MAPS?.[k]) db.MAPS[k].npcs = (db.MAPS[k].npcs || []).filter((n) => !String(n.id).startsWith("fusao_"));
  for (const [i, p] of P.povo.entries()) {
    const m = db.MAPS?.[p.mapa];
    if (!m) continue;
    m.npcs.push({
      // HIPNOTIZADOS (pedido do CAIO): quem não é da ROCKET não luta porque quer —
      // a espiral gira em cima da cabeça até a fusão desfazer, e eles vêm de longe
      id: `fusao_povo${i}`, x: p.x, y: p.y, dir: p.dir, sprite: p.fusao, mostrar: rocketAinda,
      spriteFundido: p.fusao, spriteDerrotado: p.pessoa, hipnose: true,
      lines: p.fala, afterLines: p.depois,
      trainer: { name: p.nome, prize: 1500, sight: 5, sprite: null, fusaoRocket: true,
        party: [{ id: p.fusao, lvl: p.nivel, entra: p.entra }], desfaz: p.desfaz },
    });
  }
  const b4 = db.MAPS?.[P.chefe.mapa];
  if (b4) {
    const ch = P.chefe, ci = P.cientista;
    b4.npcs = [...tira(b4),
      { id: "fusao_giovanni", x: ch.x, y: ch.y, dir: ch.dir, sprite: "giovanni", sumirDepois: true,
        mostrar: (st) => rocketAinda(st) && !st.flags?.[ch.flag], lines: ch.fala,
        trainer: { name: ch.nome, prize: 6000, sight: 0, lider: true, fusaoRocket: true, desfaz: ch.desfaz, flagVitoria: ch.flag,
          party: ch.time.map(([id, lvl]) => ({ id, lvl, ...(id === "giovannimewtwo" ? { entra: ch.entra } : {}) })) } },
      // o CIENTISTA: conta o plano antes; depois da explosão, lamenta
      { id: "fusao_cientista", x: ci.x, y: ci.y, dir: ci.dir, sprite: "cientista",
        mostrar: (st) => rocketAinda(st) && !st.flags?.[ch.flag], lines: ci.fala },
      { id: "fusao_cientista2", x: ci.x, y: ci.y, dir: ci.dir, sprite: "cientista",
        mostrar: (st) => rocketAinda(st) && !!st.flags?.[ch.flag], lines: ci.depois }];
  }
}
