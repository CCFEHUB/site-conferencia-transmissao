// O primeiro contato com a camiseta: a mesma pose, e a camiseta muda como quem troca de canal.
// Para trocar as fotos, basta substituir assets/capa/<id>-p.webp (em pé) e <id>-d.webp (deitada).
export const CAPAS = ['vazio', 'tinta', 'bordado', 'caneta', 'lantejoula', 'jeans', 'pedra'];
const PRIMEIRA = 1500, CADA = 1050, CHUVISCO = 110;
export function criarCapa(caixa, { calmo }) {
  const cv = caixa.querySelector('.chia'), c = cv.getContext('2d'), v = document.documentElement.dataset.v, fotos = []; let k = 0, tm, aberta = false, visivel = false, pediu = false;
  const im = c.createImageData(cv.width = 240, cv.height = 180), px = new Uint32Array(im.data.buffer);
  const chia = () => { for (let i = 0; i < px.length; i++) { const r = Math.random(), g = 20 + r * r * 200 | 0; px[i] = 0xff000000 | g << 16 | g << 8 | g; } c.putImageData(im, 0, 0); };
  function carrega() { // só baixa quando a pessoa está chegando perto
    if (pediu) return; pediu = true;
    for (const id of calmo ? CAPAS.slice(0, 1) : CAPAS) {
      const p = document.createElement('picture'), s = document.createElement('source'), i = new Image(); s.media = '(min-aspect-ratio:1/1)'; s.srcset = `assets/capa/${id}-d.webp?v=${v}`; i.alt = ''; i.src = `assets/capa/${id}-p.webp?v=${v}`; p.append(s, i); caixa.querySelector('.fotos').append(p);
      if (!fotos.length) p.className = 'on'; const f = { p, ok: false }; fotos.push(f); i.decode().then(() => { f.ok = true; }).catch(() => {});
    }
  }
  function proxima() {
    let n = k; do { n = (n + 1) % fotos.length; } while (n !== k && !fotos[n].ok); // pula a que ainda não chegou
    if (n !== k) { chia(); cv.style.opacity = 1; fotos[k].p.className = ''; k = n; fotos[k].p.className = 'on'; setTimeout(chia, CHUVISCO / 2); setTimeout(() => { cv.style.opacity = 0; }, CHUVISCO); }
    tm = setTimeout(proxima, CADA);
  }
  const toca = () => { clearTimeout(tm); if (aberta && visivel && !calmo) tm = setTimeout(proxima, k ? CADA : PRIMEIRA); };
  new IntersectionObserver(([e]) => { visivel = e.isIntersecting; toca(); }).observe(caixa);
  return { carrega, abre() { carrega(); aberta = true; toca(); } };
}
