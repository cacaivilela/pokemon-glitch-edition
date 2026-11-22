// MOD DE EXEMPLO — copie este arquivo, mude o que quiser e adicione na página
// de MODS (botão ADICIONAR MOD). Tudo aqui é opcional: apague o que não usar.
//
// Os nomes dos Pokémon, golpes e mapas são os ids do jogo, em minúsculo e sem
// espaço: "pikachu", "investida", "pallet", "route1"...

export default {
  nome: "MEU PRIMEIRO MOD",

  // UMA ESPÉCIE NOVA (ou troque uma que existe usando o id dela)
  especies: {
    pikachumod: {
      nome: "PIKAMOD", tipos: ["ELÉTRICO", "FANTASMA"], dex: 2001,
      base: { hp: 60, atk: 70, def: 50, spa: 90, spd: 60, spe: 110 },
      learnset: [[1, "investida"], [5, "choquedotrovao"], [12, "lambida"], [20, "bolasombria"], [30, "trovao"]],
      dexText: "UM PIKACHU QUE SAIU DE UM MOD. APARECE E SOME NA GRAMA.",
      // sprite: "https://endereco/da/imagem.png",   // desenho próprio (96x96), se tiver
    },
  },

  // UM GOLPE NOVO
  golpes: {
    raiomod: { nome: "RAIO DO MOD", tipo: "ELÉTRICO", power: 85, acc: 100, pp: 10, category: "especial" },   // category: "fisico" ou "especial"
  },

  // POKÉMON A MAIS NO MATO de um mapa (id, nível mínimo e máximo, peso do sorteio)
  encontrosExtra: {
    route1: [{ id: "pikachumod", min: 3, max: 6, w: 20 }],
  },

  // UM PERSONAGEM NUM MAPA (x, y = o quadradinho; lines = o que ele fala)
  npcs: {
    pallet: [{ id: "moddeexemplo", x: 9, y: 9, sprite: "garoto",
               lines: ["OI! EU VIM DE UM MOD.", "TEM UM PIKAMOD NA ROTA 1. VAI LÁ VER!"] }],
  },

  // UM CÓDIGO DE PRESENTE MISTERIOSO (título → PRESENTE MISTERIOSO → POR CÓDIGO)
  presentes: {
    MEUMOD: { titulo: "PRESENTE DO MOD", texto: "UM PIKAMOD PRA VOCÊ!", de: "O MOD", mons: [{ id: "pikachumod", lvl: 10 }] },
  },

  // REGRAS DO JOGO (DB.CONFIG): aqui, shiny 4x mais fácil
  // config: { shinyOdds: 1024 },

  // PRA MEXER EM QUALQUER COISA: o jogo inteiro chega em DB.
  // DB.SPECIES (bichos), DB.MOVES (golpes), DB.MAPS (mapas: encounters, npcs...),
  // DB.EVOLUTIONS, DB.STARTERS, DB.CONFIG... Veja mods/randomizador.js.
  aplicar(DB, api) {
    // exemplo: o PIKAMOD evolui pra RAICHU no nível 30
    DB.EVOLUTIONS.pikachumod = [{ lvl: 30, to: "raichu" }];
  },
};
