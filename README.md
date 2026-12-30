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
- **Inscrição em três passos:** você, camiseta e família. O ingresso ao lado se preenche enquanto a pessoa escreve. Cada envio é um pedido com até 8 pessoas.
- **Valor e desconto da família:** na aba Config da planilha. Enquanto o desconto estiver em 0, o site mostra o valor cheio, avisa que a equipe confirma e não gera Pix para famílias. Sem planilha, vale `CONF`, no `site.js`.
- **Ligar a planilha:** siga `COMO-LIGAR.md`. O link do Apps Script vai em `API`, no `site.js`. Vazio = modo teste.

## Abrir no computador
`python3 -m http.server 8794` dentro desta pasta e depois http://localhost:8794
- **Antes de publicar:** rode `node ferramentas/versao.mjs`, para ninguém ver uma cópia antiga guardada no navegador.

## Primeira imagem da camiseta
`capa.js` mostra as fotos de `assets/capa/` antes do 3D: a branca pisca uma vez pelas personalizações, volta e fica. Cada modelo tem uma foto em pé (`-p.webp`) e uma deitada (`-d.webp`).
