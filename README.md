# Site da conferência: a transmissão que atravessa gerações

Feito a partir da Ideia 2 do documento "Conceitos para o site da conferência". Só publicar depois do vídeo 8, porque mostra o tema.

## Caminho da página
TV de tubo com o tema > 2012 > 2015 > 2019 > 2026 > mensagem dentro da última TV > chuvisco > raspar a tela > personalizar a camiseta 3D > modelos > frase > Salmo 78:3-4 > inscrição > código e imagem para postar.

## Onde mudar
- **Fotos das TVs:** `assets/tv/2012.jpg`, `2015.jpg`, `2019.jpg` e `2026.jpg`. Troque o arquivo e mantenha o nome. Se um rosto ficar cortado, ajuste `foco` em `EPOCAS`, no `site.js`.
- **Textos:** `index.html`. O tema dentro da primeira TV fica em `letreiro()`, no `tvs.js`.
- **Ritmo da rolagem:** primeira linha de constantes do `tvs.js`.
- **Modelos do carrossel:** `ideias.js`, com uma imagem para cada em `assets/ideias/`.
- **Inscrição:** link do Apps Script em `API`, no `site.js`. Vazio = modo teste. A planilha está em `apps-script/Code.gs`.

## Abrir no computador
`python3 -m http.server 8794` dentro desta pasta e depois http://localhost:8794
