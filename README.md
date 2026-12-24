# GYM Tweaker

Diário de musculação com rotação automática A → B → C. HTML, CSS e JavaScript puros, sem build.

## Publicar no GitHub Pages
1. Crie um repositório (público, no plano gratuito).
2. **Add file → Upload files** e arraste o **conteúdo** da pasta `academia` (o `index.html` deve ficar na raiz). Faça o commit.
3. **Settings → Pages → Deploy from a branch**, branch `main`, pasta `/ (root)`, **Save**.
4. Aguarde alguns minutos e abra `https://SEU-USUARIO.github.io/NOME-DO-REPO/`.

## Instalar no iPhone
Abra o endereço no **Safari**, toque em **Compartilhar → Adicionar à Tela de Início**.
Instale **antes** de começar a registrar: o app instalado e o Safari podem guardar dados separados.

## Atualizar
Envie os arquivos alterados para o repositório, aguarde a publicação, feche o app e abra de novo (com internet).
Ao mudar arquivos, você pode trocar `academia-v7` em `service-worker.js` para `academia-v8`. Os dados não são apagados.

## Dados e backup
- Ficam somente no aparelho (IndexedDB). Excluir o app ou limpar os dados do Safari apaga tudo.
- Exporte o JSON com frequência em **Histórico → Backup**.
- Importar mescla o histórico; fichas, próximo treino e andamento passam a ser os do arquivo.

## Contas, pacotes e temas
No primeiro acesso, crie usuário e PIN. Cada conta tem seus treinos, mas tudo fica **neste aparelho** (não sincroniza e o PIN não criptografa os dados).
A primeira conta criada herda os treinos registrados antes do login. Pacotes ficam em **Treinos → Pacotes**.

## users.json
Lista as contas que podem entrar em qualquer aparelho (só o login; treinos não sincronizam).
A pessoa cria a conta, toca em **Ajustes → Gerar users.json** e te envia o arquivo; envie-o para o repositório. Faça uma pessoa por vez e espere publicar.
**Ao atualizar o app, não substitua o seu `users.json` pelo arquivo vazio.** O arquivo é público e PINs curtos são fáceis de descobrir.

## Limitações no iPhone
O cronômetro mantém o tempo correto em segundo plano, mas o aviso sonoro só toca com o app aberto. O modo silencioso pode impedir o som.
