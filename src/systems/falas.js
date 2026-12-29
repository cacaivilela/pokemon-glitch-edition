// AS FALAS ESCRITAS PELO CAIO no site falas.html (src/data/falas.json), no lugar
// das do jogo: { mapa: { idDoNpc: [{ quando, fala: [...], depois: [...] }] } }.
// `quando` é um momento da história (src/data/momentos.js). Vale a ÚLTIMA da lista
// que já chegou; nenhuma chegou = a fala original.
import { DB } from "../data/index.js";

const originais = new WeakMap(), semConversa = new WeakMap();
let porId = null, porIdDe = null;
const momento = (id) => {
  if (porIdDe !== DB.MOMENTOS) { porIdDe = DB.MOMENTOS; porId = new Map((DB.MOMENTOS || []).map((m) => [m.id, m])); }
  return porId.get(id);
};
const tem = (l) => Array.isArray(l) && l.some((t) => String(t).trim());
const limpa = (l) => l.filter((t) => String(t).trim());

/** a versão que vale agora, ou null */
export function falaDeAgora(versoes, st) {
  let v = null;
  for (const x of versoes || []) if ((tem(x.fala) || tem(x.depois)) && momento(x.quando)?.vale(st)) v = x;
  return v;
}

/** põe no NPC a fala certa pro momento (e devolve a original quando não tem) */
export function porFala(n, mapa, st) {
  const versoes = DB.FALAS?.[mapa]?.[n.id];
  if (!versoes && !originais.has(n)) return n;
  if (!originais.has(n)) originais.set(n, { lines: n.lines, afterLines: n.afterLines });
  const o = originais.get(n), v = falaDeAgora(versoes, st);
  n.lines = v && tem(v.fala) ? limpa(v.fala) : o.lines;
  // sem "depois" escrito: quem não luta repete a fala nova; treinador fica com a dele
  n.afterLines = v && tem(v.depois) ? limpa(v.depois) : v && tem(v.fala) && !n.trainer ? n.lines : o.afterLines;
  // mudou de momento: a fala nova aparece desde o começo, mesmo pra quem já conversou
  const s = st.npcState?.[`${mapa}.${n.id}`], agora = v?.quando || null;
  if (!s) semConversa.set(n, agora);       // ainda não conversou: a próxima conversa já é com esta fala
  else if ((s.momento || null) !== agora) {
    const acabouDeOuvir = s.momento === undefined && semConversa.get(n) === agora;
    s.momento = agora;
    if (!n.trainer && !acabouDeOuvir) s.talked = false;
  }
  return n;
}
