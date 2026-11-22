// OS ROBÔS DA EQUIPE ROCKET (pedido do CAIO, nov/2026): os robôs que a JESSIE e
// o JAMES fazem no desenho, como chefes que você DESTRÓI com os seus Pokémon
// numa luta em TEMPO REAL, no próprio mapa (src/systems/robosrocket.js). Os
// robôs são 3D feitos peça por peça (src/core/robos3d.js), com as figuras que
// ele salvou: o KANGASKHAN ROBÔ (o do jipe), o SUBMARINO GYARADOS e, em KALOS,
// o MEGA-MEGA-MEOWTH junto com uma MEGA GARCHOMP de verdade (ela é um Pokémon
// vivo, não robô: o modelo 3D dela é o da Pokemon-3D-api).
//
// Cada chefe:
//   modelo     nome no robos3d.js, ou { glb } pra um modelo baixado
//   especie    de onde vêm os atributos (o robô é AÇO + o tipo dela)
//   altura     em pixels na tela (o herói tem 22)
//   raio       tiles do meio dele até a borda (pra bater e pra apanhar)
//   hpVezes    vida = a vida da espécie naquele nível x isto
//   ataques    o que ele faz (ver ATAQUES em robosrocket.js)
//   agua       só anda por água (o submarino)

const LEMA = [
  "JESSIE: PREPARE-SE PARA ENCRENCA!",
  "JAMES: ENCRENCA EM DOBRO!",
  "JESSIE: PARA PROTEGER O MUNDO DA DEVASTAÇÃO!",
  "JAMES: PARA UNIR TODOS OS POVOS EM NOSSA NAÇÃO!",
  "JESSIE: PARA DENUNCIAR OS MALES DA VERDADE E DO AMOR!",
  "JAMES: PARA ESTENDER NOSSO PODER ÀS ESTRELAS!",
  "JESSIE: JESSIE!",
  "JAMES: JAMES!",
  "JESSIE: EQUIPE ROCKET, DECOLANDO NA VELOCIDADE DA LUZ!",
  "JAMES: RENDA-SE AGORA OU PREPARE-SE PARA LUTAR!",
  "MEOWTH: MEOWTH! É ISSO AÍ!",
];

export const ROBOS_ROCKET = [
  {
    id: "kangaskhan", nome: "KANGASKHAN ROBÔ",
    mapa: "safari_zone_center", x: 19, y: 23, chega: 7,     // na ZONA SAFARI, como no episódio
    nivel: 26, premio: 6000,
    falas: [...LEMA,
      "JAMES: NA ZONA SAFARI TEM KANGASKHAN DE MONTE... E O MAIOR É O NOSSO ROBÔ! A GENTE VAI LÁ DENTRO, NO JIPE!",
      "JESSIE: ESMAGUE ESSES POKÉMON, KANGASKHAN!"],
    chefes: [
      { modelo: "kangaskhanrobo", nome: "KANGASKHAN ROBÔ", especie: "kangaskhan", robo: true,
        altura: 80, raio: 1.6, hpVezes: 7, velocidade: 1.5, perto: 1,
        ataques: ["soco", "pisao", "misseis"] },
    ],
  },
  {
    id: "gyarados", nome: "SUBMARINO GYARADOS",
    mapa: "route12", x: 14, y: 29, chega: 6,
    nivel: 34, premio: 9000,
    falas: [...LEMA,
      "JESSIE: NO MAR NINGUÉM PEGA A GENTE! O SUBMARINO GYARADOS!",
      "MEOWTH: FAROL LIGADO! JATO D'ÁGUA PRONTO!"],
    chefes: [
      { modelo: "submarinogyarados", nome: "SUBMARINO GYARADOS", especie: "gyarados", robo: true,
        altura: 48, raio: 2, hpVezes: 7, velocidade: 1.8, perto: 4, agua: true,
        ataques: ["jato", "onda", "misseis"] },
    ],
  },
  {
    id: "megamegameowth", nome: "MEGA-MEGA-MEOWTH",
    mapa: "lumiose", x: 24, y: 23, chega: 7,
    nivel: 56, premio: 25000,
    falas: [...LEMA,
      "MEOWTH: AGORA É O MEGA-MEGA-MEOWTH! O MAIOR MEOWTH DE KALOS!",
      "JESSIE: E ESSA MEGA GARCHOMP VAI LUTAR DO NOSSO LADO!",
      "JAMES: DOIS CONTRA UM! NÃO TEM COMO PERDER!"],
    chefes: [
      { modelo: "megamegameowth", nome: "MEGA-MEGA-MEOWTH", especie: "meowth", robo: true, nivelMais: 6,
        altura: 90, raio: 1.8, hpVezes: 9, velocidade: 1.3, perto: 1.2,
        ataques: ["garras", "laser", "misseis", "pisao"] },
      { modelo: { glb: "assets/modelos/robos/megagarchomp.glb", nome: "megagarchomp" },
        nome: "MEGA GARCHOMP", especie: "megagarchomp", robo: false, dx: -4,
        altura: 50, raio: 1, hpVezes: 4, velocidade: 3.2, perto: 1.5,
        ataques: ["investida", "terremoto", "garra"] },
    ],
  },
];

export const FIM_ROBO = [
  "MEOWTH: ESTÁ SAINDO FUMAÇA... VAI EXPLODIR!",
  "JESSIE, JAMES E MEOWTH: A EQUIPE ROCKET DECOLOU DE NOVO!",
];
