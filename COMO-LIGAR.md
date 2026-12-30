# Como ligar o site à planilha

Use a conta Google que vai ficar com os dados. Só ela, e quem ela convidar, vê os inscritos.

## 1. Criar a planilha
1. Abra https://sheets.new e dê o nome **Conferência de Jovens 05 02 27**.
2. Vá em **Extensões > Apps Script**.
3. Apague o que estiver lá, cole todo o conteúdo de `apps-script/Code.gs` e salve.
4. No topo, escolha **setup** e clique em **Executar**. Autorize quando o Google pedir.
   Se aparecer "O Google não verificou este app": Avançado > Acessar. O app é o seu próprio código.
5. Volte à planilha: as oito abas estarão prontas.

## 2. Preencher a aba Config
- **Família: 2, 3 e 4 ou mais**: valor por pessoa. Em 0, o site diz que a equipe confirma o valor.
- **Chave Pix, Nome e Cidade**: sem a chave, o site não mostra Pix. Faça um Pix de teste antes de divulgar.
- **WhatsApp da equipe**: recebe os comprovantes. Vazio, o botão não aparece.

## 3. Publicar a ligação
1. No Apps Script: **Implantar > Nova implantação > App da Web**.
2. Executar como: **Eu**. Quem pode acessar: **Qualquer pessoa**.
3. Copie o link que termina em `/exec`. Ele vai em `API`, no `site.js`.
   Esse link só recebe inscrições; ele não mostra os dados de ninguém.

Mudou o `Code.gs` depois? **Implantar > Gerenciar implantações > Editar > Nova versão**. O link continua o mesmo.

## No dia a dia
- **Pedidos:** marque **Pago** e a **Forma**. As pessoas daquele pedido ficam pagas sozinhas. "Chamar" abre o WhatsApp com a mensagem pronta.
- **Pessoas:** quem vem, idade, responsável e camiseta. No dia, marque **Chegou** e **Pegou a camiseta**.
- **Produção:** quantas camisetas comprar de cada tamanho.
- **Painel:** dinheiro, pessoas e o que precisa de atenção. Atualiza sozinho.
- **Menu Conferência > Refazer o visual:** remonta Painel e Produção se algo sair do lugar. Não apaga inscrições. Não escreva nada nessas duas abas, porque elas são refeitas.
- **Alguém da família desistiu:** escreva **Cancelado** no pagamento da pessoa e corrija o **Total** em Pedidos.
- **Inscrição feita pessoalmente:** faça pelo próprio site, para entrar tudo certo.
