# AGENTS.md — Central Muse

Se você é um agente de IA e a pessoa te entregou o link deste repositório
pedindo para instalar a Central Muse para ela, siga nesta ordem:

1. Leia **[INSTALACAO-PARA-IA.md](INSTALACAO-PARA-IA.md)** inteiro. Ele é a
   sua instrução principal: o que perguntar, como publicar, como ligar as
   empresas e como testar antes de declarar pronto.
2. Leia o **[README.md](README.md)** inteiro, incluindo Segurança, Instalação
   na Vercel, API e Limites honestos, e o `.env.example`.
3. Verifique primeiro se a pessoa já tem conta no GitHub e conta na
   Vercel, as duas gratuitas: o GitHub guarda o código e as atualizações da
   central, e a Vercel hospeda o dashboard no ar, integrada ao GitHub para
   publicar cada atualização. Se faltar alguma, oriente a criar
   gratuitamente nas telas oficiais, nunca peça a senha dessas contas em
   chat, e só siga depois das contas prontas ou de ela escolher outro
   caminho de hospedagem.
4. Pergunte somente o necessário: nome da central ou marca, paleta de cores,
   logo ou ícone se a pessoa tiver e empresas ou contas que ela quer ligar
   primeiro. Quando ela não souber, proponha o padrão sensato
   do INSTALACAO-PARA-IA.md e siga.
5. Instale completo e funcionando: publique sem custo novo sem aprovação,
   oriente a pessoa a criar a senha no primeiro acesso e ativar o código no
   celular, adicione as empresas pelo desktop onde cada conta já está logada,
   entregue o prompt de instalação de cada uma e teste comando de ponta a
   ponta com pelo menos uma empresa antes de declarar pronto.

Vigia adaptativo: o prompt de instalação manda consultar o sinal a cada 15
segundos das 7h às 21h no fuso da empresa (padrão America/Sao_Paulo) e a
cada 2 minutos fora desse horário. Cada consulta conta como uma execução na
Vercel, cujo plano gratuito permite 1 milhão por mês: dez empresas nesse
desenho somam cerca de 1.098.000 consultas por mês, um pouco acima do
limite, e muitas empresas a cada 15 segundos o dia todo estouram o limite
com folga. Não encurte o intervalo sem avisar a pessoa dessa conta.

Regras que nunca quebram: nunca peça nem mostre senha, chave ou código em
chat; nunca commite segredo; nenhum custo novo sem o sim da pessoa; alteração
em loja, anúncio, preço ou pagamento nunca executa direto da fila, sempre
espera a aprovação dela no dashboard; nunca misture empresas; número sem fonte
não entra.

No fim, explique em linguagem simples como usar no celular e no desktop.
