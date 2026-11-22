// AS EEVEELUÇÕES DE PEDRA TRANSFORMADA — ideia do CAIO (12/nov/2026):
//   PEDRA DA ÁGUA que um FANTASMA segurou   -> PAVOREON  (ÁGUA/FANTASMA)
//   PEDRA DO TROVÃO que um LUTADOR segurou  -> PUNCHEON  (ELÉTRICO/LUTADOR)
//   PEDRA DO FOGO que um METAL segurou      -> MELTEON   (FOGO/AÇO)
// A pedra muda quando sai da mão do bicho (TIRAR, ou trocar o item) — as
// regras estão em src/systems/segurar.js (PEDRAS_MUDADAS). Depois é só usar a
// pedra mudada no EEVEE pela mochila, como qualquer pedra.
//
// Sprites: ainda não têm (aparece o desenho provisório da espécie); a base
// vem do CAIO em dev/pixelart.html?nome=pavoreon_base (e puncheon/melteon).
const ESPECIE = (id, dex, name, types, [hp, atk, def, spa, spd, spe], learnset, dexText, placeholder) => ({
  id, dex, name, types, base: { hp, atk, def, spa, spd, spe }, bst: hp + atk + def + spa + spd + spe,
  foreign: true, catchRate: 45, xpYield: 184, learnset, dexText, lore: true, placeholder,
});

// os golpes de começo que todo EEVEE evoluído guarda
const DO_EEVEE = [[1, "investida"], [1, "facadedoisgumes"], [1, "velocidadeestelar"]];

export const EEVEELUCOES = {
  pavoreon: ESPECIE("pavoreon", 1152, "PAVOREON", ["ÁGUA", "FANTASMA"], [110, 60, 65, 115, 95, 80],
    [...DO_EEVEE, [1, "lambida"], [7, "bolhas"], [12, "assustar"], [16, "pistoladagua"], [22, "sombrafurtiva"],
     [27, "raionoturno"], [32, "jatodagua"], [37, "ventosinistro"], [42, "bolasombria"], [46, "escaldar"], [50, "canhaodagua"]],
    "UM VAPOREON QUE SE AFOGOU NUMA PEDRA ASSOMBRADA. DE NOITE SOME DENTRO DE POÇA E SÓ SE OUVE O CHORO. QUEM ENFIA A MÃO NA ÁGUA SENTE ALGUÉM SEGURAR.",
    { shape: "tartaruga", tint: "#7060a8" }),
  puncheon: ESPECIE("puncheon", 1153, "PUNCHEON", ["ELÉTRICO", "LUTADOR"], [65, 120, 60, 70, 85, 125],
    [...DO_EEVEE, [1, "socorapido"], [7, "choquedotrovao"], [12, "golpecarate"], [16, "faisca"], [22, "chuteduplo"],
     [27, "socodotrovao"], [32, "quebratijolo"], [37, "investidaselvagem"], [42, "socodinamico"], [46, "investidadovolt"], [50, "combateproximo"]],
    "OS ESPINHOS DO PELO VIRARAM LUVAS DE ELETRICIDADE. DÁ CEM SOCOS POR SEGUNDO, E CADA UM SOLTA UM TROVÃO. TREINA ESMURRANDO NUVEM DE TEMPESTADE.",
    { shape: "roedor", tint: "#e0a020" }),
  melteon: ESPECIE("melteon", 1154, "MELTEON", ["FOGO", "AÇO"], [65, 125, 110, 75, 95, 55],
    [...DO_EEVEE, [1, "garrademetal"], [7, "brasa"], [12, "mordidadefogo"], [16, "cabecadeferro"], [22, "presadefogo"],
     [27, "bolagiro"], [32, "socodefogo"], [37, "socometeoro"], [42, "investidaflamejante"], [46, "martelopesado"], [50, "superaquecimento"]],
    "O PELO DE FOGO DERRETEU UMA PEDRA DE METAL E GRUDOU NO CORPO. FICOU UMA ARMADURA QUE NUNCA ESFRIA: O CHÃO ONDE ELE PISA VIRA FERRO DERRETIDO.",
    { shape: "lagarto", tint: "#b8b8d0" }),
};

/** EEVEE + a pedra mudada (src/data/evolution.js junta com as de sempre) */
export const EVO_EEVEELUCOES = {
  eevee: [
    { item: "pedra da água assombrada", to: "pavoreon" },
    { item: "pedra do trovão lutadora", to: "puncheon" },
    { item: "pedra do fogo metálica", to: "melteon" },
  ],
};

/** AS 3 PEDRAS DE UMA VEZ (pedido do CAIO, 12/nov/2026) — JEITO SECRETO: no
 *  SUBTERRÂNEO de Kanto, com PEDRA DA ÁGUA, DO TROVÃO e DO FOGO na mochila,
 *  usar uma delas no EEVEE gasta uma de cada e ele vira a FUSÃO TRIPLA
 *  de VAPOREON + JOLTEON + FLAREON — a pedra escolhida é a CABEÇA, as outras
 *  vêm na ordem daqui (src/scenes/overworld.js, `tresPedrasEevee`). */
export const TRES_PEDRAS_EEVEE = {
  "pedra da água": "vaporeon",
  "pedra do trovão": "jolteon",
  "pedra do fogo": "flareon",
};
