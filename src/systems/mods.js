// OS MODS (pedido do CAIO, 12/nov/2026: "faz ter como fazer mods pra esse jogo").
//
// Um mod é UM ARQUIVO .js no MESMO FORMATO de um DLC (src/systems/dlc.js):
// exporta um objeto com o que muda — especies, golpes, npcs, encontros,
// textos, presentes... — e, pra mexer em qualquer coisa, `aplicar(DB, api)`.
// A diferença do DLC: o DLC vem com o jogo numa lista fixa; o mod pode ser
// feito por qualquer um e entrar pela página mods/ (ADICIONAR MOD), sem
// mexer em nenhum arquivo do jogo.
//
// DE ONDE VÊM:
//   - os PRONTOS, em mods/ (MODS_PRONTOS aqui embaixo: o RANDOMIZADOR);
//   - os SEUS, adicionados pela página: o código fica neste navegador
//     (localStorage `pge.mods.meus`) e entra por um endereço blob:.
// O que está ligado também fica no navegador (`pge.mods`), como os DLCs.
// `?mod=<id>` no endereço liga pelo link; `?mod=nenhum` desliga todos.
//
// OPÇÕES: um mod pode exportar `opcoes: [{ id, nome, padrao }]` (liga/desliga,
// ou número quando o padrão é número). A página mostra, e o `aplicar` recebe os
// valores em `api.opcoes`. `api.semente` é um número que só muda quando você
// aperta NOVA SEMENTE na página — pra um sorteio dar sempre o mesmo resultado.
//
// QUANDO ENTRAM: logo depois dos DLCs, no boot e a cada hot-swap (src/main.js).
import { DB } from "../data/index.js";
import { url } from "../core/base.js";
import { aplicarPacote, api as apiDLC } from "./dlc.js";

/** os mods que vêm com o jogo */
export const MODS_PRONTOS = [
  { id: "randomizador", nome: "RANDOMIZADOR", arquivo: "mods/randomizador.js",
    descricao: "Sorteia os Pokémon do jogo: os selvagens de cada mapa, os times dos treinadores e os três iniciais do laboratório. Cada espécie vira sempre a mesma outra (de força parecida), então dá pra planejar. Aperte NOVA SEMENTE pra sortear tudo de novo." },
];

// LIGADO, OPÇÕES E SEMENTE SÃO DE CADA SAVE (o ?perfil=): ligar o RANDOMIZADOR num
// save novo não pode embaralhar o principal. Sem perfil = as chaves de sempre.
// Os ARQUIVOS dos mods (MEUS) continuam valendo pra todos.
const PERFIL = (() => { try { return new URLSearchParams(location.search).get("perfil") || ""; } catch { return ""; } })();
const SUF = PERFIL ? "." + PERFIL : "";
const CHAVE = "pge.mods" + SUF, MEUS = "pge.mods.meus", OPC = "pge.mods.opcoes" + SUF, SEM = "pge.mods.semente" + SUF;
const ler = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const gravar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

/** os seus: [{ id, nome, codigo }] */
export const meus = () => ler(MEUS, []).filter((m) => m?.id && typeof m.codigo === "string");
/** todos, prontos primeiro: [{ id, nome, descricao, arquivo? , codigo?, meu? }] */
export function todos() {
  return [...MODS_PRONTOS, ...meus().map((m) => ({ id: m.id, nome: m.nome || m.id, descricao: m.descricao || "", codigo: m.codigo, meu: true }))];
}
export function ligados() { const ids = new Set(todos().map((m) => m.id)); return ler(CHAVE, []).filter((id) => ids.has(id)); }
export const estaLigado = (id) => ligados().includes(id);
export function ligar(id, on = true) {
  const lista = ler(CHAVE, []).filter((x) => x !== id);
  if (on) lista.push(id);
  gravar(CHAVE, lista);
  carregados.delete(id);
}

/** guarda (ou troca) um mod seu. Devolve o id. */
export function guardarMeu(nome, codigo, descricao = "") {
  const id = "meu-" + String(nome).toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "meu-" + Date.now();
  const lista = meus().filter((m) => m.id !== id);
  lista.push({ id, nome: String(nome).toUpperCase(), codigo, descricao });
  gravar(MEUS, lista);
  carregados.delete(id);
  return id;
}
export function apagarMeu(id) {
  gravar(MEUS, meus().filter((m) => m.id !== id));
  ligar(id, false);
}

/** as opções de um mod (o que foi escolhido na página, por cima do padrão dele) */
export function opcoesDe(id, pk) {
  const salvas = ler(OPC, {})[id] || {};
  const out = {};
  for (const o of pk?.opcoes || []) out[o.id] = o.id in salvas ? salvas[o.id] : o.padrao;
  return out;
}
export function mudarOpcao(id, opc, valor) {
  const t = ler(OPC, {});
  (t[id] ||= {})[opc] = valor;
  gravar(OPC, t);
}
export function semente(id) {
  const t = ler(SEM, {});
  if (!Number.isFinite(t[id])) { t[id] = Math.floor(Math.random() * 2 ** 31); gravar(SEM, t); }
  return t[id];
}
export function novaSemente(id) { const t = ler(SEM, {}); t[id] = Math.floor(Math.random() * 2 ** 31); gravar(SEM, t); return t[id]; }

const carregados = new Map();
/** o que deu errado, por id */
export const erros = new Map();

/** importa um mod (pronto ou seu) e devolve o objeto dele */
export async function importar(m) {
  if (m.codigo != null) {
    const blob = new Blob([m.codigo], { type: "text/javascript" });
    const end = URL.createObjectURL(blob);
    try { const x = await import(end); return x.default || x.mod || x; }
    finally { URL.revokeObjectURL(end); }
  }
  const x = await import(url(m.arquivo));
  return x.default || x.mod || x;
}

/** Carrega os ligados (uma vez por sessão; `deNovo` força). */
export async function carregarMods(deNovo = false) {
  if (deNovo) { carregados.clear(); erros.clear(); }
  for (const m of todos()) {
    if (!estaLigado(m.id) || carregados.has(m.id)) continue;
    try { carregados.set(m.id, await importar(m)); }
    catch (e) { erros.set(m.id, String(e?.message || e)); console.warn(`[mod] ${m.nome} não carregou:`, e); }
  }
  return [...carregados.keys()];
}

/** Aplica os carregados no DB (depois do aplicarDLC). */
export function aplicarMods() {
  const nomes = [];
  delete DB.SURTO_ALEATORIO;      // o RANDOMIZADOR põe de novo se estiver ligado
  delete DB.RANDOM_ESPECIE;
  for (const m of todos()) {
    const pk = carregados.get(m.id);
    if (!pk) continue;
    const api = { ...apiDLC, opcoes: opcoesDe(m.id, pk), semente: semente(m.id) };
    const pacote = { ...pk, aplicar: typeof pk.aplicar === "function" ? (db) => pk.aplicar(db, api) : undefined };
    try { aplicarPacote(pacote, m.nome); nomes.push(m.nome); }
    catch (e) { erros.set(m.id, String(e?.message || e)); console.warn(`[mod] ${m.nome} quebrou ao aplicar:`, e); }
  }
  if (nomes.length) console.log("%c[mod] ligados:", "color:#00ffcc", nomes.join(", "));
  DB.MODS_LIGADOS = nomes;
  return nomes;
}

/** `?mod=<id>` (ou vários com vírgula; `nenhum` desliga todos) */
export function ligarModDoLink() {
  const q = new URLSearchParams(location.search);
  const v = q.get("mod");
  if (v == null) return;
  if (v === "nenhum" || v === "0") for (const m of todos()) ligar(m.id, false);
  else for (const id of v.split(",")) if (todos().some((m) => m.id === id.trim())) ligar(id.trim(), true);
  try {
    const nova = new URL(location.href);
    nova.searchParams.delete("mod");
    history.replaceState(null, "", nova.pathname + (nova.search || "") + nova.hash);
  } catch {}
}
