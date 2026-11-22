// OS MODELOS 3D DE VERDADE (pedido do CAIO, nov/2026: "bota esse modelo 3d no
// jogo" — o WAILORD que ele tem na galeria do 3D INSTALLER, ~/3d-installer).
// É um arquivo .glb (assets/modelos/), lido pelo three.js (src/vendor/three, só
// carregado quando um modelo aparece pela primeira vez). Cada quadro o modelo é
// desenhado PEQUENO numa tela à parte, vista de cima na diagonal como o mapa, e
// essa tela vai pro jogo sem suavizar — vira pixel, no estilo do resto.

const modelos = {};          // nome -> { objeto, raio } quando carregou; null = carregando
let T = null;                // o three.js
let palco = null;            // { renderer, cena, camera }

async function three() {
  return (T ||= await import("../vendor/three/three.module.min.js"));
}

/** começa a carregar o modelo `nome` de `url` (uma vez só). `mexe`: uma parte
 *  que BALANÇA — { pecas: /nome das peças/, pivo: [x, y, z] (onde ela gira, nas
 *  medidas do modelo), eixo: "x"|"y"|"z", amplitude (radianos), vel } */
export function pedirModelo(nome, url, mexe = null, opcoes = {}) {
  if (nome in modelos) return;
  modelos[nome] = null;
  (async () => {
    const THREE = await three();
    const { GLTFLoader } = await import("../vendor/three/GLTFLoader.js");
    const loader = new GLTFLoader();
    // os modelos da Pokemon-3D-api vêm apertados no DRACO (os robôs da Rocket)
    if (opcoes.draco) {
      const { DRACOLoader } = await import("../vendor/three/DRACOLoader.js");
      loader.setDRACOLoader(new DRACOLoader().setDecoderPath(new URL("../vendor/draco/", import.meta.url).href));
    }
    const gltf = await loader.loadAsync(url);
    const objeto = gltf.scene;
    // ROBÔ (os robôs da EQUIPE ROCKET, src/data/robos-rocket.js): a pele do
    // bicho vira lata — cinza azulado e brilhante, com a textura por baixo
    const mats = [];
    objeto.traverse((o) => {
      if (!o.isMesh) return;
      const lista = Array.isArray(o.material) ? o.material : [o.material];
      const novos = lista.map((m) => {
        const n = m.clone();
        if (opcoes.robo) {
          n.color = new THREE.Color(opcoes.robo);
          if ("metalness" in n) { n.metalness = 0.55; n.roughness = 0.3; }
        }
        if (n.emissive) mats.push(n);
        return n;
      });
      o.material = Array.isArray(o.material) ? novos : novos[0];
    });
    // A PARTE QUE MEXE (o rabo do WAILORD): as peças vão pra dentro de um pivô
    // no lugar em que elas se dobram, e é o pivô que balança
    let pivo = null;
    if (mexe) {
      objeto.updateMatrixWorld(true);
      pivo = new THREE.Group();
      pivo.position.set(...mexe.pivo);
      objeto.add(pivo);
      objeto.updateMatrixWorld(true);
      const pecas = [];
      objeto.traverse((o) => { if (o.isMesh && mexe.pecas.test(o.name || o.parent?.name || "")) pecas.push(o); });
      for (const p of pecas) pivo.attach(p);
    }
    // centraliza no chão: o meio do modelo no (0, ?, 0) e a base no y = 0
    const caixa = new THREE.Box3().setFromObject(objeto);
    const meio = caixa.getCenter(new THREE.Vector3());
    objeto.position.set(-meio.x, -caixa.min.y, -meio.z);
    const grupo = new THREE.Group();
    grupo.add(objeto);
    const tam = caixa.getSize(new THREE.Vector3());
    modelos[nome] = { objeto: grupo, comprimento: Math.max(tam.x, tam.z), altura: tam.y, pivo, mexe, mats, largura: tam.x };
  })().catch((e) => { console.warn("[modelo3d]", nome, e); delete modelos[nome]; });
}

export const modeloPronto = (nome) => !!modelos[nome];

/** acende o modelo inteiro de uma cor (apanhou = branco; vai atacar = vermelho);
 *  forca 0 apaga */
export function acender(nome, cor = 0xffffff, forca = 0) {
  const m = modelos[nome];
  if (!m || !T) return;
  for (const mat of m.mats) { mat.emissive.setHex(cor); mat.emissiveIntensity = forca; }
}

function prepararPalco(THREE) {
  if (palco) return palco;
  const cv = document.createElement("canvas");
  const renderer = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  const cena = new THREE.Scene();
  cena.add(new THREE.HemisphereLight(0xffffff, 0x556677, 1.7));
  const sol = new THREE.DirectionalLight(0xffffff, 1.9);
  sol.position.set(-3, 6, 4);
  cena.add(sol);
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
  palco = { cv, renderer, cena, camera, atual: null };
  return palco;
}

/** Desenha o modelo `nome` no jogo: o meio dele em (sx, sy) na tela, com
 *  `comprimento` pixels de ponta a ponta, virado `angulo` (0 = a cabeça pra
 *  esquerda, como o modelo foi feito). `boia`: sobe e desce em pixels. */
// `inclina`: tomba o modelo pra câmera (radianos, em volta do x), pra ver mais
// de cima — o TORTERRA da ilha, que tem que mostrar o casco e não a barriga
export function desenharModelo(ctx, nome, sx, sy, { comprimento = 64, angulo = 0, boia = 0, t = 0, altura = 0, antes = null, inclina = 0 } = {}) {
  const m = modelos[nome];
  if (!m || !T) return false;
  if (altura) return desenharEmPe(ctx, m, sx, sy, altura, angulo, boia, t, antes);
  const P = prepararPalco(T);
  // o tamanho da tela à parte: o modelo inteiro cabe, de qualquer lado
  const L = Math.ceil(comprimento * 1.15), A = Math.ceil(comprimento * 0.9);
  if (P.cv.width !== L || P.cv.height !== A) P.renderer.setSize(L, A, false);
  if (P.atual !== m.objeto) {
    if (P.atual) P.cena.remove(P.atual);
    P.cena.add(m.objeto);
    P.atual = m.objeto;
  }
  m.objeto.rotation.y = angulo;
  m.objeto.rotation.x = inclina;
  if (m.pivo) m.pivo.rotation[m.mexe.eixo] = Math.sin(t * m.mexe.vel) * m.mexe.amplitude;
  // a câmera: de cima e um pouco de frente (o mapa é visto assim), em
  // perspectiva nenhuma — 1 unidade do modelo = comprimento / tamanho pixels
  const escala = m.comprimento / comprimento;      // unidades por pixel
  const cam = P.camera;
  cam.left = -L / 2 * escala; cam.right = L / 2 * escala;
  cam.top = A / 2 * escala; cam.bottom = -A / 2 * escala;
  // (a 6 unidades, como era pro WAILORD; modelo grande — os da Pokemon-3D-api
  // têm 15, 30 unidades — põe a câmera mais longe, senão ela fica DENTRO dele)
  const D = Math.max(6, Math.max(m.comprimento, m.altura) * 1.5);
  cam.near = 0.01; cam.far = D * 6;
  cam.position.set(0, m.altura * 0.5 + D, D);
  cam.lookAt(0, m.altura * 0.3, 0);
  cam.updateProjectionMatrix();
  P.renderer.render(P.cena, cam);
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(P.cv, Math.round(sx - L / 2), Math.round(sy - A / 2 - boia));
  ctx.restore();
  return true;
}

/** EM PÉ (os robôs da Rocket): `altura` pixels do pé à cabeça, o PÉ em (sx, sy)
 *  e virado `angulo` (0 = de frente pra você). `antes(objeto, t)` mexe nas
 *  peças antes de tirar a foto (as garras, a esteira). */
function desenharEmPe(ctx, m, sx, sy, altura, angulo, boia, t, antes) {
  const P = prepararPalco(T);
  const escala = m.altura / altura;                        // unidades por pixel
  const lado = Math.ceil(Math.max(altura, m.comprimento / escala) * 1.5);
  if (P.cv.width !== lado || P.cv.height !== lado) P.renderer.setSize(lado, lado, false);
  if (P.atual !== m.objeto) {
    if (P.atual) P.cena.remove(P.atual);
    P.cena.add(m.objeto);
    P.atual = m.objeto;
  }
  m.objeto.rotation.y = angulo;
  if (m.pivo) m.pivo.rotation[m.mexe.eixo] = Math.sin(t * m.mexe.vel) * m.mexe.amplitude;
  antes?.(m.objeto, t);
  const cam = P.camera, D = Math.max(m.altura, m.comprimento) * 4;
  cam.left = -lado / 2 * escala; cam.right = lado / 2 * escala;
  cam.top = lado / 2 * escala; cam.bottom = -lado / 2 * escala;
  cam.near = 0.01; cam.far = D * 4;
  // de frente e um pouco de cima, como os bonecos do mapa
  cam.position.set(0, m.altura * 0.5 + D * 0.55, D);
  cam.lookAt(0, m.altura * 0.5, 0);
  cam.updateProjectionMatrix();
  P.renderer.render(P.cena, cam);
  // onde o PÉ caiu na foto
  const pe = new T.Vector3(0, 0, 0).project(cam);
  const py = (1 - (pe.y + 1) / 2) * lado;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(P.cv, Math.round(sx - lado / 2), Math.round(sy - py - boia));
  ctx.restore();
  return true;
}

/** um modelo feito NO CÓDIGO, peça por peça (o MEGA-MEGA-MEOWTH da Rocket):
 *  `construir(THREE)` devolve o grupo, com o pé no y = 0 */
export function registrarModelo(nome, construir) {
  if (nome in modelos) return;
  modelos[nome] = null;
  three().then((THREE) => {
    const objeto = construir(THREE);
    const mats = [];
    objeto.traverse((o) => { if (o.isMesh && o.material.emissive && !mats.includes(o.material)) mats.push(o.material); });
    const caixa = new THREE.Box3().setFromObject(objeto), tam = caixa.getSize(new THREE.Vector3());
    const grupo = new THREE.Group();
    grupo.add(objeto);
    modelos[nome] = { objeto: grupo, comprimento: Math.max(tam.x, tam.z), altura: caixa.max.y, pivo: null, mexe: null, mats };
  }).catch((e) => { console.warn("[modelo3d]", nome, e); delete modelos[nome]; });
}
