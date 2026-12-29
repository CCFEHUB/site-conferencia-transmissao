// Os modelos do carrossel. As imagens ficam em assets/ideias/<id>.webp e mostram exatamente estas receitas.
const p = (lado, l) => l.map(([x, y, k, tec, t = 1.2, r = 0]) => ({ lado, x, y, k, tec, t, r }));
export const IDEIAS = [
  { id: 'caneta', nome: 'Só com caneta', tecnica: 'caneta', frase: 'ME CUROU', linhas: [null, null, null, null], apliques: p('costas', [[0.34, 0.60, 0, 'caneta', 1.9, -.2], [0.64, 0.60, 3, 'caneta', 1.6, .2]]) },
  { id: 'lantejoula', nome: 'Brilho', tecnica: 'lantejoula', frase: 'É FIEL', linhas: [null, null, null, 'lantejoula'], apliques: p('costas', [[0.34, 0.60, 0, 'lantejoula', 1.9, -.2], [0.66, 0.08, 1, 'lantejoula', 1.5, .2], [0.56, 0.62, 2, 'lantejoula', 1.5, .1]]) },
  { id: 'tinta', nome: 'Letras pintadas', tecnica: 'tinta', frase: 'ME OUVE', linhas: ['tinta', 'tinta', 'tinta', 'tinta'], apliques: p('costas', [[0.36, 0.62, 0, 'tinta', 2.0, .1], [0.62, 0.61, 1, 'tinta', 1.8, -.2]]) },
  { id: 'bordado', nome: 'Bordado', tecnica: 'bordado', frase: 'ME SALVOU', linhas: [null, 'bordado', null, null], apliques: p('costas', [[0.34, 0.58, 0, 'bordado', 1.8, 0], [0.43, 0.63, 1, 'bordado', 1.4, .3], [0.66, 0.58, 2, 'bordado', 1.6, -.2]]) },
  { id: 'jeans', nome: 'Jeans e retalhos', tecnica: 'jeans', frase: 'É PAI', linhas: ['jeans', null, null, 'retalho'], apliques: p('costas', [[0.34, 0.61, 0, 'jeans', 2.0, -.1], [0.64, 0.59, 1, 'retalho', 1.9, .2]]) },
  { id: 'pedra', nome: 'Pedraria', tecnica: 'pedra', frase: 'É VIDA', linhas: [null, null, 'pedra', null], apliques: p('costas', [[0.34, 0.59, 0, 'pedra', 1.8, 0], [0.66, 0.58, 1, 'pedra', 1.6, .2], [0.50, 0.65, 2, 'pedra', 1.4, 0]]) },
];
