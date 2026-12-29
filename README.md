# Site da conferência: a transmissão que atravessa gerações

Feito a partir da Ideia 2 do documento "Conceitos para o site da conferência".

## Caminho da página
TV de tubo com o tema > 2012 > 2015 > 2019 > 2026 > mensagem dentro da última TV > chuvisco > raspar a tela > personalizar a camiseta 3D > modelos > frase > Salmo 78:3-4 > inscrição > código e imagem para postar.

## Onde mudar
- **Fotos das TVs:** `assets/tv/2012.jpg`, `2015.jpg`, `2019.jpg` e `2026.jpg`. Troque o arquivo e mantenha o nome. Use sempre fotos horizontais. Se um rosto ficar cortado, ajuste `foco` em `EPOCAS`, no `site.js`.
- **Textos:** `index.html`. O tema dentro da primeira TV fica em `letreiro()`, no `tvs.js`.
- **Ritmo da rolagem:** primeira linha de constantes do `tvs.js`.
- **Movimento do tecido:** simulação em `tecido.js` (peso `G`, freio, ar), ligada à camiseta por `pano.js`, onde fica a brisa. Depois de mexer no molde ou no `tecido.js`, rode `node ferramentas/vestir.mjs`. Para conferir se o pano volta ao lugar: `node ferramentas/medir.mjs`.
- **Foto de 2026:** Discipulado na Laje, DSC07348.
- **Modelos do carrossel:** `ideias.js`, com uma imagem para cada em `assets/ideias/`.
- **Inscrição em dois passos:** quem é e camiseta. Por enquanto só existe a inscrição com camiseta (R$ 90; o valor vem de `CONF`, no `site.js`, ou da planilha). Todos recebem a camiseta branca e personalizam no dia; o que montam no site é só uma ideia.
- **Inscrição na planilha:** link do Apps Script em `API`, no `site.js`. Vazio = modo teste. A planilha está em `apps-script/Code.gs`.

## Abrir no computador
`python3 -m http.server 8794` dentro desta pasta e depois http://localhost:8794
- **Antes de publicar:** rode `node ferramentas/versao.mjs`, para ninguém ver uma cópia antiga guardada no navegador.

## Primeira imagem da camiseta
`capa.js` mostra as fotos de `assets/capa/` antes do 3D: a branca pisca uma vez pelas personalizações, volta e fica. Cada modelo tem uma foto em pé (`-p.webp`) e uma deitada (`-d.webp`).
