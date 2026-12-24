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
Ao mudar arquivos, você pode trocar `academia-v9` em `service-worker.js` para `academia-v10`. Os dados não são apagados.

## Dados e backup
- Ficam somente no aparelho (IndexedDB). Excluir o app ou limpar os dados do Safari apaga tudo.
- Exporte o JSON com frequência em **Histórico → Backup**.
- Importar mescla o histórico; fichas, próximo treino e andamento passam a ser os do arquivo.

## Perfil, pacotes e temas
No primeiro acesso, informe seu nome. Ficam no `localStorage` deste navegador; os treinos ficam no IndexedDB do mesmo navegador. Nada vai para servidor nem para o GitHub.
Limpar os dados do navegador apaga o registro e os treinos (exporte backup em **Histórico**). Pacotes ficam em **Treinos → Pacotes**; perfil e tema em **Ajustes**.

## Limitações no iPhone
O cronômetro mantém o tempo correto em segundo plano, mas o aviso sonoro só toca com o app aberto. O modo silencioso pode impedir o som.

## Licença e avisos
Código sob licença MIT (arquivo `LICENSE`). **O nome GYM Tweaker e a logo J (arquivos em `assets/icons/`) não estão incluídos na licença** e não podem ser reutilizados sem autorização.

Calorias, 1RM e IMC são estimativas e não substituem um profissional. Os dados ficam no aparelho do usuário; o GitHub, como hospedagem, pode registrar dados de acesso, como o IP.
