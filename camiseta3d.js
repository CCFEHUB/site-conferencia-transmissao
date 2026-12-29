// Camiseta 3D. A peça vem de assets/camiseta.bin, tecido simulado por ferramentas/costurar.mjs.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { PX, novaFace, pintarFace, CAIXA, CAIXA_LINHA } from './arte.js';
import { criarPano, vestir, GLSL } from './pano.js';
import { enfeite, texturaPlana, PLANOS, ferramentas } from './enfeites3d.js';

const CENTRO_Y = -.08, LADO = 1.5, ESC = LADO / PX, PI = Math.PI, preso = THREE.MathUtils.clamp;
const lerp = (a, b, t) => a + (b - a) * t;

async function peca() {
  const buf = await (await fetch('assets/camiseta.bin' + '?v=' + document.documentElement.dataset.v)).arrayBuffer(), cab = new Uint32Array(buf, 0, 6); let o = 24;
  const pega = (T, n) => { const a = new T(buf, o, n); o += n * 2; return a; };
  return [1, -1].map((sinal, q) => {
    const [m, ng, ni] = cab.slice(q * 3, q * 3 + 3), P = Float32Array.from(pega(Int16Array, m * 3), v => v / 20000), U = Float32Array.from(pega(Int16Array, m * 2), v => v / 20000), N = Float32Array.from(pega(Int16Array, m * 3), v => v / 32000), gola = pega(Uint16Array, ng), idx = pega(Uint16Array, ni);
    const g = new THREE.BufferGeometry(), uv = new Float32Array(m * 2); for (let i = 0; i < m; i++) { uv[i * 2] = .5 + sinal * U[i * 2] / LADO; uv[i * 2 + 1] = .5 + (U[i * 2 + 1] - CENTRO_Y) / LADO; }
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('molde', new THREE.BufferAttribute(U, 2)); g.setIndex(new THREE.BufferAttribute(idx, 1));
    return { g, sinal, borda: [...gola].map(i => ({ i, m: U[i * 2], p: new THREE.Vector3().fromArray(P, i * 3) })) };
  });
}
function ribana(F, C) { // faixa canelada que acompanha o decote
  const volta = [...F.borda.sort((a, b) => a.m - b.m), ...C.borda.sort((a, b) => b.m - a.m)].filter((_, i) => i % 2 === 0).map(b => b.p);
  const n = 220, m = 10, pos = [], idx = [], ct = new THREE.Vector3(), p = new THREE.Vector3(), d = new THREE.Vector3(); volta.forEach(v => ct.add(v)); ct.divideScalar(volta.length);
  const ps = new THREE.CatmullRomCurve3(volta, true, 'centripetal').getSpacedPoints(n).slice(0, n); for (let v = 0; v < 6; v++) { const c = ps.map(q => q.clone()); ps.forEach((q, i) => q.lerp(c[(i + 1) % n].clone().add(c[(i + n - 1) % n]).multiplyScalar(.5), .5)); }
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { p.copy(ps[i % n]); d.copy(p).sub(ct); d.y *= .4; d.normalize(); const t = j / m, bojo = Math.sin(t * PI) * .011 + (i % 2) * .0012, den = (t - .25) * .06; pos.push(p.x - d.x * (den * .75 - bojo), p.y - d.y * den * .5 + den * .62 + d.y * bojo, p.z - d.z * (den * .75 - bojo)); }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

export async function criarCamiseta(canvas, { aoTocar, aoSelecionar, aoMover, aoFormar, cores = ['#f2f2ee'], calmo }) {
  const [[F, C], vivo] = await Promise.all([peca(), criarPano()]), panos = { frente: F, costas: C }; vestir([F, C]);
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); r.toneMapping = THREE.NeutralToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
  const cena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, .1, 20);
  cena.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), .04).texture; cena.environmentIntensity = .4;
  const luz = (cor, i, x, y, z) => { const l = new THREE.DirectionalLight(cor, i); l.position.set(x, y, z); cena.add(l); return l; };
  const sol = luz('#ffffff', 2.12, -2.5, 2.3, 2.6); luz('#28e1ff', .28, 3.2, .4, -1.4); luz('#ff3c46', .28, -3.2, -.4, -1.4);
  sol.castShadow = true; sol.shadow.mapSize.setScalar(1024); Object.assign(sol.shadow.camera, { left: -1.15, right: 1.15, top: 1.15, bottom: -1.15, near: 1, far: 7 }); sol.shadow.bias = -.0004; sol.shadow.normalBias = .02; sol.shadow.radius = 7; sol.shadow.intensity = .5; // sombra macia: a dura desenhava um triângulo na manga

  /* ---------- tecido: balanço, toque, costuras e trama ---------- */
  const U = { ...vivo.U, uT: { value: 0 }, uJ: { value: 2 } };
  const tecido = (m, extra) => {
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U, extra);
      s.vertexShader = 'varying vec2 vM;\n' + GLSL + s.vertexShader
        .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
          {vec3 fv=cross(objectNormal,fio.xyz)*fio.w;const float h=.025;vec3 dU=(pano(molde+vec2(h,0.))-pano(molde-vec2(h,0.)))/(2.*h),dV=(pano(molde+vec2(0.,h))-pano(molde-vec2(0.,h)))/(2.*h);
          objectNormal=normalize(objectNormal-fio.xyz*dot(dU,objectNormal)-fv*dot(dV,objectNormal));}`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          vM=molde;transformed+=pano(molde);`);
      // enquanto a poeira chega, o tecido aparece de baixo para cima
      s.fragmentShader = 'uniform float uJ;varying vec2 vM;\n' + s.fragmentShader.replace('void main() {', `void main() {
          if(uJ<1.&&uJ<.3+.5*clamp((vM.y+.76)/1.42,0.,1.)+.14*fract(sin(dot(floor(vM*110.),vec2(127.1,311.7)))*43758.5453))discard;`);
      if (!extra) return;
      s.fragmentShader = 'uniform sampler2D uAnt;uniform float uRev;\n' + s.fragmentShader
        .replace('#include <map_fragment>', `vec4 cN=texture2D(map,vMapUv);if(uRev<1.5)cN=mix(texture2D(uAnt,vMapUv),cN,smoothstep(uRev+.003,uRev-.003,vMapUv.x));diffuseColor*=cN;
          vec2 q=vec2(abs(vM.x),vM.y);float px=max(fwidth(vM.x),fwidth(vM.y));
          float dB=q.y+.76-.025*pow(min(q.x/.6,1.),2.6);bool mg=q.x>.622&&q.y>-.25;float dM=mg?dot(q-vec2(.632,-.2),vec2(-.444,.896)):9.;float tA=clamp((q.y+.13)/.73,0.,1.);float dA=q.y>-.13&&q.y<.66?q.x-(mix(.612,.475,tA)-.055*sin(3.1416*tA)):9.;
          float dH=min(mg?9.:dB,dM);float corre=mg?dot(q,vec2(.896,.444)):q.x;float ponto=smoothstep(.25,.4,abs(fract(corre*70.)-.5)+.12);
          float w=.0022+px*.6;float pes=(1.-smoothstep(w*.4,w,abs(dH-.041)))+(1.-smoothstep(w*.4,w,abs(dH-.052)));float cos_=1.-smoothstep(w*.5,w*1.3,abs(dA));
          diffuseColor.rgb*=1.-.3*pes*ponto-.32*cos_;`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          float perto=1.-smoothstep(.0009,.0024,px);float alt=.0011*smoothstep(.046,.04,dH)*step(0.,dH)+.0014*smoothstep(-.004,.004,dA)*step(dA,1.)+perto*.00035*sin(vM.x*1700.)*(.6+.4*sin(vM.y*2100.+sin(vM.x*1700.)*1.2));
          normal=perturbNormalArb(-vViewPosition,normal,vec2(dFdx(alt),dFdy(alt))*1.4,faceDirection);`);
    };
    m.customProgramCacheKey = () => extra ? 'pano' : 'simples'; return m;
  };
  const faces = { frente: novaFace(), costas: novaFace() }, tex = {}, rev = {}, corpo = new THREE.Group(), alvos = [];
  const forro = tecido(new THREE.MeshStandardMaterial({ color: '#dcdcd8', roughness: 1, side: THREE.BackSide })), fundo = tecido(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }));
  const textura = (c, cor) => { const x = new THREE.CanvasTexture(c); x.anisotropy = 8; if (cor) x.colorSpace = THREE.SRGBColorSpace; return x; };
  for (const [nome, p] of Object.entries(panos)) {
    const f = faces[nome], t = tex[nome] = { cor: textura(f.cor, 1), relevo: textura(f.relevo), brilho: textura(f.brilho) }, ant = document.createElement('canvas'); ant.width = ant.height = nome === 'costas' ? PX : 4; t.ant = textura(ant, 1); rev[nome] = { uAnt: { value: t.ant }, uRev: { value: 2 } };
    const m = new THREE.Mesh(p.g, tecido(new THREE.MeshPhysicalMaterial({ map: t.cor, bumpMap: t.relevo, bumpScale: 4, roughnessMap: t.brilho, metalnessMap: t.brilho, roughness: 1, metalness: 1, specularIntensity: .4, sheen: .22, sheenRoughness: .9 }), rev[nome]));
    m.name = nome; m.castShadow = m.receiveShadow = true; m.customDepthMaterial = fundo; alvos.push(m); const d = new THREE.Mesh(p.g, forro); d.receiveShadow = true; corpo.add(m, d);
  }
  const golaG = ribana(F, C); { // a gola acompanha o ponto mais próximo do decote
    const P = golaG.attributes.position, n = P.count, m = new Float32Array(n * 2), l = new Float32Array(n), f = new Float32Array(n * 4), v = new THREE.Vector3(), B = [F, C].flatMap(k => k.borda.map(b => ({ ...b, a: k.g.attributes })));
    for (let i = 0; i < n; i++) { v.fromBufferAttribute(P, i); let q = B[0], d = 9; for (const b of B) { const e = v.distanceToSquared(b.p); if (e < d) { d = e; q = b; } } m.set([q.a.molde.getX(q.i), q.a.molde.getY(q.i)], i * 2); l[i] = q.a.lado.getX(q.i); f.set(q.a.fio.array.subarray(q.i * 4, q.i * 4 + 4), i * 4); }
    golaG.setAttribute('molde', new THREE.BufferAttribute(m, 2)); golaG.setAttribute('lado', new THREE.BufferAttribute(l, 1)); golaG.setAttribute('fio', new THREE.BufferAttribute(f, 4));
  }
  const gola = new THREE.Mesh(golaG, tecido(new THREE.MeshStandardMaterial({ color: '#efefec', roughness: .95, side: THREE.DoubleSide }))); gola.castShadow = gola.receiveShadow = true; gola.customDepthMaterial = fundo; corpo.add(gola); cena.add(corpo);

  /* ---------- poeira do tema que se junta e vira a camiseta ---------- */
  const po = (() => {
    const n = 1, A = new Float32Array(n * 3), K = new Float32Array(n * 3), S = new Float32Array(n * 4), cor = new THREE.Color(), pal = cores.map(c => cor.setStyle(c, THREE.LinearSRGBColorSpace).toArray());
    for (let i = 0; i < n; i++) { const g = (i % 2 ? F : C).g, v = Math.random() * g.attributes.position.count | 0, my = g.attributes.molde.getY(v); A.set([g.attributes.position.getX(v), g.attributes.position.getY(v), g.attributes.position.getZ(v)], i * 3); K.set(pal[Math.random() * pal.length | 0], i * 3); S.set([Math.random(), Math.random(), Math.random(), preso((my + .76) / 1.42, 0, 1)], i * 4); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(A, 3)); g.setAttribute('cor', new THREE.BufferAttribute(K, 3)); g.setAttribute('sorte', new THREE.BufferAttribute(S, 4));
    const o = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: { uJ: U.uJ, uT: U.uT, uL: { value: 1 } }, transparent: true,
      vertexShader: `uniform float uJ,uT,uL;attribute vec3 cor;attribute vec4 sorte;varying vec4 vC;void main(){
        float chega=.3+.5*sorte.w+.14*sorte.x;float a=clamp((chega-uJ)/(.24+.16*sorte.y),0.,1.);a=a*a*(3.-2.*a);
        vec3 p=position;p.y+=a*(.5+1.5*sorte.y);p.x=p.x*(1.+a*.9)+a*(sorte.z-.5)*1.3;p.z+=a*(sorte.x-.5)*1.4;
        float g=a*(1.-a)*2.2+a*.25;p.x+=sin(uT*1.1+sorte.x*30.)*.09*g;p.y+=cos(uT*.9+sorte.z*30.)*.09*g;p+=normalize(position+vec3(0.,.1,.0001))*.006;
        vec4 q=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*q;gl_PointSize=uL*(.0085+.008*sorte.z)/-q.z;
        vC=vec4(mix(vec3(.93,.93,.9),cor,smoothstep(0.,.35,a)),1.-smoothstep(.03,.16,uJ-chega));}`,
      fragmentShader: 'varying vec4 vC;void main(){if(vC.a<.02)discard;gl_FragColor=vC;}' }));
    o.frustumCulled = false; o.visible = false; corpo.add(o); return o;
  })(); let formando = false;

  /* ---------- ponto do tecido a partir da posição na estampa (v de cima para baixo) ---------- */
  function ponto(lado, u, v, raio = .02) {
    const g = panos[lado].g, uv = g.attributes.uv.array, P = g.attributes.position.array, N = g.attributes.normal.array, w = 1 - v, A = g.attributes, m = { x: panos[lado].sinal * (u - .5) * LADO, y: (w - .5) * LADO + CENTRO_Y }; let s = 0, mi = 0, md = 1e9; const p = new THREE.Vector3(), n = new THREE.Vector3();
    for (let i = 0, j = 0; i < uv.length; i += 2, j += 3) { const a = uv[i] - u, b = uv[i + 1] - w, d = a * a + b * b; if (d < md) { md = d; mi = j; } if (d > raio * raio) continue; const k = (1 - d / raio / raio) ** 2; s += k; p.x += P[j] * k; p.y += P[j + 1] * k; p.z += P[j + 2] * k; n.x += N[j] * k; n.y += N[j + 1] * k; n.z += N[j + 2] * k; }
    const l = A.lado.array[mi / 3], f = A.fio.array.subarray(mi / 3 * 4, mi / 3 * 4 + 4); if (s < .3 || md > 1e-4) return { p: new THREE.Vector3().fromArray(P, mi), n: new THREE.Vector3().fromArray(N, mi), m, l, f, fora: md > 4e-4 };
    return { p: p.divideScalar(s), n: n.normalize(), m, l, f };
  }
  const suave = THREE.MathUtils.smoothstep;
  const mexe = (q, saida) => vivo.em(q.m, q.l, saida).add(q.p); // o mesmo movimento do tecido, para os enfeites acompanharem

  /* ---------- enfeites ---------- */
  let itens = [], sel = null; const Z = new THREE.Vector3(0, 0, 1), Y = new THREE.Vector3(0, 1, 0), qa = new THREE.Quaternion(), qb = new THREE.Quaternion();
  const aro = new THREE.Mesh(new THREE.TorusGeometry(60, 1.6, 8, 48), new THREE.MeshBasicMaterial({ color: '#f2ec9b', depthTest: false, transparent: true })); aro.renderOrder = 9; aro.visible = false; corpo.add(aro);
  function assenta(it) {
    const a = it.a, q = ponto(a.lado, a.x, a.y); it.p = q.p; it.n = q.n; it.m = q.m; it.l = q.l; const base = new THREE.Vector3().crossVectors(Y, q.n).normalize(), cima = new THREE.Vector3().crossVectors(q.n, base); it.q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(base, cima, q.n)).multiply(qa.setFromAxisAngle(Z, -a.r));
    if (it.plano) { const g = it.o.geometry, P = g.attributes.position, N = g.attributes.normal, K = g.attributes, co = Math.cos(a.r), se = Math.sin(a.r), L = 118 * a.t / PX; for (let j = 0, i = 0; j <= 7; j++) for (let k = 0; k <= 7; k++, i++) { const x = (k / 7 - .5) * L, y = (j / 7 - .5) * L, w = ponto(a.lado, a.x + x * co - y * se, a.y + x * se + y * co, .014); P.setXYZ(i, w.p.x + w.n.x * .0025, w.p.y + w.n.y * .0025, w.p.z + w.n.z * .0025); N.setXYZ(i, w.n.x, w.n.y, w.n.z); K.molde.setXY(i, w.m.x, w.m.y); K.lado.setX(i, w.l); K.fio.array.set(w.f, i * 4); } for (const k of Object.values(K)) k.needsUpdate = true; }
  }
  function sincronizar(lista) {
    itens = lista.map(a => { const v = itens.find(i => i.a === a); if (v) return v; const plano = PLANOS.includes(a.tec); let o;
      if (plano) { const g = new THREE.PlaneGeometry(1, 1, 7, 7); g.setAttribute('molde', new THREE.BufferAttribute(new Float32Array(128), 2)); g.setAttribute('lado', new THREE.BufferAttribute(new Float32Array(64), 1)); g.setAttribute('fio', new THREE.BufferAttribute(new Float32Array(256), 4)); o = new THREE.Mesh(g, tecido(new THREE.MeshStandardMaterial({ map: texturaPlana(a.tec, a.k), transparent: true, roughness: a.tec === 'tinta' ? .35 : .9, polygonOffset: true, polygonOffsetFactor: -3, side: THREE.DoubleSide }))); o.frustumCulled = false; o.receiveShadow = true; } else o = enfeite(a.tec, a.k);
      corpo.add(o); const it = { a, o, plano, nasce: calmo ? 1 : 0 }; assenta(it); return it; });
    for (const o of [...corpo.children]) if (o.userData.enf && !itens.some(i => i.o === o)) corpo.remove(o); itens.forEach(i => { i.o.userData.enf = 1; }); if (sel && !itens.includes(sel)) escolher(null);
  }
  function escolher(it) { sel = it; aro.visible = !!it; aoSelecionar?.(it?.a || null); }

  /* ---------- ferramentas trabalhando ---------- */
  const F3 = ferramentas(); corpo.add(...Object.values(F3)); let obra = null;
  const chuva = new THREE.InstancedMesh(new THREE.CylinderGeometry(.007, .007, .0015, 8).rotateX(PI / 2), new THREE.MeshStandardMaterial({ metalness: .85, roughness: .22 }), 110); chuva.visible = false; chuva.frustumCulled = false; corpo.add(chuva);
  const FERR = { caneta: 'caneta', tinta: 'pincel', bordado: 'agulha', jeans: 'agulha', retalho: 'agulha', broche: 'agulha' };
  function trabalhar(tec, linha) {
    const cx = linha == null ? CAIXA : CAIXA_LINHA(linha); for (const f of Object.values(F3)) f.visible = false; chuva.visible = false;
    obra = { cx, t: 0, dur: linha == null ? 1.15 : 1.5, f: F3[FERR[tec]], gotas: null };
    if (!obra.f) { const cor = new THREE.Color(), pal = tec === 'pedra' ? ['#4d8dff', '#ffffff', '#ff5d8f'] : ['#ff3c46', '#f5b52e', '#ff7fa8', '#6b5cf0']; obra.gotas = Array.from({ length: 110 }, (_, i) => { const u = lerp(cx.u0, cx.u1, Math.random()), q = ponto('costas', u, lerp(cx.v0, cx.v1, Math.random())); chuva.setColorAt(i, cor.set(pal[i % pal.length])); return { u, p: q.p, n: q.n, g: Math.random() * 6 }; }); chuva.instanceColor.needsUpdate = true; chuva.visible = true; }
    rev.costas.uRev.value = cx.u0 - .01;
  }
  const O = new THREE.Object3D();
  function obraAnda(dt) {
    if (!obra) return; obra.t += dt / obra.dur; const { cx, f, gotas } = obra, k = Math.min(1, obra.t), e = k * k * (3 - 2 * k), u = lerp(cx.u0 - .01, cx.u1 + .01, e); rev.costas.uRev.value = u;
    if (f) { const v = lerp(cx.v0, cx.v1, .55 + .4 * Math.sin(obra.t * obra.dur * (f === F3.agulha ? 26 : 17))), q = ponto('costas', u, v), sai = Math.max(0, obra.t - 1) * 1.6 + (f === F3.agulha ? Math.abs(Math.sin(obra.t * obra.dur * 26)) * .03 : .004); f.visible = obra.t < 1.25; mexe(q, f.position); f.position.addScaledVector(q.n, sai); f.position.x -= Math.max(0, obra.t - 1) * 1.2; f.rotation.set(0, PI, 0); }
    if (gotas) { gotas.forEach((g, i) => { const chega = (g.u - cx.u0) / (cx.u1 - cx.u0) * .75 + .2, a = preso((chega - obra.t) / .28, 0, 1), fim = obra.t > chega + .05 ? 0 : 1; O.position.copy(g.p).addScaledVector(g.n, .006 + a * .16); O.position.y += a * a * .45; O.rotation.set(a * g.g, a * 5, 0); O.scale.setScalar((a >= 1 ? 0 : 1) * fim); O.updateMatrix(); chuva.setMatrixAt(i, O.matrix); }); chuva.instanceMatrix.needsUpdate = true; }
    if (obra.t > 1.25) { if (f) f.visible = false; chuva.visible = false; rev.costas.uRev.value = 2; obra = null; }
  }

  /* ---------- quadro a quadro ---------- */
  let rotAnt = 0, vGiro = 0, giro = -.5, alvo = 0, vel = 0, incl = 0, visivel = false, arr = null, ultimo = 0, livreAte = 0, dist = 5, foco = null, focoAte = 0; let pausado = false; const olho = { x: 0, y: 0, z: 5 }, tmp = new THREE.Vector3();
  function tamanho() { const b = canvas.getBoundingClientRect(); if (!b.width) return; r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.setSize(b.width, b.height, false); cam.aspect = b.width / b.height; dist = Math.max(innerWidth <= 820 ? 2.2 : 2.16, 1.8 / cam.aspect) / (2 * Math.tan(cam.fov * PI / 360)) + .15; cam.updateProjectionMatrix(); po.material.uniforms.uL.value = b.height * r.getPixelRatio() / (2 * Math.tan(cam.fov * PI / 360)); }
  new ResizeObserver(() => { tamanho(); if (corpo.children.length && visivel) r.render(cena, cam); }).observe(canvas); tamanho(); olho.z = dist;
  function quadro(t) {
    if (!visivel || pausado) return; requestAnimationFrame(quadro); const dt = Math.min(.04, (t - ultimo) / 1000 || .016); ultimo = t; const antes = giro;
    if (!arr) { vGiro += (14 * (alvo - giro) - 7.5 * vGiro) * dt; giro += vGiro * dt; } vel += ((giro - antes) / dt - vel) * Math.min(1, dt * 9); if (arr) vGiro = vel; // gira como alguém se virando: começa e termina suave
    if (po.visible) { // começa quando a tela da camiseta chega
      if (!formando) formando = canvas.getBoundingClientRect().top < innerHeight * .5; else { U.uJ.value += dt / 2.9; if (U.uJ.value >= 1.12) { po.visible = false; aoFormar?.(); } }
    }
    if (!calmo) { U.uT.value += dt; vivo.anda(dt, corpo.rotation.y, (corpo.rotation.y - rotAnt) / dt); rotAnt = corpo.rotation.y; }
    obraAnda(dt); if (foco && t > focoAte && !obra) foco = null; const ek = Math.min(1, dt * 3.4), fz = foco ? dist * .58 : dist; olho.x += ((foco ? foco.x : 0) - olho.x) * ek; olho.y += ((foco ? foco.y : 0) - olho.y) * ek; olho.z += (fz - olho.z) * ek;
    cam.position.set(olho.x, olho.y, olho.z); cam.lookAt(olho.x, olho.y, 0);
    corpo.rotation.set(incl + .03, giro + (calmo || arr || foco || t < livreAte ? 0 : Math.sin(t / 1900) * .3 + Math.sin(t / 830) * .035), 0); corpo.position.y = (innerWidth <= 820 ? .2 : .1);
    for (const it of itens) { it.nasce = Math.min(1, it.nasce + dt * 3.2); const b = it.nasce, pop = b < 1 ? 1 + 2.7 * (b - 1) ** 3 + 1.7 * (b - 1) ** 2 : 1; if (it.plano) { it.o.material.opacity = b; if (it !== sel) continue; }
      mexe(it, tmp); (it.plano ? O : it.o).position.copy(tmp); if (!it.plano) { it.o.position.addScaledVector(it.n, (1 - b) * .18); it.o.quaternion.copy(it.q); it.o.scale.setScalar(ESC * it.a.t * Math.max(.01, pop)); }
      if (it === sel) { aro.position.copy(tmp).addScaledVector(it.n, .012); aro.quaternion.copy(it.q); aro.scale.setScalar(ESC * it.a.t); } }
    r.render(cena, cam);
  }
  new IntersectionObserver(([e]) => { const v = e.isIntersecting; if (v && !visivel && !pausado) { ultimo = performance.now(); requestAnimationFrame(quadro); } visivel = v; }).observe(canvas);

  /* ---------- mão: arrastar gira, tocar cola, enfeite se arrasta ---------- */
  const raio = new THREE.Raycaster(), pm = new THREE.Vector2(), mira = (x, y) => { const b = canvas.getBoundingClientRect(); pm.set((x - b.left) / b.width * 2 - 1, 1 - (y - b.top) / b.height * 2); corpo.updateMatrixWorld(); raio.setFromCamera(pm, cam); };
  const pano = (x, y) => { mira(x, y); return raio.intersectObjects(alvos)[0]; };
  function pegaItem(x, y) { mira(x, y); let m = null, md = 1e9; const n = new THREE.Vector3(); for (const it of itens) { mexe(it, tmp); corpo.localToWorld(tmp); n.copy(it.n).transformDirection(corpo.matrixWorld); if (n.dot(raio.ray.direction) > -.1) continue; const d = raio.ray.distanceToPoint(tmp); if (d < Math.max(.045, 48 * ESC * it.a.t) && d < md) { md = d; m = it; } } return m; }
  canvas.addEventListener('touchstart', e => { const t = e.touches[0]; if (pegaItem(t.clientX, t.clientY)) e.preventDefault(); }, { passive: false });
  canvas.addEventListener('pointerdown', e => { const it = pegaItem(e.clientX, e.clientY); arr = { x: e.clientX, y: e.clientY, g: giro, m: 0, it }; if (it) escolher(it); canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => {
    if (!arr) { if (e.pointerType !== 'mouse') return; canvas.style.cursor = pegaItem(e.clientX, e.clientY) ? 'move' : ''; return; }
    const dx = e.clientX - arr.x; arr.m = Math.max(arr.m, Math.hypot(dx, e.clientY - arr.y)); if (arr.m < 7) return;
    if (arr.it) { const h = pano(e.clientX, e.clientY); if (h) { Object.assign(arr.it.a, { lado: h.object.name, x: +h.uv.x.toFixed(3), y: +(1 - h.uv.y).toFixed(3) }); assenta(arr.it); } return; }
    foco = null; giro = alvo = arr.g + dx * .009; if (e.pointerType === 'mouse') incl = preso((e.clientY - arr.y) * .002, -.3, .3);
  });
  const solta = e => {
    if (!arr) return; const { m, it } = arr; arr = null; livreAte = performance.now() + 2500; if (it) { if (m > 7) aoMover?.(it.a); return; } if (m > 7) { alvo = giro + vel * .14; incl *= .3; return; } if (e.type !== 'pointerup') return;
    if (sel) { escolher(null); return; } const h = pano(e.clientX, e.clientY); if (!h) return; const p = corpo.worldToLocal(h.point.clone()); if (!calmo) vivo.empurra(p, h.face.normal, 1.1); aoTocar(h.object.name, h.uv.x, 1 - h.uv.y);
  };
  canvas.addEventListener('pointerup', solta); canvas.addEventListener('pointercancel', solta);

  return {
    ponto, sincronizar, escolher: a => escolher(itens.find(i => i.a === a) || null), reassentar(a) { const it = itens.find(i => i.a === a); if (it) assenta(it); },
    async pintar(est, quais = ['costas', 'frente'], anima) { for (const l of quais) { if (anima && l === 'costas' && !calmo) { const a = tex.costas.ant; a.image.getContext('2d').drawImage(faces.costas.cor, 0, 0); a.needsUpdate = true; } await pintarFace(faces[l], l, est); for (const k of ['cor', 'relevo', 'brilho']) tex[l][k].needsUpdate = true; } if (anima && !calmo) trabalhar(anima.tec, anima.linha); },
    virar(lado, voltas = 0) { const base = lado === 'costas' ? PI : 0, n = Math.round((giro - base) / (PI * 2)); alvo = base + (n + voltas) * PI * 2; incl = 0; if (lado === 'frente') foco = null; },
    lado: () => Math.cos(giro) < 0 ? 'costas' : 'frente',
    focar(ms = 2600) { const q = ponto('costas', (CAIXA.u0 + CAIXA.u1) / 2 - .05, (CAIXA.v0 + CAIXA.v1) / 2 - .04).p; foco = { x: -q.x, y: q.y + .1 }; focoAte = performance.now() + ms; }, abrir() { foco = null; },
    pausa(v) { if (v === pausado) return; pausado = v; if (!v && visivel) { ultimo = performance.now(); requestAnimationFrame(quadro); } },
    foto() { const volta = vivo.guarda(); escolher(null); obra = null; rev.costas.uRev.value = 2; chuva.visible = po.visible = false; U.uJ.value = 2; for (const f of Object.values(F3)) f.visible = false; for (const it of itens) { it.nasce = 1; if (it.plano) { it.o.material.opacity = 1; continue; } mexe(it, it.o.position); it.o.quaternion.copy(it.q); it.o.scale.setScalar(ESC * it.a.t); } /* enfeite que ainda estava chegando já sai no lugar */ r.setPixelRatio(1); r.setSize(1000, 1000, false); cam.aspect = 1; cam.updateProjectionMatrix(); const y = corpo.position.y, dq = 1.85 / (2 * Math.tan(cam.fov * PI / 360)) + .15; corpo.rotation.set(.03, PI, 0); corpo.position.y = .1; cam.position.set(0, 0, dq); cam.lookAt(0, 0, 0); r.render(cena, cam); const d = canvas.toDataURL('image/png'); corpo.position.y = y; volta(); tamanho(); r.render(cena, cam); return d; },
  };
}
