// O primeiro contato com a camiseta: ela chega branca, pisca uma vez por várias personalizações e volta a ser branca, para ficar.
// Para trocar as fotos, basta substituir assets/capa/<id>-p.webp (em pé) e <id>-d.webp (deitada).
// intercala os níveis: só escreveu (fiel, pai), mexeu nas letras (letras, caneta), trabalhou a peça (jardim, tingida, mangas)
export const CAPAS = ['vazio', 'fiel', 'letras', 'jardim', 'pai', 'caneta', 'tingida', 'mangas'];
// CADA não deve baixar de 350: mais de três piscadas por segundo faz mal a quem tem epilepsia fotossensível.
const PRIMEIRA = 1800, CADA = 450, CHUVISCO = 110;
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
  let acabou = false;
  function mostra(n) { fotos[k].p.className = ''; k = n; fotos[k].p.className = 'on'; }
  function chuvisca() { chia(); cv.style.opacity = 1; setTimeout(chia, CHUVISCO / 2); setTimeout(() => { cv.style.opacity = 0; }, CHUVISCO); }
  function proxima() {
    let n = k + 1; while (n < fotos.length && !fotos[n].ok) n++; // pula a que ainda não chegou
    if (n < fotos.length) { if (!k) chuvisca(); mostra(n); tm = setTimeout(proxima, CADA); } else if (k) { chuvisca(); mostra(0); acabou = true; } else tm = setTimeout(proxima, CADA);
  }
  const toca = () => { clearTimeout(tm); if (calmo || acabou || !fotos.length) return; if (aberta && visivel) tm = setTimeout(proxima, PRIMEIRA); else if (k) mostra(0); }; // saiu no meio: volta para a branca
  new IntersectionObserver(([e]) => { visivel = e.isIntersecting; toca(); }).observe(caixa);
  return { carrega, abre() { carrega(); aberta = true; toca(); } };
}
