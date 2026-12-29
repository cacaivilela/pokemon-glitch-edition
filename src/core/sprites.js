// Carregador de sprites externos (PNG). Enquanto um arquivo não existir, o jogo
// usa a arte provisória gerada em assets.js — nada quebra, nada fica preto.
//
// Convenção de nomes (veja assets/sprites/README.md):
//   assets/sprites/pokemon/025.png            frente (ou pikachu.png)
//   assets/sprites/pokemon/back/025.png       costas
//   assets/sprites/pokemon/shiny/025.png      a cor SHINY de verdade (opcional)
//   assets/sprites/pokemon/shiny/back/025.png
//   assets/sprites/pokemon/anim/025.png       os quadros ANIMADOS do Black/White
//   assets/sprites/pokemon/anim/back/025.png  (tools/fetch_bw_anim.py; índice em anim/quadros.json)
//   assets/sprites/overworld/hero.png     folha 4 colunas x 3 linhas (baixo/cima/esquerda)
//   assets/sprites/tiles/grama.png        tile de 16x16
import { tirarArvores } from "./arvoreskanto.js";
import { url } from "./base.js";
import { Opcoes } from "./opcoes.js";
import { DB } from "../data/index.js";
import { fundoArt } from "./fundoarte.js";
import { MAPAS_GEN4 as LISTA_GEN4 } from "./gen4lista.js";

export const SpriteStore = {
  arvores: {},      // mapa -> as árvores 3D de Kanto (src/core/arvoreskanto.js)
  pokemon: {},      // id -> canvas/Image
  pokemonBack: {},
  pokemonShiny: {},     // id -> a arte shiny oficial, quando o PNG existe
  pokemonShinyBack: {},
  anim: {},         // id -> {f, c}: os quadros animados do B/W, quando existem
  andar: {},        // id -> {baixo, cima, esq, dir}: andando no mapa (PMD, tools/fetch_andar.py)
  overworld: {},    // nome -> {down,up,left,right} com 4 frames cada
  trainers: {},     // nome -> retrato de batalha 64x64
  estatuas: {},     // nome -> a figura de uma estátua (assets/sprites/estatuas/)
  tiles: {},        // char -> Image
  maps: {},         // id do mapa -> Image (assets/maps/<id>.png)
  loaded: 0,
  missing: new Set(),
};

const cache = new Map();

export function loadImage(url) {
  if (cache.has(url)) return cache.get(url);
  const p = new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    // a FALHA não fica guardada: uma conexão que caiu uma vez (servidor
    // ocupado, várias abas carregando junto) não pode valer pro resto da sessão
    img.onerror = () => { cache.delete(url); resolve(null); };
    img.src = url;
  });
  cache.set(url, p);
  return p;
}

const pad3 = (n) => String(n).padStart(3, "0");

/** Tenta 025.png e depois pikachu.png. */
async function findMon(dir, id, dex) {
  const tries = dex ? [`${pad3(dex)}.png`, `${id}.png`] : [`${id}.png`];
  for (const f of tries) {
    const img = await loadImage(url(`assets/sprites/${dir}/${f}`));
    if (img) return img;
  }
  return null;
}

/** Fatia uma folha 4 colunas x 3 linhas (baixo, cima, lado) de 16x16. */
function sliceActorSheet(img, colunas = 4) {
  const fw = Math.floor(img.width / colunas);
  const fh = Math.floor(img.height / 3);
  const rows = ["down", "up", "left"];
  const out = {};
  rows.forEach((dir, r) => {
    out[dir] = [];
    for (let c = 0; c < colunas; c++) {
      const cv = document.createElement("canvas");
      cv.width = fw; cv.height = fh;
      const ctx = cv.getContext("2d");
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, c * fw, r * fh, fw, fh, 0, 0, fw, fh);
      out[dir].push(cv);
    }
  });
  out.right = out.left.map((cv) => {
    const f = document.createElement("canvas");
    f.width = cv.width; f.height = cv.height;
    const c = f.getContext("2d");
    c.imageSmoothingEnabled = false;
    c.translate(cv.width, 0); c.scale(-1, 1); c.drawImage(cv, 0, 0);
    return f;
  });
  return out;
}

/** Arte do mapa, renderizada a partir do FireRed.
 *  `<id>.png` é o chão (fica atrás do jogador) e `<id>_over.png` é a camada que
 *  passa por cima dele — copa das árvores, telhados, batentes de porta. */
export function mapArt(id) {
  // O FUNDO DO MAR (src/data/fundo-do-mar.js) é pintado em código, na primeira
  // vez que alguém mergulha ali (são dezenas: desenhar todos na abertura pesaria)
  if (!(id in SpriteStore.maps) && String(id).startsWith("fundo_") && DB.KANTO?.[id]) {
    SpriteStore.maps[id] = fundoArt(DB.KANTO[id]);
    SpriteStore.maps[id + "_over"] = null;
  }
  if (!(id in SpriteStore.maps)) {
    SpriteStore.maps[id] = null;
    // `arte`: o mapa usa o desenho de outro (os interiores de BRAGLITCH são
    // os de Kanto com as portas trocadas — src/data/braglitch.js)
    const chao = arquivoMapa(id);
    const pChao = loadImage(url(chao)).then((img) => {
      SpriteStore.maps[id] = img;
      if (!img) console.warn(`[mapa] ${chao} não encontrado — rode: python3 tools/fetch_maps.py`);
      return img;
    });
    const pOver = loadImage(url(arquivoMapa(id, true))).then((img) => { SpriteStore.maps[id + "_over"] = img; return img; });
    // AS ÁRVORES 3D DE KANTO (src/core/arvoreskanto.js): saem do desenho e
    // ficam em pé, empilhadas em fatias
    Promise.all([pChao, pOver]).then(([b, o]) => {
      const r = b && tirarArvores(b, o);
      if (!r) return;
      SpriteStore.maps[id] = r.base;
      if (r.over) SpriteStore.maps[id + "_over"] = r.over;
      SpriteStore.arvores[id] = r.lista;
    });
  }
  return SpriteStore.maps[id];
}

// O ESTILO DOS MAPAS (OPÇÕES → MAPAS). ?gen4=1 / ?gen4=0 na URL manda mais que a opção.
const GEN4_URL = (() => { try { return new URLSearchParams(location.search).get("gen4"); } catch { return null; } })();
export const gen4Ligado = () => (GEN4_URL != null ? GEN4_URL === "1" : Opcoes.get("mapas") !== "firered");
const MAPAS_GEN4 = new Set(LISTA_GEN4);

// a GLITCH DIMENSION tem dois desenhos: o pintado (src/main.js) e o gen 4
let fendaPintada = null;
export function porFenda(pintada = fendaPintada) {
  fendaPintada = pintada;
  SpriteStore.maps.glitchdim = pintada;
  if (gen4Ligado()) loadImage(url("assets/maps/gen4/glitchdim.png")).then((img) => { if (img && gen4Ligado()) SpriteStore.maps.glitchdim = img; });
}

/** troca GEN 4 <-> FIRERED na hora: esquece os desenhos e o mapa carrega de novo */
export function trocarEstiloDosMapas() {
  Opcoes.set("mapas", Opcoes.get("mapas") === "firered" ? "gen4" : "firered");
  for (const id of MAPAS_GEN4) {
    delete SpriteStore.maps[id]; delete SpriteStore.maps[id + "_over"]; delete SpriteStore.arvores[id];
  }
  porFenda();
}

/** O arquivo do desenho do mapa (`over`: a camada de cima). Mapas IGUAIS
 *  guardam um arquivo só: o kanto.json diz em `png`/`pngOver` qual mapa tem o
 *  arquivo (tools/compacta_mapas.py). */
export function arquivoMapa(id, over = false) {
  // O ESTILO GEN 4: os mapas de fora que têm desenho novo em assets/maps/gen4
  // (tools/gen4/*.py). O resto (casas, cavernas) continua FireRed.
  if (gen4Ligado() && MAPAS_GEN4.has(id)) return `assets/maps/gen4/${id}${over ? "_over" : ""}.png`;
  const arq = DB.KANTO?.[id]?.arte || id;
  const g = DB.KANTO?.[arq];
  return over ? `assets/maps/${g?.pngOver || arq}_over.png` : `assets/maps/${g?.png || arq}.png`;
}

export const mapOverlay = (id) => SpriteStore.maps[id + "_over"] || null;

/** O MAPA VIZINHO, do jeito que aparece colado na borda (como no FireRed: a
 *  rota já está desenhada do lado da cidade): o chão com a camada de cima
 *  colada. As árvores 3D dele o overworld desenha à parte, como as do seu mapa
 *  (é por isso que aqui vai o desenho SEM elas). Guardado por mapa; refeito
 *  quando o desenho muda (as árvores saem depois que o PNG carrega). */
const vizinhas = new Map();
export function mapArtVizinho(id) {
  const base = mapArt(id);
  if (!base) return null;
  const over = mapOverlay(id);
  if (!over) return base;
  const c = vizinhas.get(id);
  if (c && c.b === base && c.over === over) return c.cv;
  const cv = document.createElement("canvas");
  cv.width = base.width; cv.height = base.height;
  const g = cv.getContext("2d");
  g.drawImage(base, 0, 0);
  g.drawImage(over, 0, 0);
  vizinhas.set(id, { b: base, over, cv });
  return cv;
}
/** as árvores 3D do mapa de Kanto (src/core/arvoreskanto.js), ou null */
export const arvoresDoMapa = (id) => SpriteStore.arvores[id] || null;

/** O DESENHO INTEIRO do mapa: o chão com a camada de cima já colada nele. É o
 *  que o ISOMÉTRICO usa pros blocos (src/core/isometrico.js): no FireRed o
 *  telhado das casas e a copa das árvores moram na camada de cima, e o chão
 *  debaixo deles é grama — sem colar, o teto de toda casa de Kanto saía verde.
 *  Guardado por mapa; refeito se uma das duas camadas mudar. */
const inteiras = new Map();
export function mapArtInteira(id) {
  const base = mapArt(id), over = mapOverlay(id);
  if (!base || !over) return base;
  const c = inteiras.get(id);
  if (c && c.base === base && c.over === over) return c.cv;
  const cv = document.createElement("canvas");
  cv.width = base.width; cv.height = base.height;
  const ctx = cv.getContext("2d");
  ctx.drawImage(base, 0, 0);
  ctx.drawImage(over, 0, 0);
  inteiras.set(id, { base, over, cv });
  return cv;
}

/** Retrato de batalha do treinador (assets/sprites/trainers/<nome>.png).
 *  O nome é o mesmo do sprite de overworld do NPC. Quem não tiver arquivo
 *  simplesmente não aparece — a batalha começa direto, como antes. */
export function trainerArt(name) {
  if (!name) return null;
  if (!(name in SpriteStore.trainers)) {
    SpriteStore.trainers[name] = null;
    loadImage(url(`assets/sprites/trainers/${name}.png`)).then((img) => {
      SpriteStore.trainers[name] = img;
    });
  }
  return SpriteStore.trainers[name];
}

/** A figura de uma ESTÁTUA (o ARCEUS REDENTOR de SAMPIKACHU): um PNG em
 *  assets/sprites/estatuas/, ancorado pelo meio de baixo (a linha dos pés).
 *  Sem o arquivo, a base fica sozinha — sem erro. */
export function estatuaArt(name) {
  if (!name) return null;
  if (!(name in SpriteStore.estatuas)) {
    SpriteStore.estatuas[name] = null;
    loadImage(url(`assets/sprites/estatuas/${name}.png`)).then((img) => {
      SpriteStore.estatuas[name] = img;
    });
  }
  return SpriteStore.estatuas[name];
}

export const TILE_FILES = {
  ".": "grama", ",": "grama_alta", P: "caminho", "#": "arvore", "~": "agua",
  W: "parede", R: "telhado", N: "telhado_centro", M: "telhado_loja", D: "porta",
  S: "placa", "=": "cerca", F: "flores", l: "barranco", L: "piso", w: "parede_interna",
  T: "balcao", B: "cama", C: "pc", t: "tv", p: "planta", ">": "escada",
};

// Quem já foi pedido, pra não pedir duas vezes. O sprite de um Pokémon só é
// baixado quando ele PRECISA aparecer — antes o jogo pedia os quase 200 de uma
// vez no boot (uns 400 arquivos), e ficava esperando por bicho que talvez não
// entrasse na tela naquela partida inteira.
const pedidos = new Set();

/** A ARTE HACKEADA: o desenho da base, lido errado.
 *
 *  As FORMAS HACKEANAS (src/data/hackeanas.js) não têm arte própria e não
 *  deviam ter: elas SÃO o bicho original lido com o deslocamento errado, e é
 *  isso que a imagem mostra. O PNG que chega é o do RHYDON de sempre; o que vai
 *  pra tela é ele com as linhas escorregadas, um pedaço com os canais de cor
 *  trocados e dois blocos de lixo por cima — exatamente o que os atributos
 *  dela já fizeram com os números.
 *
 *  É DETERMINÍSTICO: a semente sai do id da espécie, então o mesmo bicho quebra
 *  do mesmo jeito em toda partida, em todo aparelho. Um sprite que se
 *  redesenhasse a cada carregamento não seria um bicho, seria um chuvisco.
 *
 *  Nenhum arquivo novo em assets/ — e é de propósito: baixar dezenove PNGs pra
 *  guardar a mesma imagem estragada de dezenove jeitos seria pagar disco por
 *  uma conta que o navegador faz em um milésimo de segundo. */
export function corromperSprite(img, semente) {
  const w = img.width | 0, h = img.height | 0;
  if (!w || !h) return img;
  const novo = document.createElement("canvas");
  novo.width = w; novo.height = h;
  const c = novo.getContext("2d");
  c.imageSmoothingEnabled = false;
  c.drawImage(img, 0, 0);

  // a fonte é uma cópia: as fatias são lidas do desenho inteiro, e não do que
  // as fatias anteriores já mexeram — senão o estrago vira borrão
  const fonte = document.createElement("canvas");
  fonte.width = w; fonte.height = h;
  fonte.getContext("2d").drawImage(novo, 0, 0);

  let s = (semente >>> 0) || 1;
  const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const inteiro = (n) => Math.floor(rnd() * n);

  // 1. AS LINHAS ESCORREGAM. Cada faixa anda pro lado e dá a volta pelo outro
  //    lado — é o que uma linha lida do lugar errado faz na tela de verdade.
  const faixas = 4 + inteiro(4);
  for (let i = 0; i < faixas; i++) {
    const y = inteiro(h);
    const alt = 1 + inteiro(Math.max(2, Math.round(h / 14)));
    const dx = Math.round((rnd() * 2 - 1) * (w / 5)) || 1;
    c.clearRect(0, y, w, alt);
    c.drawImage(fonte, 0, y, w, alt, dx, y, w, alt);
    c.drawImage(fonte, 0, y, w, alt, dx + (dx > 0 ? -w : w), y, w, alt);
  }

  // 2. OS CANAIS TROCADOS, numa faixa só. Vermelho vira azul onde o byte da cor
  //    foi lido na ordem errada.
  try {
    const y = inteiro(Math.max(1, h - 4));
    const alt = 2 + inteiro(Math.max(2, Math.round(h / 8)));
    const d = c.getImageData(0, y, w, Math.min(alt, h - y));
    for (let i = 0; i < d.data.length; i += 4) {
      const r = d.data[i]; d.data[i] = d.data[i + 2]; d.data[i + 2] = r;
    }
    c.putImageData(d, 0, y);
  } catch { /* canvas sem leitura de pixel: fica só o resto do estrago */ }

  // 3. OS BLOCOS DE LIXO, com cor tirada do próprio bicho: o pedaço que sobrou
  //    na memória é da mesma imagem, não é tinta de fora.
  for (let i = 0; i < 2 + inteiro(2); i++) {
    const bx = inteiro(w), by = inteiro(h);
    const bw = 2 + inteiro(Math.max(3, Math.round(w / 7)));
    const bh = 1 + inteiro(Math.max(2, Math.round(h / 16)));
    c.drawImage(fonte, inteiro(Math.max(1, w - bw)), inteiro(Math.max(1, h - bh)), bw, bh, bx, by, bw, bh);
  }
  return novo;
}

/** semente estável a partir do id (djb2) */
function sementeDe(id) {
  let n = 5381;
  for (let i = 0; i < id.length; i++) n = ((n * 33) ^ id.charCodeAt(i)) >>> 0;
  return n;
}

/** Se a espécie for uma FORMA HACKEANA, o que vai pro store é o desenho
 *  estragado. O sprite pedido continua sendo o da base (`spriteDex`), que é o
 *  que existe em assets/. */
const talvezHackear = (id, img, lado) =>
  (img && DB.SPECIES?.[id]?.hack) ? corromperSprite(img, sementeDe(id + lado)) : img;

/** Quantas vezes um sprite que não veio é pedido DE NOVO, e quanto se espera
 *  entre uma e outra. Antes não havia segunda vez: um pedido que caísse uma
 *  única vez deixava aquela espécie com a arte provisória até recarregar a
 *  página — e quem caía nisso eram justamente os que só são pedidos na hora em
 *  que aparecem (os REGIS acordando, src/data/regis.js). */
const DE_NOVO = 3, ESPERA_DE_NOVO = 1200;
const tentativas = new Map();
/** Não veio: tenta de novo daqui a pouco; esgotou, aí sim está faltando. */
function deNovo(id, pedir) {
  const n = tentativas.get(id) || 0;
  if (n >= DE_NOVO) { SpriteStore.missing.add(id); return; }
  tentativas.set(id, n + 1);
  setTimeout(() => { pedidos.delete(id); pedir(); }, ESPERA_DE_NOVO * (n + 1));
}

/** Pede o sprite daquela espécie (frente e costas), uma vez só. Enquanto ele
 *  não chega, quem desenha usa a arte provisória — nada fica preto. */
export function pedirMon(id, dex) {
  // A FORMA ÚNICA tem o desenho dela num caminho próprio. Sem isto, quem
  // adianta sprite em lote (adiantarOResto, adiantarDoMapa) pedia o da
  // Pokédex — o da espécie original — e ele ocupava o lugar do desenho.
  const desenho = DB.SPECIES?.[id]?.spriteUrl;
  if (desenho) return pedirMonUrl(id, desenho);
  if (!id || pedidos.has(id)) return;
  pedidos.add(id);
  findMon("pokemon", id, dex).then((img) => {
    if (img) { SpriteStore.pokemon[id] = talvezHackear(id, img, "f"); SpriteStore.loaded++; }
    else deNovo(id, () => pedirMon(id, dex));
  });
  if (!SpriteStore.pokemonBack[id]) {
    findMon("pokemon/back", id, dex).then((img) => {
      if (img) SpriteStore.pokemonBack[id] = talvezHackear(id, img, "c");
    });
  }
}

/** O DESENHO DE UMA FORMA ÚNICA (src/data/formas-unicas.js): um PNG com
 *  caminho próprio (assets/unicas/...), e não o número da Pokédex. */
export function pedirMonUrl(id, caminho, costas = false) {
  const chave = costas ? id + ":costas" : id;
  if (!id || pedidos.has(chave)) return;
  pedidos.add(chave);
  loadImage(url(caminho)).then((img) => {
    if (img) { (costas ? SpriteStore.pokemonBack : SpriteStore.pokemon)[id] = img; SpriteStore.loaded++; }
    else deNovo(chave, () => pedirMonUrl(id, caminho, costas));
  });
}

/** OS SPRITES ANIMADOS DO BLACK/WHITE. O canvas não toca GIF, então
 *  tools/fetch_bw_anim.py deixou cada GIF numa folha de quadros e o tempo de
 *  cada quadro em anim/quadros.json. Aqui a folha vira um canvas por quadro
 *  (um objeto por quadro: o filtro de cor de assets.js guarda cache por ele).
 *  Quem não está no índice simplesmente não anima. */
let indiceAnim = null;
const pedidosAnim = new Set();

// `dex`: o número da Pokédex/forma, ou já a chave do índice ("u/<nome>" é uma
// FORMA ÚNICA, animada por tools/anima_proprios.py)
export function pedirAnim(id, dex) {
  if (!id || !dex || pedidosAnim.has(id)) return;
  pedidosAnim.add(id);
  indiceAnim ||= fetch(url("assets/sprites/pokemon/anim/quadros.json"))
    .then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
  indiceAnim.then(async (indice) => {
    const chave = typeof dex === "string" ? dex : pad3(dex);
    const e = indice[chave];
    if (!e) return;
    const out = {};
    for (const [lado, dir] of [["f", "anim"], ["c", "anim/back"]]) {
      if (!e[lado]) continue;
      const img = await loadImage(url(`assets/sprites/pokemon/${dir}/${chave}.png`));
      if (img) out[lado] = fatiar(img, e[lado]);
    }
    SpriteStore.anim[id] = out;
  });
}

/** folha em grade -> um canvas por quadro, com o fim de cada um no tempo.
 *  Os tempos vêm por quadro ([100, 100, 200...]) ou em blocos de tempo igual
 *  ([[100, 55], [200, 1]] = 55 quadros de 100 ms e um de 200; é assim que
 *  tools/compacta_anim.py guarda, pra o índice ficar pequeno). */
function fatiar(img, [w, h, col, crus]) {
  const tempos = Array.isArray(crus[0]) ? crus.flatMap(([ms, n]) => Array(n).fill(ms)) : crus;
  const quadros = tempos.map((_, i) => {
    const cv = document.createElement("canvas");
    cv.width = w; cv.height = h;
    const c = cv.getContext("2d");
    c.imageSmoothingEnabled = false;
    c.drawImage(img, (i % col) * w, Math.floor(i / col) * h, w, h, 0, 0, w, h);
    return cv;
  });
  let soma = 0;
  return { quadros, fim: tempos.map((ms) => (soma += ms)), total: soma };
}

/** OS POKÉMON ANDANDO NO MAPA (tools/fetch_andar.py, sprites do PMD
 *  SpriteCollab): uma folha com 4 linhas — baixo, cima, esquerda, direita —
 *  de `n` quadros cada, e o tempo de cada quadro em andar/andar.json. */
let indiceAndar = null;
const pedidosAndar = new Set();
const LINHAS_ANDAR = ["baixo", "cima", "esq", "dir"];

/** O VOO (tools/fetch_andar.py --voo): mesma folha de 4 linhas, em andar/voo/,
 *  guardada em SpriteStore.voo. É o "Hover"/"FlapAround" do Mystery Dungeon, ou
 *  o parado dele batendo as asas. */
let indiceVoo = null;
const pedidosVoo = new Set();
export function pedirVoo(id, dex) {
  if (!id || !dex || pedidosVoo.has(id)) return;
  pedidosVoo.add(id);
  indiceVoo ||= fetch(url("assets/sprites/pokemon/andar/voo/voo.json"))
    .then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
  carregarAndar(indiceVoo, "andar/voo", dex, (out) => { (SpriteStore.voo ||= {})[id] = out; });
}
/** o quadro voando pra `lado` naquele instante, ou null */
export function quadroVoo(id, lado, ms) {
  const a = SpriteStore.voo?.[id]?.[lado];
  if (!a) return null;
  const t = ((ms % a.total) + a.total) % a.total;
  let i = 0;
  while (a.fim[i] <= t) i++;
  return a.quadros[i];
}

export function pedirAndar(id, dex) {
  if (!id || !dex || pedidosAndar.has(id)) return;
  pedidosAndar.add(id);
  indiceAndar ||= fetch(url("assets/sprites/pokemon/andar/andar.json"))
    .then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
  carregarAndar(indiceAndar, "andar", dex, (out) => { SpriteStore.andar[id] = out; });
}

function carregarAndar(indicePromessa, pasta, dex, guardar) {
  indicePromessa.then(async (indice) => {
    const e = indice[pad3(dex)];
    if (!e) return;
    const img = await loadImage(url(`assets/sprites/pokemon/${pasta}/${pad3(dex)}.png`));
    if (!img) return;
    const [w, h, n, tempos] = e;
    const out = {};
    LINHAS_ANDAR.forEach((lado, linha) => {
      const quadros = Array.from({ length: n }, (_, i) => {
        const cv = document.createElement("canvas");
        cv.width = w; cv.height = h;
        const c = cv.getContext("2d");
        c.imageSmoothingEnabled = false;
        c.drawImage(img, i * w, linha * h, w, h, 0, 0, w, h);
        return cv;
      });
      let soma = 0;
      out[lado] = { quadros, fim: tempos.map((ms) => (soma += ms)), total: soma };
    });
    guardar(out);
  });
}

/** o quadro andando pra `lado` (baixo/cima/esq/dir) naquele instante, ou null */
export function quadroAndar(id, lado, ms) {
  const a = SpriteStore.andar[id]?.[lado];
  if (!a) return null;
  const t = ((ms % a.total) + a.total) % a.total;
  let i = 0;
  while (a.fim[i] <= t) i++;
  return a.quadros[i];
}

/** A ANIMAÇÃO QUE O JOGADOR DESENHOU no UNIQUEMON pra forma única dele
 *  (`animacao` em src/data/formas-unicas.js): a folha mora junto da forma, em
 *  assets/unicas/, e ganha da animação gerada. */
export function pedirAnimDoJogador(id, anim) {
  if (!id || pedidosAnim.has(id)) return;
  pedidosAnim.add(id);
  loadImage(url(anim.sprite)).then((img) => {
    if (!img) return;
    const ms = (anim.ms || []).map((n) => Math.max(40, Math.min(1000, +n || 100)));
    SpriteStore.anim[id] = { f: fatiar(img, [anim.w, anim.h, anim.col, ms]) };
  });
}

/** o quadro daquele instante (`ms`, em milissegundos), ou null sem animação.
 *  `frenteServe`: sem costas, vale a frente (a FORMA ÚNICA só tem a frente) */
export function quadroAnim(id, costas, ms, frenteServe = false, faixa = null) {
  const tem = SpriteStore.anim[id];
  const a = tem?.[costas ? "c" : "f"] || (frenteServe ? tem?.f : null);
  if (!a) return null;
  // `faixa` [primeiro, último]: só esse pedaço da animação, repetindo (o
  // BLACEPHALON ALFA da missão fica só no "six seven", src/data/missoes.js)
  if (faixa && a.fim.length > faixa[1]) {
    const de = faixa[0] > 0 ? a.fim[faixa[0] - 1] : 0, ate = a.fim[faixa[1]];
    const t = de + ((ms % (ate - de)) + (ate - de)) % (ate - de);
    let i = faixa[0];
    while (a.fim[i] <= t) i++;
    return a.quadros[i];
  }
  const t = ((ms % a.total) + a.total) % a.total;
  let i = 0;
  while (a.fim[i] <= t) i++;
  return a.quadros[i];
}

/** A ARTE SHINY, pedida só quando um shiny precisa ser desenhado.
 *
 *  Shiny é raro (1 em 1024), então pedir o PNG shiny de toda espécie que
 *  aparece seria dobrar os pedidos pra quase nunca usar. Aqui o arquivo só é
 *  procurado na primeira vez que um shiny daquela espécie vai pra tela — e se
 *  ele não existir, quem chamou cai no filtro de cor de assets.js, como antes. */
const pedidosShiny = new Set();

export function pedirMonShiny(id, dex) {
  if (!id || pedidosShiny.has(id)) return;
  pedidosShiny.add(id);
  findMon("pokemon/shiny", id, dex).then((img) => {
    if (img) SpriteStore.pokemonShiny[id] = img;
    else (SpriteStore.semShiny ||= new Set()).add(`${id}:f`);
  });
  findMon("pokemon/shiny/back", id, dex).then((img) => {
    if (img) SpriteStore.pokemonShinyBack[id] = img;
    else (SpriteStore.semShiny ||= new Set()).add(`${id}:c`);
  });
}

/** Arte que chega pronta, sem passar por assets/sprites/pokemon — é como um
 *  DLC entrega o sprite de uma espécie dele (src/systems/dlc.js). Marca o id
 *  como pedido pra ninguém sair procurando arquivo por cima. */
export function registrarSpriteMon(id, frente, costas = null) {
  pedidos.add(id);
  if (frente) { SpriteStore.pokemon[id] = frente; SpriteStore.loaded++; SpriteStore.missing?.delete?.(id); }
  if (costas) SpriteStore.pokemonBack[id] = costas;
}

/** Adianta o que já se sabe que vai aparecer (a sua equipe, o que mora no mapa
 *  em que você está). O resto chega sozinho, na hora. */
export function adiantarMons(lista) {
  for (const { id, dex } of lista || []) pedirMon(id, dex);
}

const daEspecie = (id) => {
  const sp = DB.SPECIES?.[id];
  return sp ? { id: sp.id || id, dex: sp.spriteDex || sp.dex } : null;
};

/** Tudo que pode aparecer NESTE mapa: a sua equipe, quem mora na grama, os
 *  Pokémon dos treinadores e o que estiver guardado no PC. Chamado a cada
 *  troca de mapa — assim o sprite já está aqui quando o bicho aparece, em vez
 *  de mostrar a arte provisória por um instante. */
export function adiantarDoMapa(state) {
  const ids = new Set();
  for (const m of state?.party || []) ids.add(m.species);
  const mapa = DB.MAPS?.[state?.player?.map];
  for (const e of mapa?.encounters || []) ids.add(e.id);
  for (const npc of mapa?.npcs || []) {
    for (const p of npc.trainer?.party || []) ids.add(p.id);
    if (npc.boss?.id) ids.add(npc.boss.id);
    if (npc.starter) ids.add(npc.starter);
  }
  adiantarMons([...ids].map(daEspecie).filter(Boolean));
}

/** Depois que o jogo já está rodando, o resto vem sozinho, de pouquinho em
 *  pouquinho: em uns segundos TODOS os sprites estão aqui, e daí em diante
 *  ninguém mais vê arte provisória — sem atrasar a abertura, que era o motivo
 *  de não pedir tudo de uma vez no boot. */
export function adiantarOResto(porVez = 6, intervalo = 200) {
  const fila = Object.values(DB.SPECIES || {})
    .filter((sp) => !sp.fusao && !pedidos.has(sp.id))
    .map((sp) => ({ id: sp.id, dex: sp.spriteDex || sp.dex }));
  const passo = () => {
    for (let i = 0; i < porVez && fila.length; i++) {
      const sp = fila.shift();
      pedirMon(sp.id, sp.dex);
    }
    if (fila.length) setTimeout(passo, intervalo);
  };
  setTimeout(passo, intervalo);
}

/** Roda em segundo plano; o jogo já está rodando enquanto isso.
 *  Aqui ficam só os que são precisos SEMPRE: os personagens do mapa e os
 *  tiles. Pokémon é pedido por `pedirMon`, quando aparece. */
export async function loadExternalSprites(actorNames) {
  const jobs = [];

  for (const name of actorNames) {
    jobs.push(loadImage(url(`assets/sprites/overworld/${name}.png`)).then((img) => {
      if (!img) return;
      const folha = sliceActorSheet(img);
      SpriteStore.overworld[name] = folha;
      SpriteStore.loaded++;
      // O MEIO PASSO (tools/andar_meio.py): 2 colunas x 3 linhas, viram os
      // quadros 4 (meio A) e 5 (meio B) de cada direção
      return loadImage(url(`assets/sprites/overworld/meio/${name}.png`)).then((m) => {
        if (!m) return;
        const meio = sliceActorSheet(m, 2);
        for (const d of ["down", "up", "left", "right"]) folha[d].push(...meio[d]);
      });
    }));
  }
  for (const [ch, file] of Object.entries(TILE_FILES)) {
    jobs.push(loadImage(url(`assets/sprites/tiles/${file}.png`)).then((img) => {
      if (img) { SpriteStore.tiles[ch] = img; SpriteStore.loaded++; }
    }));
  }

  await Promise.all(jobs);
  if (SpriteStore.loaded) console.log(`%c[sprites] ${SpriteStore.loaded} arquivo(s) externo(s) carregado(s)`, "color:#59d99b");
  return SpriteStore;
}
