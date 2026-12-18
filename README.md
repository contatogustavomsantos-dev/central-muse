# Central Muse

## Instale com a sua IA, sem programar

Você não precisa instalar nada na mão. Copie o prompt abaixo, troque
`[LINK DESTE REPOSITÓRIO]` pelo endereço desta página no GitHub e cole na sua
IA, por exemplo na sua conta Muse. Ela lê o repositório, faz as perguntas
necessárias e instala a central completa, funcionando.

```text
Instale para mim a Central Muse deste repositório: [LINK DESTE REPOSITÓRIO]

Leia primeiro o AGENTS.md e o INSTALACAO-PARA-IA.md do repositório e siga as
instruções deles. Antes de instalar, verifique se eu já tenho conta no
GitHub e conta na Vercel: o GitHub guarda o código e as atualizações da
central, e a Vercel hospeda o dashboard no ar, integrada ao GitHub para
publicar cada atualização. Se eu não tiver alguma das duas, me oriente a
criar gratuitamente, sem nunca me pedir a senha dessas contas em chat, e só
siga depois que as contas estiverem prontas ou de eu escolher outro caminho
de hospedagem. Pergunte somente o necessário: nome da central ou marca,
paleta de cores, logo ou ícone se eu tiver e quais empresas ou contas quero
ligar primeiro. Quando eu não souber responder, proponha um
padrão sensato e siga. Publique sem custo novo sem minha aprovação, me
oriente a criar a senha no primeiro acesso e a ativar o código de
verificação no celular, adicione as empresas pelo desktop onde cada conta
minha já está logada e me entregue o prompt de instalação de cada uma para
colar na conta dela. Nunca me peça senha, chave ou código em chat e nunca
mostre segredo na conversa. Teste um comando de ponta a ponta com pelo menos
uma empresa antes de dizer que está pronto. No fim, me explique em linguagem
simples como usar no celular e no desktop.
```

A instrução completa para a IA instaladora está em
[INSTALACAO-PARA-IA.md](INSTALACAO-PARA-IA.md), com entrada rápida em
[AGENTS.md](AGENTS.md). O restante desta página explica a central para
humanos: como funciona, segurança, instalação manual, telas e limites.

Dashboard central para comandar várias contas de agente de IA, uma por empresa, a partir de um único lugar no celular ou no computador.

Cada empresa tem sua própria conta de agente isolada. A central não funde as contas e não automatiza login: ela guarda uma fila de comandos por empresa. Um vigia leve em cada conta consulta só um sinal de "tem comando ou não" e acorda o agente apenas quando existe comando. O agente busca o comando com a chave própria da empresa, executa no contexto dela e devolve a resposta para o dashboard.

Sem limite fixo de empresas: o botão **Adicionar conta/empresa** cria a mini tela, gera a chave própria e o endereço de sinal do vigia, e entrega o prompt de instalação pronto para colar naquela conta.

> **O que é o vigia:** o vigia é o script instalado dentro de cada conta Muse, criado quando você cola o prompt de instalação naquela conta. Ele não é um card separado no dashboard: cada mini tela mostra o estado do vigia daquela empresa, por exemplo **Vigia: ativo** com o horário do último contato do agente, ou **Vigia: sem contato ainda** quando o prompt ainda não foi instalado naquela conta. O vigia precisa ficar ativo na conta para a empresa receber comandos. Se você desativar a empresa, o vigia dela para de receber comandos até reativar. Se excluir a empresa, a chave e o sinal morrem e o vigia instalado naquela conta fica sem função, até cadastrar a empresa de novo e colar um novo prompt.

![Infográfico: como adicionar uma conta na Central Muse, do zero em 7 passos](docs/prints/infografico-adicionar-conta.webp)

O ícone da Central Muse fica na raiz do projeto em três tamanhos: `icone-central-muse.png` (original), `icone-central-muse-512.png` e `icone-central-muse-256.png` (usado no topo, nas telas de login e primeiro acesso e como favicon). Troque os arquivos mantendo os nomes para usar sua própria marca.

## Como funciona

1. No primeiro acesso, você cria a senha do dashboard na própria tela e já entra. Em seguida, o dashboard oferece ativar o código de verificação no celular.
2. Escreve um comando para uma empresa ou para várias selecionadas.
3. O comando entra na fila com ID único, empresa, texto, origem, horário e estado: `pendente`, `executando`, `respondido`, `erro` ou `aguardando aprovação`.
4. O vigia daquela conta percebe o sinal e acorda o agente.
5. O agente busca os comandos pendentes com a chave da empresa, marca `executando`, executa e responde com o mesmo ID.
6. Comando repetido não executa duas vezes: o ID é a trava de idempotência.
7. Todo dia, cada empresa pode enviar um resumo diário para a central.

Comando que altera loja, anúncio, preço, estoque, publicação ou pagamento não deve executar direto da fila: o agente devolve o plano com estado `aguardando aprovação`, você aprova ou recusa no dashboard, e só então o comando volta como pendente marcado como aprovado. Leitura, relatório, análise e rascunho executam direto.

## Segurança

- Uma chave por empresa. A chave de uma empresa nunca lê nem escreve na fila de outra.
- O vigia leve nunca recebe a chave nem o texto do comando. Ele só vê `{"tem_comando": true/false}` num endereço aleatório e revogável.
- Texto de comando e resposta só trafega com chave, por HTTPS.
- Dashboard com login. Sem login, nenhuma mini tela abre.
- A senha do dashboard é criada no primeiro acesso, na própria tela, e guardada só como hash forte (scrypt), criptografado no armazenamento. A criação funciona uma única vez: depois que a senha existe, esse caminho fecha. Crie a senha logo depois do deploy, antes de compartilhar o endereço.
- Os dados ficam criptografados (AES-256-GCM) no armazenamento, com chave vinda de variável de ambiente.
- Nenhum segredo no código. Chaves e tokens vivem só em variáveis de ambiente e no prompt de instalação que você guarda em lugar seguro. A senha do dashboard não vai em variável de ambiente: ela nasce na tela de primeiro acesso.
- Desativar uma empresa revoga o acesso dela na hora, sem afetar as outras, e dá para reativar depois com a mesma chave. Gerar chave nova invalida a antiga.
- **Excluir uma empresa** remove o card de vez: a chave para de funcionar, o sinal do vigia para de responder e comandos, respostas, resumos e histórico dela saem do dashboard. A exclusão pede confirmação digitando o nome exato da empresa, para não acontecer por clique acidental, e fica registrada no registro de acessos. A resposta é imediata: a empresa sai da lista e a chave e o sinal morrem na hora, o card some da tela com um aviso curto, e a limpeza de comandos, resumos e histórico termina em segundo plano, com retomada automática se algo interromper no meio. As outras empresas não são afetadas.
- **Código de verificação no celular (TOTP)**: na seção **Segurança**, você escaneia um QR code com um aplicativo autenticador (Google Authenticator, Microsoft Authenticator, 1Password e similares), confirma com o código de 6 dígitos e o login passa a pedir senha mais código. A ativação é guiada na tela e só acontece com a sua confirmação: ninguém ativa por você. Ao ativar, o sistema mostra 8 códigos de recuperação uma única vez e guarda só os hashes; cada um funciona uma vez, se você perder o celular. Se gerar o QR code e desistir, o botão **Cancelar** ao lado de **Confirmar e ativar** fecha o bloco e invalida aquele QR e aquela chave no servidor: eles não ativam mais nada, o cancelamento fica no registro de acessos e gerar de novo cria QR e chave novos. Desativar exige senha mais código válido.
- **Bloqueio progressivo de login**: depois de 5 tentativas erradas da mesma origem, o login bloqueia por 1 minuto, depois 5, 15 e até 60 minutos. O bloqueio é temporário e por origem: o dono não fica trancado para sempre.
- **Troca de senha**: logado, no menu lateral, seção **Conta**, informe a nova senha e a confirmação (mínimo 8 caracteres) e clique em **Trocar senha**. Se o código de verificação estiver ativo, o código válido do aplicativo também é pedido. Ao trocar, as sessões de outros navegadores são encerradas e este aparelho continua logado. A troca fica no registro de acessos, sem guardar a senha.
- **Sessão curta**: o login vale 12 horas, com teto de 24 horas desde a entrada. A renovação acontece só com uso ativo. O cookie é `HttpOnly`, `Secure` e `SameSite=Lax`.
- **Cabeçalhos de segurança**: CSP, proteção contra abrir o dashboard dentro de outro site (iframe), `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy` e HSTS.
- **Registro de acessos**: a seção **Segurança** mostra entradas, recusas, bloqueios e mudanças de segurança, com horário. Nenhuma senha, chave ou código fica guardado nesse registro.
- Mesmo com um comando indevido na fila, alteração em loja, anúncio, preço ou pagamento continua esperando a sua aprovação no dashboard.

## Antes de começar: contas no GitHub e na Vercel

Para hospedar a sua central gratuitamente, você precisa de duas contas, as
duas com plano gratuito:

- **Conta no GitHub**: guarda o código da central e cada atualização que
  você fizer no dashboard. É a sua cópia segura do projeto.
- **Conta na Vercel**: hospeda o dashboard no ar, no endereço que você abre
  no celular e no computador.

A Vercel se conecta ao GitHub: você importa o repositório uma vez e, a cada
atualização guardada no GitHub, a Vercel publica a versão nova do dashboard
sozinha. Se você ainda não tem alguma das duas contas, crie gratuitamente
nos sites oficiais antes de instalar. Nunca passe a senha dessas contas para
ninguém em chat: a conexão entre GitHub e Vercel é feita nas telas oficiais
dos dois serviços, com a sua confirmação.

## Instalação na Vercel

1. Com as contas do GitHub e da Vercel prontas, crie um projeto na Vercel importando este repositório do GitHub, sem framework. Assim a Vercel fica integrada ao GitHub e publica as atualizações do dashboard a cada mudança no repositório.
2. Conecte um **Vercel Blob** store ao projeto. Isso cria a variável `BLOB_READ_WRITE_TOKEN`.
3. Defina as variáveis de ambiente (veja `.env.example`):
   - `SESSION_SECRET`: texto aleatório longo.
   - `DATA_ENCRYPTION_KEY`: 32 bytes aleatórios em base64.
   - `INITIAL_STATE_JSON`: opcional. Sem ele, o dashboard começa vazio e você adiciona as empresas pela tela.
4. Faça o deploy de produção.
5. Abra o dashboard. No primeiro acesso, a tela **Criar senha** aparece: informe seu nome, que entra na apresentação do prompt de instalação de cada empresa, e defina a senha e a confirmação (mínimo 8 caracteres). O nome dá para trocar depois na seção **Configurações**; sem nome, o prompt usa a forma neutra "eu sou o dono desta central". Você já entra e o dashboard oferece ativar o **código de verificação no celular**: escaneie o QR code com o aplicativo autenticador, confirme com o código de 6 dígitos e guarde os códigos de recuperação. Faça isso logo depois do deploy, antes de compartilhar o endereço: quem abrir primeiro cria a senha, e a criação fecha depois disso.
6. Use **Adicionar conta/empresa** para cada empresa. A tela mostra o passo a passo, a **chave da empresa separada** num bloco próprio com botão **Copiar só a chave** e, abaixo, o prompt de instalação. Copie o prompt e cole na conta do agente daquela empresa. Quando o agente pedir a chave para guardar no cofre seguro, copie só a chave do bloco separado e cole somente na página segura que ele abrir, nunca no chat. O prompt já leva endereço da central, seção destacada com a chave, sinal do vigia, regras de execução e o resumo diário das 9h.

> **Dica de instalação:** cadastrar a empresa e colar o prompt é mais fácil pelo computador, onde cada conta Muse já está logada no navegador ou perfil daquela loja. No celular as outras contas não estão logadas, então essa parte trava. Recomendação: **instalação pelo desktop, uso diário de comandos e leitura pelo celular**.

Para gerar os valores:

```bash
# segredo de sessão
openssl rand -base64 48
# chave de criptografia
openssl rand -base64 32
```

## API

Dashboard (exige login por cookie):

- `GET /api/login` — diz se é primeiro acesso (`needsSetup`) e se o código do celular está ativado (`totpEnabled`).
- `POST /api/login` — entrar com senha e, se ativado, `code` do celular ou de recuperação. Com `{"action":"setup","password":"...","confirm":"..."}`, cria a senha no primeiro acesso, uma única vez, e já entra. Tentativas erradas repetidas retornam `429` com bloqueio temporário.
- `GET /api/security` — estado do código do celular e registro de acessos.
- `POST /api/security` — `totp-start` gera QR/chave uma vez, `totp-confirm` ativa com código válido e devolve os códigos de recuperação uma vez, `totp-cancel` invalida a configuração pendente daquele QR/chave e registra o cancelamento, `totp-disable` desativa exigindo senha mais código, `password-change` troca a senha do dono logado (mínimo 8 caracteres, confirmação e código válido se o TOTP estiver ativo), encerra as sessões de outros navegadores e mantém a sessão atual.
- `GET /api/state` — empresas, histórico e resumos.
- `POST /api/companies` — adicionar empresa; devolve chave, sinal e prompt uma única vez.
- `PATCH /api/companies` — renomear ou desativar/reativar.
- `DELETE /api/companies` — excluir a empresa de vez, com corpo `{"id":"ID","confirmName":"NOME EXATO DA EMPRESA"}`. Sem o nome exato, a exclusão é recusada. Remove a empresa da lista e invalida chave e sinal na hora; comandos e resumos dela são apagados em segundo plano por uma marca de limpeza pendente, processada pela ação autenticada `{"action":"process-cleanups"}` em `POST /api/companies`, que a interface dispara ao excluir e ao abrir o dashboard se houver pendência.
- `PUT /api/companies` — gerar chave e sinal novos, com prompt novo.
- `POST /api/commands` — criar comando para uma ou várias empresas. Envie `commandId` para idempotência.
- `PATCH /api/commands` — aprovar ou recusar comando aguardando aprovação.

Agente da empresa (exige header `x-company-key` com a chave daquela empresa):

- `GET /api/agent/commands?companyId=ID` — comandos pendentes.
- `POST /api/agent/status` — marcar `executando`.
- `POST /api/agent/respond` — responder com `respondido`, `erro` ou `aguardando_aprovacao`.
- `POST /api/agent/summary` — enviar o resumo diário.

Vigia (sem chave, só sim/não):

- `GET /api/signal?c=ID&t=TOKEN_DO_SINAL` — devolve apenas `{"tem_comando": true/false}`.

## Limites honestos

- Não é tempo real igual chat. O vigia consulta em intervalo adaptativo: a cada 15 segundos no horário comercial, das 7h às 21h no fuso da empresa (padrão America/Sao_Paulo), e a cada 2 minutos fora desse horário. A execução leva o tempo da tarefa.
- **Limite da Vercel gratuita**: são 1 milhão de execuções de função por mês, e cada consulta do vigia conta como uma execução. No desenho adaptativo, cada empresa faz cerca de 3.660 consultas por dia (3.360 no horário comercial e 300 fora dele), perto de 109.800 por mês. Dez empresas somam cerca de 1.098.000 consultas por mês, um pouco acima do limite gratuito, sem contar as outras chamadas do dashboard. Muitas empresas consultando a cada 15 segundos o dia todo estouram esse limite com folga: nesse ritmo, uma empresa sozinha faz 172.800 consultas por mês. Com muitas empresas, alongue o intervalo fora do horário comercial, reduza as horas de 15 segundos ou use um plano pago.
- O armazenamento é um arquivo criptografado por entidade no Vercel Blob (empresas, cada comando, cada resumo), com escrita verificada por leitura. Escritas em entidades diferentes nunca se sobrescrevem. Serve bem para dezenas de empresas e volume baixo de comandos. Para volume alto, troque por um banco de verdade mantendo a mesma API.
- **Comando por voz depende do navegador**: o botão de microfone usa o reconhecimento de voz do próprio navegador, sem custo novo e sem chave de API. No iPhone, cada toque ouve uma frase e entrega o texto ao fim da fala; toque de novo para acrescentar outra frase. No Safari do iPhone o microfone funciona; se o microfone ou o ditado estiver desligado, a central mostra o ajuste do iPhone na tela. No Chrome do iPhone, o ditado pode continuar indisponível mesmo com **Ativar Ditado** ligado, porque o serviço de reconhecimento da Apple não libera para esse navegador: nesse caso, a central orienta abrir no Safari ou adicionar à tela de início pelo Safari, e no Chrome usar o microfone do teclado do celular no campo de comando. A mesma orientação vale para outros navegadores de terceiros no iOS quando o ditado não é liberado.
- Se uma conta estiver sem sessão ou com login vencido no sistema dela, a resposta volta como erro claro, não como número inventado.

## Licença

Uso livre. Adapte para a sua operação.

## Telas, com dados de demonstração fictícios

Todos os prints abaixo usam empresas e números inventados para demonstração. Nenhuma chave, senha ou dado real aparece nas imagens.

### 1. Primeiro acesso e login

Na primeira abertura depois do deploy, aparece a tela **Criar senha**: defina a senha, confirme e clique em **Criar senha**. Isso acontece uma única vez. Nas aberturas seguintes, abra o endereço do dashboard, digite sua senha e clique em **Entrar**. Sem login, nenhuma empresa aparece.

![Tela de primeiro acesso, criar senha](docs/prints/00-primeiro-acesso.png)

![Tela de login](docs/prints/01-login.png)

### 2. Dashboard no celular

No topo, o botão **+ Adicionar conta/empresa** e, logo depois dele, no canto superior direito, o **ícone de menu**: toque para abrir o menu lateral, onde fica a cor de destaque da interface. Logo abaixo fica o card **Configurações**, com o **nome do dono**: preencha antes de adicionar uma empresa, porque esse nome entra no prompt de instalação gerado para cada empresa. Depois vem a caixa **Comando para várias empresas**: escreva o comando ou toque no **microfone** dentro do campo para ditar em português, marque as empresas e clique em **Enviar para as selecionadas**. A fala é transcrita para o campo, sem enviar sozinha: revise, edite se precisar e só então envie. No iPhone, fale uma frase por toque; ao terminar, o texto entra no campo e tocar de novo acrescenta outra frase. Nos demais navegadores, tocar no microfone de novo para de ouvir. Texto já digitado é preservado, com a transcrição entrando em seguida. No Safari do iPhone, se aparecer microfone negado, permita em **Ajustes > Safari > Microfone**; se aparecer ditado indisponível, ative em **Ajustes > Geral > Teclado > Ativar Ditado**. No Chrome do iPhone, o microfone pode seguir indisponível mesmo com o ditado ativo: abra a Central no Safari ou adicione à tela de início pelo Safari para ditar, e no Chrome use o microfone do teclado. Cada empresa tem sua mini tela com o estado do vigia daquela empresa (**Vigia: ativo** com o horário do último contato do agente, ou **Vigia: sem contato ainda**), último resumo, último comando com selo **Buscando**, **Executando** ou **Recebido**, a resposta recebida logo abaixo dele, num campo com rolagem própria dentro do card e botão **Ampliar** para leitura em tela maior, e caixa de comando própria com **microfone** para ditar e botão **Enviar**. O vigia é o script dentro da conta Muse da empresa, não um card separado.

![Dashboard no celular](docs/prints/02-dashboard-celular.png)

### 3. Adicionar conta/empresa e gerar o prompt

Faça esta parte pelo computador, onde cada conta Muse já está logada no navegador ou perfil daquela loja; no celular as outras contas não estão logadas. O celular fica para o uso diário: comandar e ler respostas. Clique em **+ Adicionar conta/empresa**, digite o nome da empresa e clique em **Criar**. O sistema cria a mini tela, gera a chave própria e o sinal do vigia, e mostra o passo a passo na tela: a **chave da empresa separada**, num bloco laranja rotulado **Chave desta empresa** com botão **Copiar só a chave**, e abaixo o **prompt de instalação** pronto. Clique em **Copiar prompt de instalação** e cole na conta Muse daquela empresa. Quando o agente pedir a chave para guardar no cofre seguro, volte ao bloco laranja, clique em **Copiar só a chave** e cole somente na página segura que ele abrir, nunca no chat. Depois aguarde a confirmação de instalação. A chave e o prompt aparecem só nessa hora. Sem limite de empresas: repita para cada conta.

![Adicionar empresa e prompt de instalação](docs/prints/03-adicionar-empresa-prompt.png)

### 4. Histórico e aprovação

O histórico fica abaixo da segurança, na coluna da esquerda no computador, ao lado do card **Resumos do dia e estado**, e depois da segurança no celular, em linhas recolhidas: cada linha mostra só o nome da loja, o horário da solicitação e o selo do estado (**Buscando**, **Executando**, **Recebido**, **Erro** ou **Aguardando aprovação**). Toque na setinha para abrir a pergunta e a resposta completas, com fonte e horários. Acima do histórico há um seletor de loja: **Todas as lojas** ou uma empresa específica, filtrando as linhas na hora, sem recarregar a página. O histórico guarda os **últimos 10 comandos de cada loja**: ao entrar um comando novo acima de 10 naquela loja, o encerrado mais antigo dela sai do armazenamento. Comando em andamento nunca é apagado por essa limpeza, e o resumo diário fica fora dessa conta. Para ler sem sair do card, use a rolagem do campo **Resposta recebida** ou toque em **Ampliar**: abre uma janela grande, quase a tela toda no celular, com rolagem própria e botão **Fechar**. O mesmo vale para plano aguardando aprovação e erro retornado. Quando um comando de alteração volta como **aguardando aprovação**, a linha já abre mostrando o plano e você clica em **Aprovar e executar** ou **Recusar**. Nada de alteração executa sem esse clique.

![Histórico e aprovação](docs/prints/04-historico-aprovacao.png)

### 5. No computador

No computador, o layout preenche a largura em duas colunas, sem espaço vazio sobrando: na primeira linha, **Configurações** com o nome do dono à esquerda e **Comando para várias empresas** à direita, com os campos internos em tamanho confortável. As mini telas abrem lado a lado em grade abaixo: duas colunas em telas médias, três ou quatro em telas largas. Abaixo das mini telas, **Segurança** tem uma linha própria em duas colunas: **Código de verificação** à esquerda e **Registro de acessos** à direita. Na linha seguinte, **Histórico** recolhido com filtro por loja ocupa uma coluna e **Resumos do dia e estado** ocupa a outra, os dois cards com a mesma altura e topos e bases alinhados, como nos outros pares da tela: **Configurações** com **Comando para várias empresas** e **Código de verificação** com **Registro de acessos**. Conteúdo que passa da altura rola por dentro do próprio card, lista do histórico, resumos e registro de acessos, sem esticar a linha nem desalinhar o par. A rolagem interna só captura a roda do mouse quando há conteúdo excedente e a lista ainda não chegou ao limite naquela direção: sem excedente ou já no limite, a roda rola a página normalmente, também na resposta dentro da mini tela. As mini telas da grade também ficam com altura uniforme por linha, com resposta e resumo longos rolando dentro do card. com o resumo diário mais recente de cada empresa ativa, o estado do vigia com o último contato e destaque para comandos aguardando aprovação; sem resumo ainda, o card avisa que o resumo chega no horário combinado, às 9h. No celular, tudo em uma coluna, na ordem configurações, comando em massa, empresas, código de verificação, registro de acessos, histórico e resumos e estado, sem rolagem horizontal.

![Dashboard no computador](docs/prints/05-dashboard-computador.png)

### 6. Segurança: código no celular e registro de acessos

Na seção **Segurança**, clique em **Ativar código no celular**, escaneie o QR code com o aplicativo autenticador, digite o código de 6 dígitos e confirme. Se não quiser conectar agora, toque em **Cancelar**: o bloco do QR code fecha, aquele QR e aquela chave deixam de valer e o card volta ao estado desativado. Guarde os códigos de recuperação que aparecem uma única vez. Ao lado, o **registro de acessos** mostra entradas, recusas e bloqueios com horário, sem guardar senha, chave ou código. No computador, o card do registro fica na mesma altura do card do código de verificação, com rolagem interna da lista dentro dessa altura, sem esticar a linha. No celular, cada card tem a altura natural do conteúdo.

![Segurança: código no celular e registro de acessos](docs/prints/06-seguranca.png)

### 7. Menu lateral

No canto superior direito, depois do botão **+ Adicionar conta/empresa**, fica o **ícone de menu**, no computador e no celular. Ao tocar, um menu desliza da direita com a seção **Aparência**: os pontos de **cor de destaque** (laranja, verde-lima, ciano, roxo e rosa) trocam botões, destaques e halos da interface inteira na hora. O laranja é o padrão e a escolha fica guardada no navegador de cada pessoa, sem afetar os dados das empresas. Abaixo, a seção **Conta** tem a **troca de senha**: nova senha e confirmação (mínimo 8 caracteres), código do celular se o código de verificação estiver ativo, e o botão **Trocar senha**. Ao trocar, outros navegadores são desconectados e este aparelho continua logado. Fecha tocando fora do menu, no **X** ou com a tecla **Esc**. Abaixo, a seção **Aplicativo** orienta instalar a Central na tela inicial do celular: no **iPhone**, abrir no **Safari**, tocar em **Compartilhar** e depois em **Adicionar à Tela de Início**; no **Android**, usar **Instalar aplicativo** no menu do navegador, quando aparecer, ou o botão **Instalar aplicativo** que surge nessa seção. Instalada, a Central abre como aplicativo, em tela cheia, com o ícone dela na tela inicial. Comando por voz no iPhone funciona no Safari: teste o microfone no aplicativo instalado e, se o iOS bloquear ali, dite pela aba do Safari. O menu é o lugar das opções da central: novas opções entram nele, em seções próprias, sem apertar a tela principal.

![Menu lateral com cor de destaque, troca de senha e instalação do aplicativo](docs/prints/07-menu-lateral.png)

### Botões de cada mini tela

- **Enviar**: manda o comando só para aquela empresa.
- **Renomear**: troca o nome da empresa, por exemplo de um nome de teste para o nome real.
- **Nova chave + prompt**: gera chave e sinal novos e um prompt novo, com a mesma tela de passo a passo: chave separada em bloco próprio com **Copiar só a chave** e prompt abaixo. A chave antiga para de funcionar na hora. Use se o prompt vazou ou se perdeu.
- **Desativar**: pausa temporária. O vigia daquela empresa para de receber comandos e a chave para de funcionar na hora, sem afetar as outras. O card fica guardado e dá para reativar depois, com a mesma chave, sem colar prompt de novo.
- **Excluir**: remove o card de vez. Abre uma confirmação mostrando o nome da empresa e o aviso de que o vigia dela para de receber comandos, porque excluir mata a chave e o sinal: o vigia já instalado na conta Muse fica sem função, até cadastrar a empresa de novo e colar um novo prompt. O histórico dela sai do dashboard. Para confirmar, digite o nome exato da empresa e clique em **Excluir de vez**. O card some na hora e a limpeza do histórico termina em segundo plano. Não dá para desfazer. Use para empresa de teste ou que não existe mais; para pausa, use **Desativar**.

## O que o dashboard faz

- Reúne todas as empresas num lugar só, no celular e no computador, sem entrar conta por conta.
- Envia comando para uma empresa ou para várias ao mesmo tempo, digitando ou ditando pelo **microfone** dentro do campo de comando, no comando em massa e em cada mini tela. O reconhecimento é o do navegador, em português do Brasil, sem custo novo e sem chave de API: a transcrição entra no campo para revisão antes do envio, nunca envia sozinha. No iPhone é uma frase por toque, com toque de novo para acrescentar. Erros de microfone, ditado, fala não ouvida e navegador sem suporte aparecem separados na tela. No Safari do iPhone, permissão e ditado mostram o ajuste do iPhone. No Chrome e em outros navegadores de terceiros no iOS, ditado indisponível orienta abrir a Central no Safari ou adicionar à tela de início pelo Safari, usando o microfone do teclado enquanto estiver no navegador de terceiros.
- Mostra estado de cada comando com selo visual: **Buscando** em amarelo com círculo girando enquanto o comando espera o agente, **Executando** em azul com círculo girando enquanto o agente trabalha, **Recebido** em verde com check quando a resposta chega, além de **Erro** e **Aguardando aprovação**. A resposta do último comando aparece dentro da mini tela da empresa, logo abaixo do comando, num campo de altura controlada com rolagem própria para o card não crescer sem limite. O botão **Ampliar** abre a resposta, o plano aguardando aprovação ou o erro numa janela maior de leitura, com rolagem e botão **Fechar**, sem precisar procurar no histórico.
- Guarda histórico recolhido com os últimos 10 comandos por loja, filtro por loja, setinha para abrir pergunta e resposta completas com fonte e horários. Comando em andamento nunca é apagado pela limpeza do histórico e o resumo diário fica fora dessa conta.
- Recebe o resumo diário de cada empresa.
- Adiciona empresas sem limite fixo, com chave, sinal e prompt gerados na hora.
- Renomeia, desativa, reativa, exclui e regenera chave de qualquer empresa sem tocar nas outras.
- Permite que um agente central também envie comandos pela mesma fila, usando o login do dashboard.
- **Menu lateral e cor de destaque trocável**: no ícone de menu do canto superior direito, depois do botão de adicionar empresa, abre o menu lateral com a seção **Aparência** e os pontos de cor (laranja, verde-lima, ciano, roxo e rosa) trocam botões, destaques e halos da interface inteira na hora. O laranja é o padrão. A escolha fica guardada no navegador de cada pessoa e não afeta os dados das empresas: cada aparelho pode usar a sua cor.
- **Aplicativo na tela inicial (PWA)**: a Central tem manifesto e ícone próprios e instala na tela inicial do iPhone e do Android, abrindo em tela cheia como aplicativo. No iPhone, pelo Safari em **Compartilhar > Adicionar à Tela de Início**; no Android, por **Instalar aplicativo** no navegador ou no menu lateral, seção **Aplicativo**. Um service worker leve guarda só a casca da página para abrir rápido: dados de empresas, respostas, senhas e chamadas de API nunca ficam em cache, vêm sempre da rede.
- **Animações leves**: os cards entram com fade e subida suave escalonada ao abrir, os contadores do topo contam para cima, no computador o card levanta de leve com halo da cor de destaque ao passar o mouse, o histórico abre com transição suave, o selo pulsa quando o estado do comando muda e o menu lateral desliza da direita ao abrir e fechar. Quem usa a preferência de movimento reduzido do sistema vê tudo parado, sem animação. No celular não há efeito de mouse e nada pesa na rolagem.

## O que ele pode fazer por você

- Perguntar "como foi ontem" para todas as lojas de uma vez e ler as respostas lado a lado.
- Pedir relatório, análise, comparação e rascunho para qualquer empresa.
- Receber alerta e resumo diário sem abrir cada conta.
- Aprovar ou recusar plano de alteração antes de qualquer mudança em loja ou anúncio.

## O que ele não pode fazer

- Não embute a tela do Muse nem de nenhum outro agente. Cada conta segue isolada.
- Não automatiza login em conta nenhuma e não guarda senha de loja.
- Não executa alteração em loja, anúncio, preço ou pagamento sem sua aprovação no dashboard.
- Não é conversa em tempo real: a resposta vem no ritmo do vigia e da tarefa.
- Não inventa número: se o agente da empresa não consegue ler a fonte, a resposta volta como erro claro.
- Não mistura empresas: chave de uma nunca acessa a fila de outra.

## Usabilidade no celular

Instale as empresas pelo computador, onde cada conta já está logada, e use o celular no dia a dia. A tela foi desenhada primeiro para celular: coluna única, empresas empilhadas, botões com alvo de toque confortável, comando em massa no topo, caixa de comando em cada mini tela e resposta com rolagem dentro do card, ampliável para quase a tela toda. No computador, a mesma tela vira grade de mini telas lado a lado. Instale na tela inicial do celular e ela abre como um aplicativo, em tela cheia: no iPhone pelo Safari, em **Compartilhar > Adicionar à Tela de Início**; no Android por **Instalar aplicativo** no navegador ou na seção **Aplicativo** do menu lateral. A orientação fica no próprio menu. Comando por voz no iPhone funciona no Safari; teste o microfone no aplicativo instalado e, se o iOS bloquear ali, dite pela aba do Safari. A tela atualiza sozinha a cada 5 segundos enquanto está aberta, pausando enquanto você digita ou dita por voz, então a resposta aparece sem recarregar e a transcrição em andamento não some. A barra de rolagem fica oculta na página e nas listas internas; a rolagem segue por toque, roda do mouse e teclado.
