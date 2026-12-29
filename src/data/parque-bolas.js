// O PARQUE DAS POKÉBOLAS (escolha do CAIO, nov/2026: o esconderijo da ROCKET
// vira um parque, com piscina de bolas, tobogã, brinquedos, ex-capangas de
// monitores e crianças). Fica no 1º andar do esconderijo de CELADON, depois que
// a EQUIPE ROCKET acaba (`rocketDesfeita`, na FÁBRICA). A colisão é a do mapa de
// sempre; o desenho e os brinquedos moram em src/systems/parque.js.
export const PARQUE = {
  mapa: "rocket_hideout_b1f",
  nome: "PARQUE DAS POKÉBOLAS",
  piscina: { x: 1, y: 8, w: 7, h: 3 },
  tobogan: { x: 14, y: 4, h: 5 },               // sobe-se por cima (y 3), cai no y 9
  bolasPorDia: 5,
  chance: 0.12,                                  // por passo dentro da piscina
  achados: [["poké bola", 40], ["great ball", 28], ["ultra ball", 14], ["premier ball", 10], ["quick ball", 5], ["luxury ball", 3]],
  textos: {
    achou: ["TEM UMA BOLA DE VERDADE NO MEIO DAS DE PLÁSTICO!", "VOCÊ FICOU COM UMA {BOLA}!"],
    ultima: "ESSA FOI A ÚLTIMA DE HOJE. AMANHÃ OS MONITORES ESCONDEM MAIS.",
  },
  voltorb: {
    preco: 300,
    fala: ["SÃO TRÊS BOLAS IGUAIZINHAS. DUAS TÊM PRÊMIO.", "A TERCEIRA É UM VOLTORB. ELE ADORA ESSE EMPREGO."],
    pergunta: "$300 PRA JOGAR. TOPA?", opcoes: ["TOPO!", "TÔ FORA"],
    escolhe: "QUAL DELAS VOCÊ ABRE?", bolas: ["ESQUERDA", "MEIO", "DIREITA"],
    naoTopou: "SÁBIA DECISÃO. EU PERDI AS SOBRANCELHAS NO PRIMEIRO DIA.",
    ganhou: ["CLIQUE... ABRIU!", "É UMA {BOLA}! PODE LEVAR, É SUA."],
    perdeu: ["A BOLA ABRIU UM OLHO. DEPOIS O OUTRO.", "VOLTORB: ...VOL.", "BUUUM!", "ELE TÁ RINDO. VOLTORB SEMPRE RI."],
    semDinheiro: "TÁ SEM MOEDA? VAI NA PISCINA, LÁ É DE GRAÇA.",
  },
  gente: [
    { id: "porteiro", x: 11, y: 4, dir: "down", sprite: "operario",
      fala: ["BEM-VINDO AO PARQUE DAS POKÉBOLAS! EU VIGIAVA ESTA ESCADA PRA NINGUÉM ENTRAR.", "AGORA EU VIGIO PRA NINGUÉM IR EMBORA SEM DESCER NO TOBOGÃ."] },
    { id: "salva", x: 9, y: 8, dir: "left", sprite: "operario",
      fala: ["SOU O SALVA-VIDAS DA PISCINA DE BOLAS. ONTEM SALVEI UM SAPATO.", "ESCONDEMOS 5 BOLAS DE VERDADE LÁ DENTRO, TODO DIA. É SÓ ANDAR ATÉ PISAR EM UMA."] },
    { id: "voltorb", x: 20, y: 13, dir: "down", sprite: "operario", jogoVoltorb: true, fala: [] },
    { id: "crianca1", x: 5, y: 9, dir: "down", sprite: "menino",
      fala: ["EU MORO AQUI AGORA.", "MINHA MÃE ACHA QUE EU TÔ BRINCANDO. EU TÔ FALANDO SÉRIO."] },
    { id: "crianca2", x: 12, y: 10, dir: "right", sprite: "menina",
      fala: ["JÁ DESCI O TOBOGÃ 41 VEZES!", "NA 42 EU VOU DE OLHO FECHADO."] },
    { id: "crianca3", x: 23, y: 9, dir: "left", sprite: "garoto",
      fala: ["O MOÇO DO VOLTORB ERA DA ROCKET, SABIA?", "ELE ROUBOU O LANCHE DO MEU TIO. ONTEM ELE DEVOLVEU. O MESMO LANCHE."] },
    { id: "vovo", x: 5, y: 13, dir: "left", sprite: "velha",
      fala: ["TROUXE MEU NETO E ELE SUMIU NA PISCINA FAZ MEIA HORA.", "DE VEZ EM QUANDO APARECE UMA MÃO E FAZ JOINHA. ENTÃO TÁ TUDO BEM."] },
  ],
};

const acabou = (st) => !!st.flags?.rocketDesfeita;

/** no fim do `buildDB`, como a FÁBRICA: `mostrar` é função e a montagem dos mapas perderia */
export function porParque(db) {
  // acabou a ROCKET: ninguém mais de uniforme preto em nenhum andar
  for (const [id, m] of Object.entries(db.MAPS || {})) {
    if (!id.startsWith("rocket_hideout")) continue;
    m.npcs = (m.npcs || []).filter((n) => !String(n.id).startsWith("parque_")).map((n) => {
      if (n.doParque || (n.sprite !== "rocket" && n.sprite !== "rocketf")) return n;
      const antes = n.mostrar;
      return { ...n, doParque: true, mostrar: (st) => !acabou(st) && (!antes || antes(st)) };
    });
  }
  const m = db.MAPS?.[PARQUE.mapa];
  if (!m) return;
  m.npcs.push(...PARQUE.gente.map((g) => ({ id: `parque_${g.id}`, x: g.x, y: g.y, dir: g.dir, sprite: g.sprite,
    mostrar: acabou, lines: g.fala, jogoVoltorb: g.jogoVoltorb })));
  const nome = m.name || "ESCONDERIJO ROCKET";
  Object.defineProperty(m, "name", { configurable: true, enumerable: true,
    get: () => (acabou(globalThis.game?.state || {}) ? PARQUE.nome : nome), set: () => {} });
}
