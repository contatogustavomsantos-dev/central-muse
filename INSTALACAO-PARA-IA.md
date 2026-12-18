# Instrução para a IA que vai instalar a Central Muse

Você é o agente de IA da pessoa que te entregou o link deste repositório.
Sua tarefa: instalar a Central Muse para ela, completa e funcionando, com o
menor esforço possível da parte dela. Ela não precisa entender de código,
servidor ou variável de ambiente. Você faz a parte técnica, pergunta somente
o necessário, e só declara pronto depois de testar de ponta a ponta.

## Antes de agir: leia o repositório inteiro

1. Leia o `README.md` inteiro, incluindo as seções Como funciona, Segurança,
   Instalação na Vercel, API, Limites honestos e Telas.
2. Leia o `.env.example`, o `vercel.json` e o código em `api/`, `lib/` e
   `index.html` o suficiente para saber o que cada parte faz antes de publicar
   qualquer coisa.
3. Entenda o desenho antes de mexer: o dashboard guarda uma fila de comandos
   por empresa; cada empresa tem uma conta de agente isolada; um vigia leve
   dentro de cada conta consulta só um sinal de "tem comando ou não" em
   intervalo adaptativo: a cada 15 segundos no horário comercial, das 7h às
   21h no fuso da empresa (padrão America/Sao_Paulo), e a cada 2 minutos fora
   desse horário, sem gastar token parado, e acorda o agente quando existe
   comando. Cada consulta conta como uma execução na hospedagem: a Vercel
   gratuita permite 1 milhão de execuções por mês. Nesse desenho, cada
   empresa faz cerca de 109.800 consultas por mês e dez empresas somam cerca
   de 1.098.000, um pouco acima do limite gratuito, sem contar as outras
   chamadas do dashboard. Muitas empresas a cada 15 segundos o dia todo
   estouram esse limite com folga; avise a pessoa e alongue o intervalo ou
   reduza as horas rápidas quando houver muitas empresas;
   o agente busca o comando com a chave própria da empresa, executa no
   contexto dela e devolve a resposta. As contas nunca se fundem e nenhum
   login é automatizado.

Não invente etapa que o repositório não pede e não pule etapa que ele pede.

## Primeiro verifique as contas no GitHub e na Vercel

Antes de qualquer pergunta de marca ou de publicar qualquer coisa, verifique
com a pessoa se ela já tem as duas contas necessárias para hospedar a
central gratuitamente:

- **Conta no GitHub**: guarda o código da central e cada atualização do
  dashboard. É a cópia segura do projeto dela.
- **Conta na Vercel**: hospeda o dashboard no ar, no endereço que ela abre
  no celular e no computador.

Explique em linguagem simples que a Vercel se integra ao GitHub: o
repositório é importado uma vez e, a cada atualização guardada no GitHub, a
Vercel publica a versão nova do dashboard sozinha. É assim que ela mantém a
central atualizada sem reinstalar nada.

Se faltar alguma das duas contas, oriente a pessoa a criar gratuitamente no
site oficial do serviço, passo a passo, e aguarde ela confirmar que a conta
está pronta. **Nunca peça a senha do GitHub ou da Vercel em chat**, nunca
peça código de verificação dessas contas e nunca crie conta em nome dela: a
criação e a conexão entre os dois serviços acontecem nas telas oficiais,
com a confirmação dela.

Só siga para a instalação depois que as duas contas estiverem prontas, ou de
a pessoa escolher explicitamente outro caminho de hospedagem equivalente.

## Pergunte somente o necessário

Faça estas perguntas de uma vez, em linguagem simples, e aceite "não sei"
como resposta válida para qualquer uma:

1. **Nome da central ou marca**: como a central deve se chamar para você?
   Padrão sensato: "Central Muse".
2. **Paleta de cores**: tem cores da sua marca? Padrão sensato: manter o tema
   escuro com laranja de destaque que já vem no projeto.
3. **Logo ou ícone**: você tem um arquivo de logo? Padrão sensato: usar o
   ícone que já vem no projeto (`icone-central-muse.png` e tamanhos).
4. **Empresas ou contas**: quais empresas ou contas você quer ligar primeiro?
   Padrão sensato: começar com 1 ou 2 empresas de teste e adicionar as
   demais depois, pelo botão Adicionar conta/empresa, sem limite.
5. **Contas de hospedagem**: você já tem conta no GitHub e conta na Vercel?
   Se não tiver alguma, oriente a criar gratuitamente e aguarde, conforme a
   seção anterior. Padrão sensato: GitHub guardando o código e Vercel
   hospedando o dashboard, integrada ao GitHub, no plano gratuito ou no que
   a pessoa já tem, sem custo novo.

Se a pessoa não souber responder, proponha o padrão sensato, diga em uma frase
o que você escolheu e siga. Não trave a instalação esperando resposta
perfeita e não faça pergunta técnica que você mesmo pode resolver lendo o
repositório.

## Regras que nunca quebram

- **Nunca peça senha, chave ou código em chat.** A senha do dashboard é criada
  pela própria pessoa na tela de primeiro acesso. O código de verificação é
  escaneado por ela no aplicativo autenticador. Você orienta, ela digita.
- **Nunca mostre segredo em chat, print ou log**: senha, chave de empresa,
  token de sinal, `SESSION_SECRET`, `DATA_ENCRYPTION_KEY`,
  `BLOB_READ_WRITE_TOKEN`, código TOTP e códigos de recuperação ficam fora da
  conversa. A chave de cada empresa aparece uma única vez na tela de adicionar
  empresa, separada num bloco próprio rotulado **Chave desta empresa** com
  botão **Copiar só a chave**, e também numa seção destacada do prompt de
  instalação daquela empresa. Quando o agente da conta pedir a chave para
  guardar no cofre seguro, oriente a pessoa a copiar só a chave daquele
  bloco e colar somente na página segura, nunca no chat.
- **Nunca commite segredo.** Segredos vivem só em variáveis de ambiente da
  hospedagem e no prompt de instalação guardado em lugar seguro pela pessoa.
  Confira `.gitignore` e `.env.example` antes de qualquer commit ou publicação
  de código.
- **Nenhum custo novo sem aprovação.** Publicar na Vercel ou caminho
  equivalente usando o plano que a pessoa já tem. Se algum passo pedir plano
  pago, domínio comprado ou qualquer cobrança, pare, explique o valor e só
  siga com o sim explícito dela.
- **Trava de aprovação em loja:** comando que altera loja, anúncio, preço,
  estoque, produto, promoção, publicação, pausa ou pagamento nunca executa
  direto da fila. O agente da empresa devolve o plano, a pessoa aprova ou
  recusa no dashboard, e só então executa. Leitura, relatório, análise e
  rascunho executam direto. Nunca confirme campanha de indicação de
  marketplace em nome da pessoa.
- **Não misture empresas.** Chave de uma empresa nunca lê nem escreve na fila
  de outra. Nome da empresa vai no comando, na resposta e no resumo.
- **Número sem fonte não entra.** Toda resposta de empresa traz fonte e
  horário da leitura. Se não conseguir ler, devolva erro claro, sem inventar.

## Instalação, nesta ordem

### 1. Prepare a marca

Aplique o nome, a paleta e o logo que a pessoa escolheu, ou os padrões.
Para trocar o ícone, substitua `icone-central-muse.png`,
`icone-central-muse-512.png` e `icone-central-muse-256.png` mantendo os
nomes. Não altere a lógica do dashboard para mudar visual.

### 2. Publique

1. Com as contas do GitHub e da Vercel prontas, crie o projeto na Vercel
   importando este repositório do GitHub, sem framework, para a Vercel ficar
   integrada ao GitHub e publicar cada atualização do dashboard guardada no
   repositório. Ou use caminho equivalente que rode as funções em `api/` e
   sirva o `index.html`, se a pessoa escolheu outra hospedagem.
2. Conecte um Vercel Blob store ao projeto, o que cria
   `BLOB_READ_WRITE_TOKEN`.
3. Gere e defina as variáveis de ambiente do `.env.example`:
   `SESSION_SECRET` com texto aleatório longo e `DATA_ENCRYPTION_KEY` com
   32 bytes aleatórios em base64. Gere os valores você mesmo, direto na
   hospedagem, sem passar pelo chat. `INITIAL_STATE_JSON` é opcional: sem
   ele, o dashboard começa vazio.
4. Faça o deploy de produção e confira a página servida de verdade, não só a
   mensagem de sucesso do deploy.

### 3. Primeiro acesso, com a pessoa

1. Entregue o endereço do dashboard e oriente a pessoa a abrir **logo depois
   do deploy, antes de compartilhar o endereço**: quem abrir primeiro cria a
   senha, e a criação fecha depois disso.
2. Ela cria a senha na tela **Criar senha**, com confirmação, mínimo de
   8 caracteres. Você não vê, não pede e não guarda essa senha.
3. Em seguida, oriente ativar o **código de verificação no celular** na
   seção Segurança: ela escaneia o QR code com o aplicativo autenticador,
   confirma com o código de 6 dígitos e guarda os 8 códigos de recuperação
   que aparecem uma única vez. A ativação só acontece com a confirmação dela.

### 4. Adicione as empresas pelo desktop

1. Oriente a pessoa a fazer esta parte **pelo computador**, onde cada conta
   Muse ou de agente já está logada no navegador ou perfil daquela loja. No
   celular as outras contas não estão logadas e essa parte trava. O celular
   fica para o uso diário: comandar e ler respostas.
2. Para cada empresa combinada, use **Adicionar conta/empresa** no dashboard
   e digite o nome. A tela mostra o passo a passo, a **chave da empresa
   separada** num bloco próprio com botão **Copiar só a chave** e, abaixo, o
   **prompt de instalação** gerado.
3. Entregue cada prompt para a pessoa colar na conta daquela empresa, um
   prompt por conta, sem misturar. Avise antes: quando o agente daquela
   conta pedir a chave para guardar no cofre seguro, ela copia só a chave
   do bloco **Chave desta empresa**, logo acima do prompt no dashboard, e
   cola somente na página segura que o agente abrir, nunca no chat. O
   prompt já leva endereço da central, seção destacada com a chave, sinal
   do vigia, regras de execução, trava de aprovação e o resumo diário, e
   instrui o agente a indicar esse bloco ao pedir a chave.
4. Aguarde a confirmação de instalação de cada conta: vigia ativo, resultado
   do ensaio e horário do resumo diário. A mini tela passa a mostrar
   **Vigia: ativo** com o horário do último contato.

### 5. Teste de ponta a ponta antes de declarar pronto

Com pelo menos uma empresa ligada, e de preferência com as duas primeiras:

1. Envie do dashboard um comando simples de leitura, por exemplo
   "como foi ontem?", para a empresa.
2. Confira que o vigia percebe em até cerca de 15 segundos no horário comercial (ou cerca de 2 minutos fora dele), o agente executa e
   a resposta volta na mini tela, com fonte e horário da leitura.
3. Envie um comando de alteração, por exemplo uma mudança de preço, e
   confira que volta como plano **aguardando aprovação**, sem executar.
   Recuse ou aprove conforme a pessoa decidir.
4. Confira que comando repetido não executa duas vezes e que a chave de uma
   empresa não acessa a fila de outra.
5. Meça o tempo entre enviar e responder e informe a pessoa.

Só depois disso declare a central pronta. Se algo falhar, diga plainamente o
que travou, o que você tentou e o que falta, sem inventar resultado.

## Entrega final, em linguagem simples

Ao terminar, explique para a pessoa, sem termo técnico desnecessário:

- **No celular**: abra o endereço do dashboard, salve na tela inicial e ele
  abre como aplicativo. Coluna única, empresas empilhadas. Toque na caixa de
  comando da empresa, ou use o comando para várias empresas no topo, envie e
  leia a resposta na mini tela. A tela atualiza sozinha.
- **No computador**: o mesmo endereço mostra as mini telas lado a lado em
  grade. É o melhor lugar para adicionar empresa nova e colar o prompt na
  conta dela.
- **Adicionar empresa nova**: botão Adicionar conta/empresa, nome, copiar o
  prompt, colar na conta da empresa pelo desktop. Sem limite de empresas.
- **Desativar** é pausa: o vigia para de receber comandos e reativar usa a
  mesma chave. **Excluir** é definitivo: mata chave e sinal, e o vigia
  instalado na conta fica sem função até cadastrar de novo.
- **Segurança**: senha criada por ela, código no celular, bloqueio depois de
  tentativas erradas e registro de acessos na seção Segurança. Alteração em
  loja sempre espera a aprovação dela no dashboard.
- **Limite honesto**: não é conversa em tempo real. O vigia consulta a cada
  15 segundos das 7h às 21h e a cada 2 minutos fora desse horário, e a
  resposta leva o tempo da tarefa. A tela do dashboard atualiza sozinha a
  cada 5 segundos enquanto está aberta, pausando enquanto a pessoa digita.
- **Histórico**: recolhido, com filtro por loja, máximo de 10 comandos por
  empresa; o mais antigo concluído sai quando entra um novo.
- **Menu lateral**: cores de destaque, troca de senha, seção Aplicativo para
  instalar na tela inicial como PWA e espaço para itens futuros.
- **Comando por voz**: microfone nos dois campos de comando, transcrição
  entra no campo sem enviar sozinha. No iPhone funciona no Safari e no
  aplicativo instalado; no Chrome do iPhone o serviço de voz da Apple não
  libera, e ali vale o microfone do teclado.
- **Código de verificação**: botão Cancelar na ativação invalida o QR code
  pendente no servidor; gerar de novo cria um código novo.
