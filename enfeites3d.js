// Enfeites com volume. Cada um cabe em uma caixa de -50 a 50, com a frente em +z.
import * as THREE from 'three';
import { miniatura, FORMAS, corPadrao } from './arte.js';

const cache = new Map(), mats = {};
const mat = (id, o, T = THREE.MeshStandardMaterial) => mats[id] ??= new T(o);
const metal = () => mat('metal', { color: '#d9dbe2', metalness: 1, roughness: .22, side: THREE.DoubleSide });
function textura(tec, k) { const c = document.createElement('canvas'); c.width = c.height = 256; miniatura(c, tec, k); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
function forma2d(nome, n = 90) { // contorno do desenho em Shape
  const d = FORMAS[nome], p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', d); const L = p.getTotalLength();
  return new THREE.Shape(Array.from({ length: n }, (_, i) => { const q = p.getPointAtLength(L * i / n); return new THREE.Vector2(q.x, -q.y); }));
}
const malha = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
const disco = perfil => { const g = new THREE.LatheGeometry(perfil.map(([r, z]) => new THREE.Vector2(r, z)), 40); g.rotateX(Math.PI / 2); return g; };
const plano = g => { const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, .5 + p.getX(i) / 118, .5 + p.getY(i) / 118); return g; };

const FAZ = {
  broche(k) {
    const g = new THREE.Group(), topo = plano(disco([[0, 15], [16, 14.4], [30, 12], [41, 7.5], [47, 1]]));
    g.add(malha(topo, new THREE.MeshPhysicalMaterial({ map: textura('broche', k), roughness: .35, clearcoat: 1, clearcoatRoughness: .08, side: THREE.DoubleSide })), malha(new THREE.TorusGeometry(47, 2.6, 10, 44), metal(), 0, 0, 1.5));
    return g;
  },
  retalho(k) { // botão costurado
    const g = new THREE.Group(), cor = corPadrao('retalho', k), m = new THREE.MeshPhysicalMaterial({ color: cor, roughness: .3, clearcoat: .7, side: THREE.DoubleSide });
    g.add(malha(disco([[0, 5], [25, 5], [29, 9.5], [36, 11], [41, 7], [41, 1], [0, 0]]), m));
    const furo = mat('furo', { color: '#17130f', roughness: 1 }), linha = mat(k % 6 === 5 ? 'lv' : 'lb', { color: k % 6 === 5 ? '#c3182b' : '#ffffff', roughness: .9 });
    for (const [x, y] of [[-9, -9], [9, -9], [-9, 9], [9, 9]]) g.add(malha(new THREE.CircleGeometry(4.8, 14), furo, x, y, 5.3));
    for (const s of [1, -1]) { const f = malha(new THREE.CapsuleGeometry(2.4, 23, 4, 8), linha, 0, 0, 7 + s); f.rotation.z = s * Math.PI / 4; g.add(f); }
    return g;
  },
  pedra(k) {
    const g = new THREE.Group(), cor = ['#ff3f7c', '#2f74ff', '#ffc83a', '#eef2ff'][k % 4];
    const gema = new THREE.CylinderGeometry(15, 33, 15, 8, 1).toNonIndexed(); gema.rotateX(Math.PI / 2); gema.computeVertexNormals();
    g.add(malha(gema, new THREE.MeshPhysicalMaterial({ color: cor, roughness: .04, metalness: .35, clearcoat: 1, flatShading: true, emissive: cor, emissiveIntensity: .18 }), 0, 0, 9));
    const per = new THREE.InstancedMesh(new THREE.SphereGeometry(6.2, 12, 9), mat('perola', { color: '#fff4e6', roughness: .18, metalness: .15 }), 16), M = new THREE.Matrix4();
    for (let i = 0; i < 16; i++) per.setMatrixAt(i, M.makeTranslation(42 * Math.cos(i * Math.PI / 8), 42 * Math.sin(i * Math.PI / 8), 5)); per.castShadow = true; g.add(per); return g;
  },
  jeans(k) {
    const g = new THREE.Group(); if (k % 4 === 2) { g.add(malha(disco([[0, 17], [12, 15], [22, 9], [27, 1]]), metal())); return g; }
    const s = forma2d(['coracao', 'cruz', '', 'estrela'][k % 4]);
    g.add(malha(plano(new THREE.ExtrudeGeometry(s, { depth: 3, bevelSize: 4, bevelThickness: 3, bevelSegments: 3, curveSegments: 4 })), new THREE.MeshStandardMaterial({ map: textura('jeans', k), roughness: .95 }))); return g;
  },
  bordado(k) {
    const g = new THREE.Group(), cor = ['#d8213a', '#ee86a4', '#efd253', '#2d4aa6'], fio = c => { const id = 'fio' + c; if (!mats[id]) { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const q = cv.getContext('2d'); q.fillStyle = c; q.fillRect(0, 0, 64, 64); for (let i = 0; i < 64; i += 4) { q.fillStyle = 'rgba(0,0,0,.28)'; q.fillRect(0, i, 64, 1.3); q.fillStyle = 'rgba(255,255,255,.22)'; q.fillRect(0, i + 2, 64, 1); } const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; mats[id] = new THREE.MeshStandardMaterial({ map: t, roughness: .62 }); } return mats[id]; };
    const pet = cache.get('petala') || new THREE.SphereGeometry(1, 20, 12); cache.set('petala', pet);
    const p = (d, a, w, h, z, c, zz = 0) => { const o = malha(pet, fio(c), d * Math.cos(a), d * Math.sin(a), zz); o.scale.set(w, h, z); o.rotation.z = a; g.add(o); };
    for (const a of [-.45, -2.7]) p(44, a, 23, 9, 4, cor[3]);
    for (let i = 0; i < 6; i++) p(24, i * Math.PI / 3, 20, 13, 7, cor[k % 4], 2); p(0, 0, 12, 12, 10, cor[[2, 0, 1, 2][k % 4]], 4); return g;
  },
  lantejoula(k) {
    const s = forma2d(['coracao', 'cruz', 'estrela', 'raio'][k % 4], 60), pts = s.getPoints(), dentro = (x, y) => { let d = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) if ((pts[i].y > y) !== (pts[j].y > y) && x < (pts[j].x - pts[i].x) * (y - pts[i].y) / (pts[j].y - pts[i].y) + pts[i].x) d = !d; return d; };
    const L = []; for (let j = 0, y = -50; y < 50; y += 6.4, j++) for (let x = -52 + (j % 2) * 3.7; x < 52; x += 7.4) if (dentro(x, y)) L.push([x, y]);
    const im = new THREE.InstancedMesh(new THREE.CylinderGeometry(4.6, 4.6, .9, 9).rotateX(Math.PI / 2), mat('lant', { color: '#fff', metalness: .85, roughness: .24 }), L.length), o = new THREE.Object3D(), c = new THREE.Color(), base = new THREE.Color(corPadrao('lantejoula', k));
    L.forEach(([x, y], i) => { o.position.set(x, y, 3 + (i % 3) * .8); o.rotation.set((Math.random() - .5) * .75, (Math.random() - .5) * .75 + .2, 0); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, c.copy(base).offsetHSL((Math.random() - .5) * .04, 0, (Math.random() - .5) * .16)); });
    im.castShadow = im.receiveShadow = true; const g = new THREE.Group(); g.add(im); return g;
  },
};
export const PLANOS = ['caneta', 'tinta']; // tinta e caneta não têm volume: aderem ao tecido
export function enfeite(tec, k) { const id = tec + k; if (!cache.has(id)) cache.set(id, FAZ[tec](k)); return cache.get(id).clone(); }
export const texturaPlana = (tec, k) => { const id = 'tx' + tec + k; if (!cache.has(id)) cache.set(id, textura(tec, k)); return cache.get(id); };

/* ---------- ferramentas que trabalham na peça (a ponta fica na origem) ---------- */
export function ferramentas() {
  const f = {}, eixo = (g, y) => g.translate(0, y, 0), aco = metal(), preto = mat('preto', { color: '#17171b', roughness: .35 }), G = (...m) => { const g = new THREE.Group(), i = new THREE.Group(); i.add(...m); i.rotation.set(.75, 0, -.55); g.add(i); g.visible = false; return g; };
  f.agulha = G(malha(eixo(new THREE.CylinderGeometry(.0045, .0008, .3, 10), .15), aco), malha(new THREE.TorusGeometry(.008, .0022, 6, 14), aco, 0, .305));
  f.caneta = G(malha(eixo(new THREE.CylinderGeometry(.007, .003, .03, 10), .015), preto), malha(eixo(new THREE.CylinderGeometry(.021, .012, .05, 18), .055), aco), malha(eixo(new THREE.CylinderGeometry(.021, .021, .27, 20), .215), preto), malha(eixo(new THREE.CylinderGeometry(.0216, .0216, .05, 20), .19), mat('faixa', { color: '#f2ec9b', roughness: .4 })));
  const cerda = new THREE.LatheGeometry([[0, 0], [.012, .015], [.03, .05], [.027, .085]].map(([a, b]) => new THREE.Vector2(a, b)), 20);
  f.pincel = G(malha(cerda, new THREE.MeshStandardMaterial({ color: '#ff3c46', roughness: .5 })), malha(eixo(new THREE.CylinderGeometry(.021, .027, .05, 20), .11), aco), malha(eixo(new THREE.CylinderGeometry(.009, .022, .3, 16), .285), mat('madeira', { color: '#c98a4a', roughness: .5 })));
  return f;
}
