// OS SÍMBOLOS DOS TIPOS (assets/sprites/tipos/*.png, 64x64; a ÁGUA é desenho do
// CAIO) no jogo: o quadradinho do tipo do lado do nome dele, na batalha, na
// Pokédex, no PC... Quem não tem símbolo (LUZ) ou ainda não carregou fica só
// com o nome.
import { url } from "./base.js";
import { DB } from "../data/index.js";
import { drawText, CHAR_W } from "./font.js";

const nomeDoArquivo = (tipo) => String(tipo).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const COM_SIMBOLO = new Set(["aco", "agua", "dragao", "eletrico", "fada", "fantasma", "fogo", "gelo", "glitch", "inseto",
  "lutador", "normal", "pedra", "planta", "psiquico", "sombrio", "terra", "veneno", "voador"]);

const imagens = new Map();
function imagem(nome) {
  if (!imagens.has(nome)) { const im = new Image(); im.src = url(`assets/sprites/tipos/${nome}.png`); imagens.set(nome, im); }
  const im = imagens.get(nome);
  return im.complete && im.naturalWidth ? im : null;
}

// encolhido uma vez só, alisando (senão a borda e o desenho perdem pixels)
const pequenos = new Map();
function noTamanho(nome, L) {
  const k = nome + ":" + L;
  if (pequenos.has(k)) return pequenos.get(k);
  let de = imagem(nome);
  if (!de) return null;
  let lado = 64;
  while (lado > L) {
    lado = Math.max(L, lado / 2);
    const c = document.createElement("canvas"); c.width = c.height = lado;
    const g = c.getContext("2d");
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high";
    g.drawImage(de, 0, 0, lado, lado);
    de = c;
  }
  pequenos.set(k, de);
  return de;
}

/** desenha o símbolo do `tipo` em (x, y), `L` pixels de lado; diz se desenhou */
export function simboloTipo(ctx, tipo, x, y, L = 10) {
  const nome = nomeDoArquivo(tipo);
  const im = COM_SIMBOLO.has(nome) && noTamanho(nome, L);
  if (!im) return false;
  ctx.drawImage(im, x, y);
  return true;
}
// carrega todos logo de cara, pra não piscar na primeira batalha
if (typeof Image !== "undefined") for (const n of COM_SIMBOLO) imagem(n);

/** símbolo + nome (na cor do tipo). Sem símbolo, o nome começa no próprio x. */
export function tipoComNome(ctx, tipo, x, y, cor, nome = tipo) {
  const tem = simboloTipo(ctx, tipo, x, y - 1, 10);
  drawText(ctx, nome, tem ? x + 12 : x, y, DB.TYPE_COLOR?.[tipo] || cor);
}

/** todos os tipos numa linha só de `larg` pixels: com o nome inteiro se couber,
 *  senão com quatro letras, senão só os símbolos */
export function tiposEmLinha(ctx, tipos, x, y, larg, cor) {
  const conta = (n) => tipos.reduce((s, t) => s + 12 + Math.min(n, t.length) * CHAR_W + 4, -4);
  const n = conta(99) <= larg ? 99 : conta(4) <= larg ? 4 : 0;
  for (const t of tipos) {
    if (n) tipoComNome(ctx, t, x, y, cor, t.slice(0, n));
    else if (!simboloTipo(ctx, t, x, y - 1, 10)) drawText(ctx, t[0], x, y, cor);
    x += 12 + Math.min(n, t.length) * CHAR_W + 4;
  }
}
