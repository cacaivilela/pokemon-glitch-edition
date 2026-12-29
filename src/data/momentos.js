// OS MOMENTOS DA HISTÓRIA (pedido do CAIO, dez/2026): "a partir de certa parte da
// história a fala muda". Cada pessoa pode ter uma fala por momento, escrita no site
// falas.html e guardada em src/data/falas.json. Quem escolhe é src/systems/falas.js:
// vale a ÚLTIMA da lista da pessoa cujo momento já chegou.
import { BILL_CASOS } from "./bill-casos.js";

const f = (nome) => (st) => !!st.flags?.[nome];
const ins = (id) => (st) => (st.badges || []).includes(id);
const ilhas = (n) => (st) => (st.bragBadges || []).filter((b) => String(b).startsWith("ilha_")).length >= n;
const pegos = (n) => (st) => Object.values(st.caught || {}).filter(Boolean).length >= n;
const NOMES = { mrmime: "MR. MIME" };
const nome = (e) => NOMES[e] || e.toUpperCase();

/** a PENA BONITA do GORDO ENTALADO foi vendida há 2 meses DE VERDADE (no relógio)?
 *  `penaVendidaEm` é a hora da venda; `true` (?flags=penaVendidaEm) = já passou */
export function penaFaz2Meses(st, agora = Date.now()) {
  const t = st.flags?.penaVendidaEm;
  if (!t || t === true) return !!t;
  const d = new Date(t);
  d.setMonth(d.getMonth() + 2);
  return agora >= d.getTime();
}

export const MOMENTOS = [
  { id: "sempre", grupo: "COMEÇO", nome: "DESDE O COMEÇO", vale: () => true },
  { id: "inicial", grupo: "COMEÇO", nome: "PEGOU O PRIMEIRO POKÉMON", vale: (st) => !!(st.starterChosen || st.flags?.starterChosen) },
  { id: "pokedex", grupo: "COMEÇO", nome: "GANHOU A POKÉDEX", vale: f("pokedex") },
  { id: "mew", grupo: "COMEÇO", nome: "ACHOU O MEW NO CAMINHÃO", vale: f("mewCaminhao") },
  ...[["pedra", "BROCK"], ["cascata", "MISTY"], ["trovao", "TENENTE SURGE"], ["arcoiris", "ERIKA"], ["alma", "KOGA"], ["pantano", "SABRINA"],
    ["vulcao", "BLAINE"], ["terra", "GIOVANNI (GINÁSIO)"]].map(([id, quem], i) => ({ id: "ins_" + id, grupo: "GINÁSIOS DE KANTO", nome: `VENCEU ${quem} (${i + 1}ª)`, vale: ins(id) })),
  { id: "bill_snorlax", grupo: "BILL", nome: "BILL AINDA É UM SNORLAX", vale: (st) => !st.flags?.billSeparado },
  { id: "bill_gente", grupo: "BILL", nome: "BILL DEIXOU DE SER SNORLAX", vale: f("billSeparado") },
  ...BILL_CASOS.flatMap((c, i) => [
    { id: "bill_vira_" + c.especie, grupo: "BILL", nome: `BILL ESTÁ VIRADO EM ${nome(c.especie)}`, vale: (st) => !!st.flags?.billCasoAtivo && (st.flags.billCasos || 0) === i },
    { id: "bill_volta_" + c.especie, grupo: "BILL", nome: `BILL DEIXOU DE SER ${nome(c.especie)}`, vale: (st) => (st.flags?.billCasos || 0) > i }]),
  { id: "fusao", grupo: "EQUIPE ROCKET", nome: "DESTRUIU A MÁQUINA DE FUSÃO DA ROCKET", vale: (st) => !!(st.flags?.projetoFusaoDesfeito || st.flags?.kantoCampeao) },
  { id: "rocket", grupo: "EQUIPE ROCKET", nome: "A EQUIPE ROCKET ACABOU (FÁBRICA)", vale: f("rocketDesfeita") },
  { id: "liga", grupo: "DEPOIS DA LIGA", nome: "VIROU CAMPEÃO DE KANTO", vale: f("kantoCampeao") },
  { id: "fenda", grupo: "DEPOIS DA LIGA", nome: "ABRIU A GLITCH DIMENSION", vale: f("dimUnlocked") },
  { id: "bugado", grupo: "DEPOIS DA LIGA", nome: "O MUNDO ESTÁ QUEBRADO (MISSINGNO. SOLTO)", vale: f("glitchWorld") },
  { id: "missingno", grupo: "DEPOIS DA LIGA", nome: "PEGOU O MISSINGNO.", vale: f("caughtMissingno") },
  { id: "brag", grupo: "BRAGLITCH", nome: "COMEÇOU AS ILHAS DE BRAGLITCH", vale: f("bragIlhas") },
  ...[1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({ id: "ilha" + n, grupo: "BRAGLITCH", nome: `SALVOU ${n} ILHA${n > 1 ? "S" : ""}`, vale: ilhas(n) })),
  { id: "bragliga", grupo: "BRAGLITCH", nome: "VIROU CAMPEÃO DE BRAGLITCH", vale: f("bragCampeao") },
  { id: "void", grupo: "BEM DEPOIS", nome: "VENCEU A LIGA DO VOID", vale: f("campeaoVoid") },
  { id: "torterra", grupo: "BEM DEPOIS", nome: "GANHOU O TORTERRA GIGANTE", vale: f("ilhaTMontaria") },
  { id: "seca", grupo: "BEM DEPOIS", nome: "KYOGRE E GROUDON ESTÃO BRIGANDO", vale: (st) => !!st.flags?.ppComecou && !st.flags?.ppAcabou },
  { id: "secafim", grupo: "BEM DEPOIS", nome: "ACABOU A BRIGA DO KYOGRE E DO GROUDON", vale: f("ppAcabou") },
  { id: "pena2meses", grupo: "BEM DEPOIS", nome: "FAZ 2 MESES QUE VENDEU A PENA BONITA", vale: (st) => penaFaz2Meses(st) },
  { id: "dex50", grupo: "OUTRAS COISAS", nome: "PEGOU 50 POKÉMON DIFERENTES", vale: pegos(50) },
  { id: "dex151", grupo: "OUTRAS COISAS", nome: "PEGOU 151 POKÉMON DIFERENTES", vale: pegos(151) },
  { id: "rico", grupo: "OUTRAS COISAS", nome: "ESTÁ RICO ($100.000 OU MAIS)", vale: (st) => (st.money || 0) >= 100000 },
];
