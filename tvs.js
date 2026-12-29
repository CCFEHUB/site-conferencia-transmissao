// Quatro televisões, quatro épocas. A rolagem leva a câmera de uma para a outra e entra na última tela.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';

const preso = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), sm = (a, b, v) => { v = preso((v - a) / (b - a)); return v * v * (3 - 2 * v); };
/** O roteiro, em alturas de tela roladas. PARADAS: quando a câmera para em cada TV. */
export const PASSOS = 5.4, FOTO1 = .45, PARADAS = [[0, 1.05], [1.55, 1.95], [2.45, 2.85], [3.35, 3.65]], ENTRA = [3.65, 4.1], FALA = [4.02, 4.85], CHUVISCO = [4.82, 5.06], APAGA = 5.1;

function madeira() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#5a3218'; x.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 260; i++) { const y = Math.random() * 256; x.strokeStyle = Math.random() < .5 ? `rgba(28,12,4,${Math.random() * .35})` : `rgba(160,98,52,${Math.random() * .2})`; x.lineWidth = .5 + Math.random() * 2; x.beginPath(); x.moveTo(0, y); const a = Math.random() * 9; x.bezierCurveTo(160, y + a, 340, y - a, 512, y + a * .4); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1.1, 1.6); return t;
}
function letreiro() { // o tema, como se fosse a vinheta do canal
  const c = document.createElement('canvas'); c.width = 1024; c.height = 800; const x = c.getContext('2d'); x.fillStyle = '#0c0d0d'; x.fillRect(0, 0, 1024, 800); x.fillStyle = '#f2f2ee'; x.font = '232px VT323'; x.textAlign = 'center'; ['O QUE', 'OUVIMOS,', 'CONTAREMOS'].forEach((l, i) => x.fillText(l, 512, 268 + i * 186));
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t;
}
const ret = (s, x, y, w, h, r) => { const a = x - w / 2, b = y - h / 2; s.moveTo(a + r, b); s.lineTo(a + w - r, b); s.quadraticCurveTo(a + w, b, a + w, b + r); s.lineTo(a + w, b + h - r); s.quadraticCurveTo(a + w, b + h, a + w - r, b + h); s.lineTo(a + r, b + h); s.quadraticCurveTo(a, b + h, a, b + h - r); s.lineTo(a, b + r); s.quadraticCurveTo(a, b, a + r, b); return s; };
function moldura(w, h, r, furo, prof, chanfro) { const s = ret(new THREE.Shape(), 0, 0, w - chanfro * 2, h - chanfro * 2, r); s.holes.push(ret(new THREE.Path(), furo.x, furo.y, furo.w + chanfro * 2, furo.h + chanfro * 2, furo.r)); return new THREE.ExtrudeGeometry(s, { depth: prof, bevelSize: chanfro, bevelThickness: chanfro, bevelSegments: 5, curveSegments: 14 }); }

export async function criarTvs(sec, canvas, { fotos, calmo, aoAndar }) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); r.toneMapping = THREE.ACESFilmicToneMapping; r.setClearColor('#070707'); RectAreaLightUniformsLib.init();
  const cena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, .02, 40); cena.fog = new THREE.Fog('#070707', 4, 12); const pm = new THREE.PMREMGenerator(r); cena.environment = pm.fromScene(new RoomEnvironment(), .04).texture; cena.environmentIntensity = .32;
  await document.fonts.load('100px VT323', 'OQ'); const carrega = new THREE.TextureLoader(), vinheta = letreiro(), uT = { value: 0 };
  const tx = await Promise.all(fotos.map(f => carrega.loadAsync(f.src))); tx.forEach(t => { t.anisotropy = 8; });
  const mat = (cor, rough, metal = 0, mais = {}) => new THREE.MeshStandardMaterial({ color: cor, roughness: rough, metalness: metal, ...mais });
  const cromo = mat('#cfcfca', .22, 1), preto = mat('#0d0d0e', .32), fosco = mat('#1b1b1c', .72), wood = mat('#ffffff', .46, 0, { map: madeira() });

  function tela(i, w, h, bojo, crt) {
    const g = new THREE.PlaneGeometry(w, h, 28, 20), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const x = p.getX(k) / w * 2, y = p.getY(k) / h * 2; p.setZ(k, bojo * (1 - .5 * x * x - .5 * y * y)); } g.computeVertexNormals();
    const im = tx[i].image, u = { uT, uFoto: { value: tx[i] }, uTexto: { value: vinheta }, uMix: { value: i ? 1 : 0 }, uL: { value: 0 }, uN: { value: 0 }, uEsc: { value: 0 }, uCrt: { value: crt }, uAsp: { value: w / h }, uFa: { value: im.width / im.height }, uFoco: { value: new THREE.Vector2(...fotos[i].foco) }, uTom: { value: i } };
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, fog: false, vertexShader: 'varying vec2 vU;varying vec3 vN,vV;void main(){vU=uv;vec4 q=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=-q.xyz;gl_Position=projectionMatrix*q;}',
      fragmentShader: `uniform sampler2D uFoto,uTexto;uniform float uT,uMix,uL,uN,uEsc,uCrt,uAsp,uFa,uTom;uniform vec2 uFoco;varying vec2 vU;varying vec3 vN,vV;
      float H(vec2 p){vec3 a=fract(p.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
      vec3 pega(vec2 u){vec2 e=uFa>uAsp?vec2(uAsp/uFa,1.):vec2(1.,uFa/uAsp);vec2 f=(1.-e)*uFoco+u*e;return mix(texture2D(uTexto,u).rgb,texture2D(uFoto,f).rgb,uMix);}
      void main(){
        float q=floor(uT*24.);vec2 u=vU;
        float abre=smoothstep(.0,.75,uL);float faixa=abs(u.y-.5)*2.;float dentro=step(faixa,max(.012,abre));u.y=(u.y-.5)/max(.03,abre)+.5;
        float rasga=(H(vec2(floor(u.y*46.),q))-.5)*uN*.5+step(.985-uN*.25,H(vec2(floor(u.y*14.),q+7.)))*.05*(uN*3.+uCrt*.12);u.x+=rasga;
        float ca=.0016*uCrt+uN*.012;vec3 c=vec3(pega(u+vec2(ca,0.)).r,pega(u).g,pega(u-vec2(ca,0.)).b);
        float l=dot(c,vec3(.3,.59,.11));
        if(uTom<.5)c=mix(c,vec3(l),.38)*vec3(1.1,.99,.8)+.025;else if(uTom<1.5)c=mix(c,vec3(l),.16)*vec3(.94,1.03,1.05)+.015;else if(uTom>2.5)c=mix(vec3(l),c,1.1);
        vec2 g=floor(vU*vec2(uAsp,1.)*mix(300.,230.,uCrt));float n=H(g+mod(q,61.)*vec2(17.3,9.1));float barra=smoothstep(.0,.12,abs(fract(vU.y*.8+uT*.16)-.5)-.36);
        c=mix(c,vec3(n*n*.85+.04)*(1.-.35*barra),clamp(uN,0.,1.));c+=(n-.5)*.07*uCrt;
        c*=1.-uEsc;
        float ln=vU.y*250.;c*=1.-uCrt*.3*(.5+.5*sin(ln*6.2832))*(1.-smoothstep(.25,.8,fwidth(ln)));
        vec2 v=vU*2.-1.;c*=1.-uCrt*.34*pow(max(abs(v.x),abs(v.y)),4.);
        float liga=smoothstep(0.,.18,uL);c=mix(vec3(.95),c,smoothstep(.35,1.,uL))*dentro*liga;
        float br=pow(max(0.,dot(reflect(-normalize(vV),normalize(vN)),normalize(vec3(-.45,.62,.64)))),26.);
        gl_FragColor=vec4(c+vec3(.028,.03,.03)*(1.-liga*.6)+br*.075*(1.-uEsc),1.);}` })); m.userData.u = u; return m;
  }
  const tvs = [], sala = new THREE.Group();
  const junta = (pai, geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); pai.add(o); return o; };
  const cil = (a, b, h, n = 24) => new THREE.CylinderGeometry(a, b, h, n);
  function pronta(g, x, dados) { g.position.x = x; sala.add(g); const luz = new THREE.RectAreaLight(dados.cor, 0, dados.w, dados.h); luz.position.set(x + dados.sx, dados.sy, dados.sz + .03); luz.lookAt(x + dados.sx, dados.sy - .25, 4); cena.add(luz); tvs.push({ ...dados, x, g, luz, u: dados.tela.userData.u, l: 0 }); }

  { // 2012: tubo antigo, de madeira
    const g = new THREE.Group(), W = .98, H = .7, y = .62, creme = mat('#211c17', .5); junta(g, new RoundedBoxGeometry(W, H, .46, 5, .035), wood, 0, y, -.275); junta(g, moldura(W - .05, H - .05, .04, { x: -.12, y: 0, w: .59, h: .5, r: .07 }, .012, .012), creme, 0, y, -.012);
    const t = tela(0, .62, .525, .03, 1); t.position.set(-.12, y, -.02); g.add(t);
    const pn = .33; for (const [dy, a] of [[.2, .7], [.075, -.5]]) { const b = junta(g, cil(.043, .047, .035, 40), cromo, pn, y + dy, .03); b.rotation.x = Math.PI / 2; const d = junta(g, new THREE.BoxGeometry(.012, .078, .02), preto, pn, y + dy, .05); d.rotation.z = a; }
    for (let i = 0; i < 9; i++) junta(g, new RoundedBoxGeometry(.17, .008, .014, 2, .003), cromo, pn, y - .04 - i * .025, .016);
    junta(g, cil(.055, .07, .035, 32), preto, .05, y + H / 2 + .015, -.2); for (const s of [-1, 1]) { const h = .62, a = junta(g, cil(.0035, .005, h, 8), cromo, .05 + s * Math.sin(.55) * h / 2, y + H / 2 + .03 + Math.cos(.55) * h / 2, -.2); a.rotation.z = -s * .55; junta(g, new THREE.SphereGeometry(.009, 12, 8), cromo, .05 + s * Math.sin(.55) * h, y + H / 2 + .03 + Math.cos(.55) * h, -.2); }
    for (const sx of [-1, 1]) for (const z of [-.08, -.4]) { const p = junta(g, cil(.02, .011, .29, 14), wood, sx * .4, .137, z); p.rotation.z = sx * .13; }
    pronta(g, 0, { C: 1.0, W: 1.02, H: 1.05, meio: .67, sx: -.12, sy: y, sz: .01, w: .59, h: .5, tela: t, cor: '#ffd9a8' });
  }
  const rack = (g, w, h) => { junta(g, new RoundedBoxGeometry(w, .035, .5, 3, .008), wood, 0, h - .018, -.22); for (const s of [-1, 1]) junta(g, new RoundedBoxGeometry(.035, h - .03, .46, 3, .008), wood, s * (w / 2 - .05), (h - .03) / 2, -.22); junta(g, new RoundedBoxGeometry(w - .1, .025, .44, 2, .006), wood, 0, h * .4, -.23); junta(g, new RoundedBoxGeometry(.42, .06, .28, 3, .008), preto, 0, h * .4 + .045, -.16); junta(g, new THREE.BoxGeometry(.06, .012, .004), new THREE.MeshBasicMaterial({ color: '#7d1c20' }), .12, h * .4 + .045, -.018); };
  { // 2015: tubo prateado, de tela plana
    const g = new THREE.Group(), W = .96, H = .78, b = .34, y = b + H / 2 + .012, prata = mat('#9a9c9d', .38, .35), graf = mat('#3c3d3f', .5); rack(g, 1.2, b);
    junta(g, moldura(W, H, .03, { x: 0, y: .065, w: .8, h: .575, r: .022 }, .05, .016), prata, 0, y, -.05); junta(g, new RoundedBoxGeometry(W - .05, H - .06, .16, 4, .03), graf, 0, y, -.13); junta(g, new RoundedBoxGeometry(W - .26, H - .2, .3, 5, .07), graf, 0, y + .01, -.3);
    const t = tela(1, .81, .585, .008, .75); t.position.set(0, y + .065, -.008); g.add(t);
    const furos = new THREE.InstancedMesh(new THREE.CircleGeometry(.0032, 8), new THREE.MeshBasicMaterial({ color: '#141414' }), 2 * 26 * 5), M = new THREE.Matrix4(); let k = 0; for (const s of [-1, 1]) for (let i = 0; i < 26; i++) for (let j = 0; j < 5; j++) furos.setMatrixAt(k++, M.makeTranslation(s * .3 + (i - 12.5) * .0105, y - .3 + (j - 2) * .0125, .0175)); g.add(furos);
    for (let i = 0; i < 4; i++) { const q = junta(g, cil(.0095, .0095, .01, 20), cromo, -.055 + i * .036, y - .3, .02); q.rotation.x = Math.PI / 2; } junta(g, new THREE.CircleGeometry(.004, 12), new THREE.MeshBasicMaterial({ color: '#ff3c46' }), .1, y - .3, .0176);
    pronta(g, 2.35, { C: .98, W: 1.2, H: 1.15, meio: .62, sx: 0, sy: y + .065, sz: .01, w: .8, h: .575, tela: t, cor: '#cfe4ff' });
  }
  { // 2019: tela fina, com moldura brilhante e pé
    const g = new THREE.Group(), W = 1.3, H = .8, b = .34, y = b + .1 + H / 2, brilho = mat('#08080a', .12); rack(g, 1.5, b);
    junta(g, moldura(W, H, .018, { x: 0, y: .012, w: 1.216, h: .684, r: .003 }, .02, .006), brilho, 0, y, -.02); junta(g, new RoundedBoxGeometry(W - .02, H - .02, .04, 3, .012), fosco, 0, y, -.045); junta(g, new RoundedBoxGeometry(W - .06, .008, .01, 2, .003), cromo, 0, y - H / 2 + .012, .008);
    const t = tela(2, 1.22, .688, 0, 0); t.position.set(0, y + .012, -.012); g.add(t); junta(g, new RoundedBoxGeometry(.16, .12, .03, 3, .01), brilho, 0, b + .06, -.05); const p = junta(g, cil(.3, .31, .016, 64), brilho, 0, b + .01, -.06); p.scale.z = .5;
    pronta(g, 5, { C: 1.31, W: 1.5, H: 1.24, meio: .62, sx: 0, sy: y + .012, sz: 0, w: 1.216, h: .684, tela: t, cor: '#fff1dd' });
  }
  { // 2026: quase só tela
    const g = new THREE.Group(), w = 2.1, h = w * 9 / 16, y = .1 + h / 2; junta(g, new RoundedBoxGeometry(w + .014, h + .014, .022, 2, .006), mat('#151516', .3, .8), 0, y, -.0125); const t = tela(3, w, h, 0, 0); t.position.set(0, y, .0006); g.add(t);
    for (const s of [-1, 1]) for (const z of [-1, 1]) { const p = junta(g, new RoundedBoxGeometry(.016, .2, .012, 2, .004), fosco, s * .72, .05, z * .07 - .01); p.rotation.x = -z * .95; }
    pronta(g, 8.2, { C: 2.11, W: 2.15, H: 1.36, meio: .64, sx: 0, sy: y, sz: .001, w, h, tela: t, cor: '#dfe6ff' });
  }
  cena.add(sala); const espelho = sala.clone(); espelho.scale.y = -1; cena.add(espelho);
  const chao = new THREE.Mesh(new THREE.PlaneGeometry(40, 16), mat('#0b0b0b', .5, 0, { transparent: true, opacity: .86, envMapIntensity: .45 })); chao.rotation.x = -Math.PI / 2; chao.position.set(4, 0, 2); cena.add(chao);
  const foco = new THREE.SpotLight('#ffe9cf', 9, 9, .62, .9, 1.4); foco.position.set(-1, 3.2, 2.6); cena.add(foco, foco.target); const recorte = new THREE.DirectionalLight('#9fb4d8', .35); recorte.position.set(3, 2, -3); cena.add(recorte);

  let asp = 1, s = 0, alvoS = 0, mx = 0, my = 0, px = 0, py = 0, antes = 0, visivel = false, ch = 0, chN = 0; const tan = Math.tan(cam.fov * Math.PI / 360);
  const LARGO = tvs.map(q => q.x), JUNTO = [0, 1.2, 2.66, 4.56]; // no celular as TVs ficam lado a lado, sem vazio entre elas
  const arruma = () => tvs.forEach((q, i) => { q.x = (asp < .9 ? JUNTO : LARGO)[i]; q.g.position.x = espelho.children[i].position.x = q.x; q.luz.position.x = q.x + q.sx; });
  const mede = () => { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w) return; r.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 820 ? 1.8 : 2)); r.setSize(w, h, false); asp = w / h; arruma(); cam.aspect = asp; cam.updateProjectionMatrix(); desenha(); };
  // no celular em pé a TV ocupa a largura toda; chegando perto, quem enche a largura é a própria tela
  const alto = () => asp < .9, cabe = (w, h, fw, fh) => Math.max(h / (fh * 2 * tan), w / (fw * 2 * tan * asp));
  const longe = (t, i) => cabe(alto() ? t.C : t.W, t.H, alto() ? .99 : .8, i ? .8 : .7), pertinho = (t, i) => Math.min(longe(t, i), alto() ? cabe(t.w, t.h, .9, .8) : cabe(t.w, t.h, .86, i === 3 ? .82 : .66));
  const chega = i => i ? sm(PARADAS[i][0] - .12, PARADAS[i][1] - .05, s) : sm(FOTO1 - .1, PARADAS[0][1] - .1, s);
  const rola = () => { const b = sec.getBoundingClientRect(); alvoS = preso(-b.top / (b.height - canvas.clientHeight)) * PASSOS; };
  function camera() {
    let k = 0, f = 0; for (let i = 0; i < 3; i++) if (s > PARADAS[i][1]) { k = i; f = sm(PARADAS[i][1], PARADAS[i + 1][0], s); if (f >= 1) { k = i + 1; f = 0; } }
    const a = tvs[k], b = tvs[Math.min(3, k + 1)], L = (x, y) => x + (y - x) * f, zoom = (q, i) => { const e = chega(i); return { d: longe(q, i) + (pertinho(q, i) - longe(q, i)) * e, x: q.x + q.sx * e, y: (q.meio - longe(q, i) * 2 * tan * (alto() ? .06 : i ? .02 : .05)) * (1 - e) + q.sy * e }; };
    // dentro de cada parada a câmera chega mais perto da tela
    const A = zoom(a, k), B = zoom(b, Math.min(3, k + 1)), d = L(A.d, B.d) + Math.sin(f * Math.PI) * (alto() ? 1.5 : .9), meio = L(A.y, B.y);
    const cx = L(A.x, B.x), e = sm(ENTRA[0], ENTRA[1], s), T = tvs[3], perto = Math.min(T.h / (2 * tan), T.w / (2 * tan * asp)) * .97;
    const giro = (1 - e) * ((f - Math.round(f)) * -1.1 + mx * .16), z = d + (perto - d) * e;
    cam.position.set(cx + giro + (T.x - cx) * e, meio + .16 * (1 - e) + my * .05 * (1 - e) + (T.sy - meio) * e, z); cam.lookAt(cx + (T.x - cx) * e, meio + (T.sy - meio) * e, 0);
    foco.position.x = cx - 1; foco.target.position.set(cx, .5, 0); return k + f;
  }
  function desenha(dt = 0) {
    const onde = camera(), n1 = sm(CHUVISCO[0], CHUVISCO[1], s), canal = s < FOTO1 ? 0 : Math.round(onde) + 1; if (canal !== ch) { ch = canal; chN = 1; } chN = Math.max(0, chN - dt * 2.6);
    tvs.forEach((t, i) => { const on = true; /* todas ligadas: nunca passa uma tela preta */ t.l = 1; t.u.uL.value = t.l; t.luz.intensity = t.l * (i === 0 ? 5 : 3.4) * (i === 3 ? 1 - sm(ENTRA[0], ENTRA[1], s) : 1);
      t.u.uN.value = Math.max(i === Math.round(onde) ? chN * .55 : 0, i === 3 ? n1 * .35 : 0, i === 0 && s < FOTO1 ? .025 : 0); });
    tvs[0].u.uMix.value = s < FOTO1 ? 0 : 1; tvs[3].u.uEsc.value = .9 * sm(FALA[0] - .12, FALA[0] + .12, s); r.render(cena, cam);
  }
  function anda(t) {
    if (!visivel) return; requestAnimationFrame(anda); const dt = Math.min(.05, (t - antes) / 1000 || 0); antes = t; uT.value = calmo ? 0 : t / 1000; rola(); s += (alvoS - s) * (calmo ? 1 : 1 - Math.exp(-dt * 7)); if (Math.abs(alvoS - s) < .0005) s = alvoS; mx += (px - mx) * dt * 3; my += (py - my) * dt * 3;
    desenha(dt); aoAndar(s, ch);
  }
  if (!calmo && matchMedia('(pointer:fine)').matches) addEventListener('pointermove', e => { px = e.clientX / innerWidth * 2 - 1; py = 1 - e.clientY / innerHeight * 2; }, { passive: true });
  new ResizeObserver(mede).observe(canvas); mede(); r.compile(cena, cam);
  new IntersectionObserver(([e]) => { const v = e.isIntersecting; if (v && !visivel) { visivel = true; requestAnimationFrame(t => { antes = t; anda(t); }); } visivel = v; }).observe(sec);
}
